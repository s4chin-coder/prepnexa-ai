import mongoose from "mongoose";
import {
  CreateInterviewRequestSchema,
  PacingPlanSchema,
  ParsedResumeProfileSchema,
} from "../schemas/aiContracts.js";
import { badRequest, conflict, notFound } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import ResumeProfile from "../models/resumeProfile.model.js";
import {
  MAX_CONVERSATIONAL_TURNS,
  generateNextConversationalTurn,
  generateOpeningTurn,
  sanitizeLiveQuestion,
} from "./questionService.js";
import { finishInterviewRun } from "./reportService.js";

const INTERVIEW_CREDIT_COST = 50;

export const PACING_BY_DURATION = {
  rapid_15: {
    durationMode: "rapid_15",
    durationMinutes: 15,
    questionCount: 5,
    sessionCountdownEnabled: true,
  },
  standard_30: {
    durationMode: "standard_30",
    durationMinutes: 30,
    questionCount: 8,
    sessionCountdownEnabled: true,
  },
  full_45: {
    durationMode: "full_45",
    durationMinutes: 45,
    questionCount: 12,
    sessionCountdownEnabled: true,
  },
  flexible: {
    durationMode: "flexible",
    durationMinutes: 0,
    questionCount: 8,
    sessionCountdownEnabled: false,
  },
};

export async function findOwnedInterview(interviewId, userId) {
  if (!interviewId || !mongoose.Types.ObjectId.isValid(interviewId)) {
    throw notFound("Interview not found.", "INTERVIEW_NOT_FOUND");
  }

  const interview = await Interview.findOne({ _id: interviewId, userId });
  if (!interview) {
    throw notFound("Interview not found.", "INTERVIEW_NOT_FOUND");
  }

  return interview;
}

export async function reserveInterviewCredits(userId, cost = INTERVIEW_CREDIT_COST) {
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, credits: mongoose.trusted({ $gte: cost }) },
    { $inc: { credits: -cost } },
    { new: true }
  );

  if (updatedUser) {
    return updatedUser;
  }

  const existingUser = await User.findById(userId).select("_id name credits");
  if (!existingUser) {
    throw notFound("User not found.", "USER_NOT_FOUND");
  }

  throw badRequest(`Not enough credits. Minimum ${cost} required.`, "INSUFFICIENT_CREDITS");
}

export function createSingleUseCreditRefund(
  userId,
  amount = INTERVIEW_CREDIT_COST,
  context = {}
) {
  let refunded = false;
  return async function refundOnce(reason = "AI_FAILURE") {
    if (refunded || !userId || amount <= 0) {
      return false;
    }
    refunded = true;
    await User.updateOne({ _id: userId }, { $inc: { credits: amount } });
    logger.warn(
      {
        userId: String(userId),
        amount,
        reason,
        ...context,
      },
      "Refunded interview credits after failure"
    );
    return true;
  };
}

export async function getLatestOwnedResume({ userId }) {
  let latest = await ResumeProfile.findOne({ userId, isLatest: true }).sort({ createdAt: -1 });
  if (!latest) {
    latest = await ResumeProfile.findOne({ userId }).sort({ createdAt: -1 });
  }
  if (!latest) {
    return null;
  }

  const parsed = ParsedResumeProfileSchema.safeParse(latest.profile);
  if (!parsed.success) {
    return null;
  }

  return {
    resumeId: latest._id.toString(),
    profilePreview: {
      role: parsed.data.role,
      experience: parsed.data.experience,
      skills: parsed.data.skills,
      projects: parsed.data.projects,
      summary: parsed.data.summary,
    },
    createdAt: latest.createdAt,
  };
}

