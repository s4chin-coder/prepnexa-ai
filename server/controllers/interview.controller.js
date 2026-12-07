import crypto from "crypto";
import { askAi } from "../services/openRouter.service.js";
import { processResumeUpload } from "../services/resume.service.js";
import { evaluateAnswer } from "../services/scoring.service.js";
import {
  createInterviewRun,
  createSingleUseCreditRefund,
  findOwnedInterview,
  finishInterviewRun,
  getLatestOwnedResume,
  getOwnedInterviewReport,
  getProgressSummary,
  getResumableInterview,
  listOwnedInterviews,
  reserveInterviewCredits,
  startSession,
  submitQuestionAnswer,
} from "../services/interview.service.js";
import { badRequest, conflict, toPublicError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";

const QUESTION_COUNT = 12;
const INTERVIEW_CREDIT_COST = 50;

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    const objectMatch = text.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }
    throw new Error("Invalid JSON returned by AI");
  }
}

function detectExperienceLevel(experience = "", resumeText = "") {
  const exp = `${experience} ${resumeText}`.toLowerCase();

  if (
    exp.includes("fresher") ||
    exp.includes("graduate") ||
    exp.includes("entry level") ||
    exp.includes("0 year") ||
    exp.includes("0 years") ||
    exp.includes("intern")
  ) {
    return "fresher";
  }

  if (
    exp.includes("1 year") ||
    exp.includes("2 year") ||
    exp.includes("1 years") ||
    exp.includes("2 years")
  ) {
    return "junior";
  }

  if (
    exp.includes("3 year") ||
    exp.includes("4 year") ||
    exp.includes("5 year") ||
    exp.includes("3 years") ||
    exp.includes("4 years") ||
    exp.includes("5 years")
  ) {
    return "mid";
  }

  return "senior";
}

function getDifficultyByIndex(index) {
  if (index < 4) return "easy";
  if (index < 8) return "medium";
  return "hard";
}

function getTimeLimitByDifficulty(difficulty) {
  if (difficulty === "easy") return 60;
  if (difficulty === "medium") return 90;
  return 120;
}