export async function createInterviewRun({ userId, body }) {
  const parsedRequest = CreateInterviewRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    throw badRequest(
      "Invalid interview creation payload",
      "VALIDATION_ERROR",
      parsedRequest.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  const { mode, durationMode, sessionMode, companyPreset, targetJd, resumeId, manualSetup } =
    parsedRequest.data;
  const pacing = PacingPlanSchema.parse(PACING_BY_DURATION[durationMode]);

  let profileSource;
  let resolvedResumeId = null;
  let profileSnapshot;
  let role;
  let experience;

  if (resumeId) {
    if (!mongoose.Types.ObjectId.isValid(resumeId)) {
      throw notFound(
        "Saved resume not found. Please re-upload your PDF or use Manual Setup.",
        "RESUME_NOT_FOUND"
      );
    }

    const resumeDoc = await ResumeProfile.findOne({ _id: resumeId, userId });
    if (!resumeDoc) {
      throw notFound(
        "Saved resume not found. Please re-upload your PDF or use Manual Setup.",
        "RESUME_NOT_FOUND"
      );
    }

    const parsedProfile = ParsedResumeProfileSchema.safeParse(resumeDoc.profile);
    if (!parsedProfile.success) {
      throw badRequest(
        "Saved resume profile is outdated. Please re-upload your PDF or use Manual Setup.",
        "RESUME_PROFILE_INVALID"
      );
    }
    const validatedProfile = parsedProfile.data;
    profileSource = "resume";
    resolvedResumeId = resumeDoc._id;
    profileSnapshot = validatedProfile;
    role = validatedProfile.role;
    experience = validatedProfile.experience.summary;
  } else {
    profileSource = "manual";
    role = manualSetup.role;
    experience = manualSetup.experience;
    profileSnapshot = {
      source: "manual",
      role: manualSetup.role,
      experience: manualSetup.experience,
      skills: manualSetup.skills,
      projects: manualSetup.projects,
    };
  }

  const preCheckUser = await User.findById(userId).select("_id credits");
  if (!preCheckUser) {
    throw notFound("User not found.", "USER_NOT_FOUND");
  }
  if ((preCheckUser.credits || 0) < INTERVIEW_CREDIT_COST) {
    throw badRequest(
      `Not enough credits. Minimum ${INTERVIEW_CREDIT_COST} required.`,
      "INSUFFICIENT_CREDITS"
    );
  }

  const { topicSeeds, openingQuestion, metric } = await generateOpeningTurn({
    mode,
    companyPreset,
    targetJd,
    profileSource,
    profileSnapshot,
  });

  const snapshotWithSeeds = {
    ...profileSnapshot,
    topicSeeds,
  };

  const updatedUser = await reserveInterviewCredits(userId, INTERVIEW_CREDIT_COST);
  const refundOnce = createSingleUseCreditRefund(userId, INTERVIEW_CREDIT_COST, {
    operation: "create_interview",
  });

  try {
    const interview = await Interview.create({
      userId,
      resumeId: resolvedResumeId,
      profileSource,
      role,
      experience,
      mode,
      sessionMode,
      sessionStyle: sessionMode,
      companyPreset,
      companyTrack: companyPreset,
      coveredTopics: [openingQuestion.topic].filter(Boolean),
      hintsUsed: 0,
      currentStage: "intro",
      durationMode: pacing.durationMode,
      durationMinutes: pacing.durationMinutes,
      startedAt: null,
      expiresAt: null,
      targetJd,
      profile: snapshotWithSeeds,
      questions: [openingQuestion],
      status: "created",
      aiMetrics: [metric],
    });

    const sanitizedOpening = sanitizeLiveQuestion(openingQuestion);

    return {
      interviewId: interview._id,
      mode: interview.mode,
      sessionMode: interview.sessionMode,
      companyPreset: interview.companyPreset,
      currentStage: interview.currentStage,
      pacing,
      profileSource: interview.profileSource,
      status: interview.status,
      creditsLeft: updatedUser.credits,
      questions: [sanitizedOpening],
      currentQuestion: sanitizedOpening,
      turnNumber: 1,
    };
  } catch (error) {
    await refundOnce("INTERVIEW_PERSIST_FAILED").catch((refundErr) => {
      logger.error(
        { err: refundErr, userId: String(userId) },
        "Failed to refund credits after interview creation error"
      );
    });
    throw error;
  }
}

export async function startSession({ interviewId, userId }) {
  const interview = await findOwnedInterview(interviewId, userId);

  if (interview.status === "completed" || interview.status === "expired") {
    throw conflict("Interview session has already ended.", "SESSION_ALREADY_ENDED");
  }

  if (!interview.startedAt) {
    const startedAt = new Date();
    interview.startedAt = startedAt;
    interview.expiresAt =
      interview.durationMinutes > 0
        ? new Date(startedAt.getTime() + interview.durationMinutes * 60 * 1000)
        : null;
    interview.status = "in_progress";
    await interview.save();
  }

  return {
    interviewId: interview._id,
    status: interview.status,
    startedAt: interview.startedAt,
    expiresAt: interview.expiresAt,
    durationMode: interview.durationMode,
    durationMinutes: interview.durationMinutes,
    questions: (interview.questions || []).map(sanitizeLiveQuestion),
  };
}

export async function listOwnedInterviews({ userId, page = 1, limit = 20 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [interviews, total] = await Promise.all([
    Interview.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select("role experience mode durationMode finalScore status createdAt"),
    Interview.countDocuments({ userId }),
  ]);

  return {
    interviews,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function getActiveOwnedInterview({ userId }) {
  const candidates = await Interview.find({
    userId,
    status: mongoose.trusted({ $in: ["created", "in_progress"] }),
  })
    .sort({ updatedAt: -1 })
    .limit(3);

  for (const active of candidates) {
    const expired = Boolean(
      active.expiresAt && Date.now() > new Date(active.expiresAt).getTime()
    );
    if (expired) {
      await finishInterviewRun({ interviewId: active._id.toString(), userId }).catch(() => {});
      continue;
    }

    const answeredCount = (active.questions || []).filter(
      (q) => q.evaluation && q.evaluation.status !== "not_attempted"
    ).length;

    return {
      interviewId: active._id,
      role: active.role,
      mode: active.mode,
      durationMode: active.durationMode,
      status: active.status,
      turnNumber: (active.questions || []).length,
      answeredCount,
      startedAt: active.startedAt,
      expiresAt: active.expiresAt,
      updatedAt: active.updatedAt,
    };
  }

  return null;
}

export async function getResumableInterview({ interviewId, userId }) {
  const interview = await findOwnedInterview(interviewId, userId);
  const answeredCount = (interview.questions || []).filter(
    (q) => q.evaluation && q.evaluation.status !== "not_attempted"
  ).length;

  if (interview.status === "completed" || interview.status === "expired") {
    return {
      interviewId: interview._id,
      mode: interview.mode,
      durationMode: interview.durationMode,
      status: interview.status,
      isCompleted: true,
      turnNumber: (interview.questions || []).length,
      answeredCount,
      expiresAt: interview.expiresAt,
    };
  }

  const expired = Boolean(
    interview.expiresAt && Date.now() > new Date(interview.expiresAt).getTime()
  );
  if (expired) {
    await finishInterviewRun({ interviewId: interview._id.toString(), userId });
    return {
      interviewId: interview._id,
      mode: interview.mode,
      durationMode: interview.durationMode,
      status: "completed",
      isCompleted: true,
      turnNumber: (interview.questions || []).length,
      answeredCount,
      expiresAt: interview.expiresAt,
    };
  }

  let pendingQuestion = (interview.questions || []).find(
    (q) => !q.evaluation || q.evaluation.status === "pending"
  );

  if (!pendingQuestion && (interview.questions || []).length < MAX_CONVERSATIONAL_TURNS) {
    const lastQuestion = interview.questions[interview.questions.length - 1];
    if (lastQuestion) {
      const generated = await generateNextConversationalTurn({
        interview,
        parentQuestion: lastQuestion,
        evaluation: lastQuestion.evaluation || { status: "evaluated", followUp: { trigger: false } },
      });
      pendingQuestion = generated.nextQuestion;
      interview.questions.push(pendingQuestion);
      if (generated.metric) {
        interview.aiMetrics.push(generated.metric);
      }
      await interview.save();
    }
  }

  const sanitizedQuestions = (interview.questions || []).map(sanitizeLiveQuestion);

  return {
    interviewId: interview._id,
    role: interview.role,
    mode: interview.mode,
    durationMode: interview.durationMode,
    pacing: PACING_BY_DURATION[interview.durationMode],
    status: interview.status,
    startedAt: interview.startedAt,
    expiresAt: interview.expiresAt,
    isCompleted: false,
    turnNumber: sanitizedQuestions.length,
    answeredCount,
    currentQuestion:
      sanitizeLiveQuestion(pendingQuestion) || sanitizedQuestions[sanitizedQuestions.length - 1] || null,
    questions: sanitizedQuestions,
  };
}