export const analyzeResume = async (req, res) => {
  try {
    const { resumeId, profilePreview, warnings, education } = await processResumeUpload({
      file: req.file,
      userId: req.userId,
    });

    return res.status(200).json({
      resumeId,
      profilePreview,
      warnings,
      // Temporary read-only compatibility fields for existing UI until Phase 5
      role: profilePreview.role,
      experience: profilePreview.experience.summary,
      experienceLevel: profilePreview.experience.level,
      projects: profilePreview.projects.map((project) => project.name),
      skills: profilePreview.skills.map((skill) => skill.name),
      education: education || [],
      summary: profilePreview.summary,
    });
  } catch (error) {
    logger.error({ err: error, userId: req.userId ? String(req.userId) : undefined }, "Failed to analyze resume");
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const getLatestResume = async (req, res) => {
  try {
    const resume = await getLatestOwnedResume({ userId: req.userId });
    return res.status(200).json({ resume });
  } catch (error) {
    logger.error({ err: error, userId: String(req.userId) }, "Failed to fetch latest resume");
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const createInterview = async (req, res) => {
  try {
    const result = await createInterviewRun({
      userId: req.userId,
      body: req.body,
    });
    return res.status(201).json(result);
  } catch (error) {
    logger.error(
      { err: error, stack: error?.stack, userId: String(req.userId) },
      "Failed to create interview"
    );
    if (error?.name === "ZodError" && Array.isArray(error.issues)) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: error.issues[0]?.message || "Invalid interview setup data",
        details: error.issues,
      });
    }
    if (error?.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: error.message || "Invalid interview data",
      });
    }
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const startInterviewSession = async (req, res) => {
  try {
    const result = await startSession({
      interviewId: req.params.id,
      userId: req.userId,
    });
    return res.status(200).json(result);
  } catch (error) {
    logger.error({ err: error, userId: String(req.userId) }, "Failed to start interview session");
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const retryWeakestQuestion = async (req, res) => {
  try {
    const interview = await findOwnedInterview(req.params.id, req.userId);

    if (interview.status !== "completed") {
      throw conflict(
        "Complete the interview before retrying the weakest question.",
        "SESSION_NOT_COMPLETED"
      );
    }

    const mainQuestions = (interview.questions || []).filter((q) => !q.isFollowUp);
    if (mainQuestions.length === 0) {
      throw badRequest("No main questions available to retry.", "NO_QUESTIONS");
    }

    const evaluatedMain = mainQuestions.filter(
      (q) => q.evaluation?.status === "evaluated"
    );
    const candidatePool = evaluatedMain.length > 0 ? evaluatedMain : mainQuestions;

    const sortedWeakest = [...candidatePool].sort(
      (a, b) => (a.evaluation?.score ?? a.score ?? 0) - (b.evaluation?.score ?? b.score ?? 0)
    );
    const top3Weakest = sortedWeakest.slice(0, 3);
    const requestedQuestionId = req.body?.questionId;
    const weakest =
      (requestedQuestionId &&
        top3Weakest.find((q) => q.id === requestedQuestionId)) ||
      top3Weakest[0];

    const weakestQuestions = top3Weakest.map((q) => ({
      questionId: q.id,
      questionText: q.text || q.question || "",
      topic: q.topic || "core_cs",
      difficulty: q.difficulty || "medium",
      originalScore: q.evaluation?.score ?? q.score ?? 0,
      drillAttempts: q.drillAttempts || [],
    }));

    const submittedAnswer = req.body?.answer;
    if (typeof submittedAnswer !== "string") {
      return res.status(200).json({
        questionId: weakest.id,
        questionText: weakest.text || weakest.question || "",
        topic: weakest.topic || "core_cs",
        difficulty: weakest.difficulty || "medium",
        originalScore: weakest.evaluation?.score ?? weakest.score ?? 0,
        drillAttempts: weakest.drillAttempts || [],
        weakestQuestions,
      });
    }

    const { evaluation, metric } = await evaluateAnswer({
      question: weakest,
      answer: submittedAnswer,
      mode: interview.mode,
      timeTaken: Number(req.body?.timeTaken || 0),
      sessionExpired: false,
    });

    const drillAttempt = {
      answer: submittedAnswer.slice(0, 8000),
      evaluation,
      createdAt: new Date(),
    };

    if (!Array.isArray(weakest.drillAttempts)) {
      weakest.drillAttempts = [];
    }
    weakest.drillAttempts.push(drillAttempt);

    if (metric) {
      interview.aiMetrics.push(metric);
    }

    await interview.save();

    const originalScore = weakest.evaluation?.score ?? weakest.score ?? 0;
    const scoreDelta = Number(((evaluation?.score ?? 0) - originalScore).toFixed(1));

    return res.status(200).json({
      questionId: weakest.id,
      questionText: weakest.text || weakest.question || "",
      originalScore,
      scoreDelta,
      drillAttempt,
      drillAttempts: weakest.drillAttempts,
      weakestQuestions,
    });
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const generateQuestion = async (req, res) => {
  try {
    let { role, experience, mode, resumeText, projects, skills } = req.body;

    role = role?.trim();
    experience = experience?.trim();
    mode = mode?.trim();

    if (!role || !experience || !mode) {
      return res.status(400).json({
        message: "Role, Experience and Mode are required.",
      });
    }

    if (!["HR", "Technical", "Mixed"].includes(mode)) {
      return res.status(400).json({
        message: "Invalid interview mode.",
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (!user.name || !user.name.trim()) {
      return res.status(400).json({
        message: "User name missing. Please login again.",
      });
    }

    const updatedUser = await reserveInterviewCredits(req.userId, INTERVIEW_CREDIT_COST);
    const refundOnce = createSingleUseCreditRefund(req.userId, INTERVIEW_CREDIT_COST, {
      operation: "generate_questions_legacy",
    });

    try {
      const projectText =
        Array.isArray(projects) && projects.length ? projects.join(", ") : "None";

      const skillsText =
        Array.isArray(skills) && skills.length ? skills.join(", ") : "None";

      const safeResume = resumeText?.trim() || "None";
      const experienceLevel = detectExperienceLevel(experience, safeResume);

      const userPrompt = `
Candidate Name: ${user.name}
Role: ${role}
Experience: ${experience}
Experience Level: ${experienceLevel}
Interview Mode: ${mode}
Projects: ${projectText}
Skills: ${skillsText}
Resume: ${safeResume}
    `;

      const messages = [
        {
          role: "system",
          content: `
You are a professional human interviewer conducting a real interview.

You must ask exactly ${QUESTION_COUNT} interview questions in a proper interview flow.

Return ONLY valid JSON in this exact format:
{
  "questions": [
    {
      "question": "string",
      "difficulty": "easy | medium | hard",
      "timeLimit": 60
    }
  ]
}

Global rules:
- Ask exactly ${QUESTION_COUNT} questions.
- Each question must be a single sentence.
- Each question must sound natural, realistic, and professional.
- Do not sound robotic, textbook-like, or repetitive.
- Do not number the questions inside the question text.
- Do not add explanations before or after the JSON.
- Use simple and conversational interview language.
- Questions must follow a natural interview progression from introduction to deeper discussion.
- Use the candidate role, experience, projects, skills, and resume details wherever relevant.

Difficulty distribution:
- Questions 1 to 4 = easy
- Questions 5 to 8 = medium
- Questions 9 to 12 = hard

Time limits:
- easy = 60
- medium = 90
- hard = 120

TECHNICAL MODE FLOW:
If candidate is fresher:
1. Start with self-introduction and background.
2. Then ask about one or two important projects from the resume.
3. Then ask about skills and tools used in those projects.
4. Then ask practical technical questions related to those skills.
5. Then ask debugging, improvement, optimization, and scenario-based questions.
6. End with harder but fresher-appropriate technical reasoning questions.

If candidate is experienced:
1. Start with current role and recent responsibilities.
2. Then ask about key projects, impact, ownership, and decisions.
3. Then ask about technical stack, architecture choices, trade-offs, and debugging.
4. Then ask practical scenario-based questions from real work situations.
5. End with harder experience-level questions on scaling, optimization, leadership, architecture, reliability, or decision-making.

HR MODE FLOW:
If candidate is fresher:
1. Start with tell me about yourself.
2. Then ask about education and transition into the role.
3. Then ask about projects, strengths, and learning approach.
4. Then ask about teamwork, challenges, and communication.
5. Then ask why this role and why this company type.
6. End with future goals, pressure handling, and situational HR questions.

If candidate is experienced:
1. Start with profile summary and current role.
2. Then ask about career journey and achievements.
3. Then ask about strengths, weaknesses, teamwork, and conflict handling.
4. Then ask about ownership, leadership, deadlines, pressure, and decision-making.
5. End with job switch reasons, motivation, future plans, and difficult HR scenarios.

MIXED MODE FLOW:
1. Start with intro and background.
2. Then ask HR-style profile and motivation questions.
3. Then move to projects and skills.
4. Then ask practical technical questions.
5. Then ask scenario-based communication or teamwork questions.
6. End with harder technical or decision-making questions based on experience level.

Important rules:
- For fresher candidates, hard questions must still be suitable for a fresher.
- For experienced candidates, hard questions must feel deeper and more practical.
- Questions should feel like a real interviewer is gradually moving forward in the discussion.
- Avoid generic repeated questions.
        `,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ];

      const aiResponse = await askAi(messages);
      const parsed = safeJsonParse(aiResponse);

      const aiQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];

      if (aiQuestions.length === 0) {
        await refundOnce("AI_EMPTY_QUESTIONS");
        return res.status(500).json({
          message: "AI failed to generate questions.",
        });
      }

      const normalizedQuestions = aiQuestions.slice(0, QUESTION_COUNT).map((item, index) => {
        const difficulty = getDifficultyByIndex(index);
        const timeLimit = getTimeLimitByDifficulty(difficulty);

        return {
          id: crypto.randomUUID(),
          text: item?.question?.trim() || "Question not generated properly.",
          question: item?.question?.trim() || "Question not generated properly.",
          difficulty,
          timeLimit,
          timeLimitSeconds: timeLimit,
        };
      });

      if (normalizedQuestions.length < QUESTION_COUNT) {
        await refundOnce("AI_INSUFFICIENT_QUESTIONS");
        return res.status(500).json({
          message: "AI returned fewer questions than expected.",
        });
      }

      const interview = await Interview.create({
        userId: user._id,
        profileSource: "manual",
        role,
        experience,
        mode,
        durationMode: "standard_30",
        durationMinutes: 30,
        profile: {
          source: "legacy",
          role,
          experience,
          skills: Array.isArray(skills) ? skills : [],
          projects: Array.isArray(projects) ? projects : [],
        },
        resumeText: safeResume,
        questions: normalizedQuestions,
        status: "in_progress",
      });

      return res.status(200).json({
        interviewId: interview._id,
        creditsLeft: updatedUser.credits,
        userName: updatedUser.name || user.name,
        questions: interview.questions,
      });
    } catch (innerError) {
      await refundOnce("AI_GENERATION_FAILED").catch((refundErr) => {
        logger.error(
          { err: refundErr, userId: String(req.userId) },
          "Failed to refund credits after generateQuestion error"
        );
      });
      throw innerError;
    }
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionId, questionIndex, answer, timeTaken, replayCount } = req.body;
    const result = await submitQuestionAnswer({
      interviewId,
      userId: req.userId,
      questionId,
      questionIndex,
      answer,
      timeTaken,
      replayCount,
    });
    return res.status(200).json(result);
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const finishInterview = async (req, res) => {
  try {
    const interviewId = req.params.id || req.body.interviewId;
    const result = await finishInterviewRun({
      interviewId,
      userId: req.userId,
    });
    return res.status(200).json(result);
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const getMyInterviews = async (req, res) => {
  try {
    const query = req.validatedQuery || req.query || {};
    const { interviews, total, page, limit, totalPages } = await listOwnedInterviews({
      userId: req.userId,
      page: query.page,
      limit: query.limit,
    });
    res.setHeader("X-Total-Count", String(total));
    res.setHeader("X-Page", String(page));
    res.setHeader("X-Limit", String(limit));
    res.setHeader("X-Total-Pages", String(totalPages));
    return res.status(200).json(interviews);
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const getInterviewById = async (req, res) => {
  try {
    const state = await getResumableInterview({
      interviewId: req.params.id,
      userId: req.userId,
    });
    return res.status(200).json(state);
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const getInterviewReport = async (req, res) => {
  try {
    const report = await getOwnedInterviewReport({
      interviewId: req.params.id,
      userId: req.userId,
    });
    return res.status(200).json(report);
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};

export const getProgressSummaryController = async (req, res) => {
  try {
    const summary = await getProgressSummary({ userId: req.userId });
    return res.status(200).json(summary);
  } catch (error) {
    const { status, body } = toPublicError(error);
    return res.status(status).json(body);
  }
};
