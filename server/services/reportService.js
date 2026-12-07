import mongoose from "mongoose";
import { callStructuredAi } from "./openRouter.service.js";
import { buildDeterministicEvaluation } from "./scoring.service.js";
import { PlacementPrepPlanSchema } from "../schemas/aiContracts.js";
import { notFound } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import Interview from "../models/interview.model.js";

const PREP_PLAN_PROMPT_VERSION = "prep-plan-v1";

const QUESTION_COUNT_BY_DURATION = {
  rapid_15: 5,
  standard_30: 8,
  full_45: 12,
  flexible: 8,
};

function buildDeterministicReadiness(interview) {
  const questions = interview.questions || [];
  const attempted = questions.filter(
    (q) => q.evaluation && q.evaluation.status !== "not_attempted"
  );
  const count = attempted.length;

  const avgCriteria =
    count === 0
      ? { clarity: 0, depth: 0, accuracy: 0, relevance: 0 }
      : {
          clarity: Number(
            (attempted.reduce((acc, q) => acc + (q.evaluation?.criteria?.clarity || 0), 0) / count).toFixed(2)
          ),
          depth: Number(
            (attempted.reduce((acc, q) => acc + (q.evaluation?.criteria?.depth || 0), 0) / count).toFixed(2)
          ),
          accuracy: Number(
            (attempted.reduce((acc, q) => acc + (q.evaluation?.criteria?.accuracy || 0), 0) / count).toFixed(2)
          ),
          relevance: Number(
            (attempted.reduce((acc, q) => acc + (q.evaluation?.criteria?.relevance || 0), 0) / count).toFixed(2)
          ),
        };

  const topicBuckets = {};
  for (const q of attempted) {
    const topic = q.topic || "core_cs";
    if (!topicBuckets[topic]) topicBuckets[topic] = [];
    topicBuckets[topic].push(q.evaluation?.score || 0);
  }

  const topicScores = {};
  for (const [topic, scores] of Object.entries(topicBuckets)) {
    topicScores[topic] = Number(
      (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
    );
  }

  const jdSkillGaps = [];
  if (interview.targetJd) {
    const jdTokens = interview.targetJd
      .split(/[\s,.;:/()]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);
    const seen = new Set();
    const weakSkills = attempted
      .filter((q) => (q.evaluation?.score || 0) < 6 && q.targetSkill)
      .map((q) => q.targetSkill);

    for (const skill of weakSkills) {
      if (!seen.has(skill.toLowerCase()) && jdSkillGaps.length < 5) {
        seen.add(skill.toLowerCase());
        jdSkillGaps.push({
          skill: skill.slice(0, 80),
          evidence: `Scored below 6/10 on ${skill} during this ${interview.mode} session.`,
          priority: "high",
        });
      }
    }

    if (jdSkillGaps.length === 0 && jdTokens.length > 0) {
      jdSkillGaps.push({
        skill: interview.role.slice(0, 80),
        evidence: "Align project examples and metrics directly to the target job description.",
        priority: "medium",
      });
    }
  }

  return {
    criteria: avgCriteria,
    topicScores,
    jdSkillGaps,
  };
}

const HEATMAP_TOPICS = ["OS", "DBMS", "CN", "OOP", "DSA", "Projects", "HR"];

export function classifyHeatmapBucket(question = {}) {
  const topic = String(question?.topic || "").toLowerCase();
  if (topic === "behavioral" || topic === "role_fit" || topic === "intro") {
    return "HR";
  }
  if (topic === "project") {
    return "Projects";
  }
  const text = `${question?.targetSkill || ""} ${question?.text || question?.question || ""}`.toLowerCase();
  if (/\b(os|operating|process|thread|deadlock|schedul|memory|paging|semaphore|mutex)\b/.test(text)) {
    return "OS";
  }
  if (/\b(dbms|sql|database|index|acid|norm|mongo|query|transaction|b\+?\s*tree)\b/.test(text)) {
    return "DBMS";
  }
  if (/\b(cn|network|tcp|udp|http|https|dns|socket|tls|osi|routing)\b/.test(text)) {
    return "CN";
  }
  if (/\b(oop|object|polymorph|inherit|encapsul|abstract|solid|design pattern)\b/.test(text)) {
    return "OOP";
  }
  return "DSA";
}

export async function getProgressSummary({ userId }) {
  const completed = await Interview.find({ userId, status: "completed" })
    .sort({ createdAt: 1 })
    .select("role mode finalScore readiness createdAt questions");

  const readinessTrend = completed.map((session) => ({
    interviewId: session._id,
    date: session.createdAt,
    role: session.role,
    mode: session.mode,
    finalScore: Number((session.finalScore || 0).toFixed(1)),
    criteria: session.readiness?.criteria || {
      clarity: 0,
      depth: 0,
      accuracy: 0,
      relevance: 0,
    },
  }));

  const buckets = Object.fromEntries(HEATMAP_TOPICS.map((t) => [t, []]));
  for (const session of completed) {
    for (const q of session.questions || []) {
      if (!q?.evaluation || q.evaluation.status === "not_attempted") continue;
      const bucket = classifyHeatmapBucket(q);
      buckets[bucket].push(q.evaluation.score ?? q.score ?? 0);
    }
  }

  const topicHeatmap = HEATMAP_TOPICS.map((topic) => {
    const scores = buckets[topic];
    if (!scores || scores.length === 0) {
      return { topic, avgScore: null, count: 0, status: "untested" };
    }
    const avgScore = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
    const status = avgScore < 6 ? "weak" : avgScore < 7.5 ? "moderate" : "strong";
    return { topic, avgScore, count: scores.length, status };
  });

  return {
    totalCompleted: completed.length,
    readinessTrend,
    topicHeatmap,
  };
}

function buildDeterministicPrepPlan({ interview, readiness, priorSessions }) {
  const weakQuestions = [...(interview.questions || [])]
    .sort((a, b) => (a.evaluation?.score ?? a.score ?? 0) - (b.evaluation?.score ?? b.score ?? 0))
    .slice(0, 3);

  const weakIds = weakQuestions.map((q) => q.id).filter(Boolean);
  const criteriaEntries = Object.entries(readiness.criteria || {}).sort((a, b) => a[1] - b[1]);
  const weakestCriterion = criteriaEntries[0]?.[0] || "depth";
  const secondWeakest = criteriaEntries[1]?.[0] || "clarity";

  const missedConcepts = Array.from(
    new Set(
      (interview.questions || []).flatMap((q) => q.evaluation?.missingConcepts || [])
    )
  ).slice(0, 6);

  const priorNote =
    priorSessions.length > 0
      ? `Across ${priorSessions.length + 1} completed sessions, focus on raising ${weakestCriterion} and ${secondWeakest}.`
      : `Focus this week on strengthening ${weakestCriterion} and ${secondWeakest} for ${interview.role}.`;

  const readinessSummary = `Your session score is ${interview.finalScore.toFixed(1)}/10. ${priorNote}`.slice(0, 500);

  const weakTopics = Object.entries(readiness.topicScores || {})
    .sort((a, b) => a[1] - b[1])
    .map(([topic]) => topic.replace("_", " ").toUpperCase());
  const primaryWeakTopic = weakTopics[0] || "CORE CS";
  const secondaryWeakTopic = weakTopics[1] || "DSA";

  const dayTemplates = [
    { focus: `${primaryWeakTopic}: Strengthen ${weakestCriterion}`, why: `Your lowest rubric average was ${weakestCriterion}; structured practice will raise clarity and precision.`, actions: [`Complete 5 ${primaryWeakTopic} timed questions focusing on ${weakestCriterion}.`, "Practice answering out loud in under 90 seconds."] },
    { focus: `${secondaryWeakTopic}: Close missing concepts`, why: missedConcepts.length ? `Key concepts missed: ${missedConcepts.slice(0, 2).join(", ")}.` : "Reinforce core fundamentals and trade-offs.", actions: [`Write 3-bullet summaries for ${missedConcepts[0] || secondaryWeakTopic} trade-offs.`, "Explain time and space complexity aloud."] },
    { focus: "PROJECTS: Deep-dive & metrics", why: "Interviewers probe real ownership, bottlenecks, and measurable impact.", actions: ["Prepare a 2-minute architecture walkthrough for your top project.", "Quantify latency, scale, or reliability improvements."] },
    { focus: "HR: STAR behavioral storytelling", why: "Structured Situation-Task-Action-Result answers keep HR and mixed rounds crisp.", actions: ["Draft 2 STAR stories covering conflict and ownership.", "Keep Situation/Task under 25% of your speaking time."] },
    { focus: "TARGET JD: Role alignment drill", why: "Mapping your skills to JD requirements avoids generic answers.", actions: ["Highlight 3 JD requirements and match each to a project example.", "Practice a tailored 'Why this role' pitch."] },
    { focus: `${primaryWeakTopic}: Timed 3-question retry`, why: "Practicing under strict timers prevents unfinished answers.", actions: ["Retry your top 3 weakest questions and compare against the suggested rewrite.", "Focus on concise transitions."] },
    { focus: "FULL LOOP: Readiness review", why: "Consolidate gains across technical depth and communication before your next full run.", actions: ["Run a 15-minute rapid placement check.", "Review your top 3 recurring takeaways."] },
  ];

  const days = dayTemplates.map((tpl, idx) => ({
    day: idx + 1,
    focus: tpl.focus.slice(0, 100),
    why: tpl.why.slice(0, 240),
    actions: tpl.actions.map((a) => a.slice(0, 180)),
    practiceQuestionIds: idx < 3 ? weakIds.slice(0, 2) : weakIds.slice(0, 1),
  }));

  return PlacementPrepPlanSchema.parse({
    readinessSummary,
    jdSkillGaps: readiness.jdSkillGaps || [],
    days,
  });
}

export async function finishInterviewRun({ interviewId, userId }) {
  if (!interviewId || !mongoose.Types.ObjectId.isValid(interviewId)) {
    throw notFound("Interview not found.", "INTERVIEW_NOT_FOUND");
  }
  const interview = await Interview.findOne({ _id: interviewId, userId });
  if (!interview) {
    throw notFound("Interview not found.", "INTERVIEW_NOT_FOUND");
  }

  for (const q of interview.questions) {
    if (!q.evaluation || q.evaluation.status === "pending") {
      q.evaluation = buildDeterministicEvaluation({
        question: q,
        answer: q.answer || "",
        mode: interview.mode,
        status: "not_attempted",
      });
      q.score = q.evaluation.score;
      q.feedback = q.evaluation.feedback;
    }
  }

  const attemptedQuestions = interview.questions.filter(
    (q) => q.evaluation && q.evaluation.status !== "not_attempted"
  );
  const evaluatedCount = attemptedQuestions.length;
  const sumScore = attemptedQuestions.reduce(
    (acc, q) => acc + (q.evaluation?.score ?? q.score ?? 0),
    0
  );
  interview.finalScore = evaluatedCount
    ? Number((sumScore / evaluatedCount).toFixed(1))
    : 0;

  const readiness = buildDeterministicReadiness(interview);
  interview.readiness = readiness;

  const priorSessions = await Interview.find({
    userId,
    status: "completed",
    _id: mongoose.trusted({ $ne: interview._id }),
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .select("finalScore mode readiness");

  const deterministicPlan = buildDeterministicPrepPlan({
    interview,
    readiness,
    priorSessions,
  });

  let finalPlan = deterministicPlan;
  try {
    const { data, metric } = await callStructuredAi({
      operation: "generate_prep_plan",
      promptVersion: PREP_PLAN_PROMPT_VERSION,
      schema: PlacementPrepPlanSchema,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content: `Prompt version: ${PREP_PLAN_PROMPT_VERSION}
You are a placement coach polishing a 7-day preparation plan from aggregated readiness signals.
Return ONLY valid JSON matching the exact input PlacementPrepPlanSchema structure. Preserve all practiceQuestionIds UUIDs exactly as supplied.`,
        },
        {
          role: "user",
          content: JSON.stringify(deterministicPlan),
        },
      ],
    });
    finalPlan = data;
    interview.aiMetrics.push(metric);
  } catch (error) {
    logger.warn(
      { err: error, interviewId: interview._id.toString() },
      "Prep plan polish failed; using deterministic plan"
    );
  }

  interview.placementPrepPlan = finalPlan;
  interview.status = "completed";
  await interview.save();

  const expectedQuestionCount = QUESTION_COUNT_BY_DURATION[interview.durationMode] || null;
  const endedEarly = Boolean(expectedQuestionCount && evaluatedCount < expectedQuestionCount);

  const avgConfidence = Number(((readiness.criteria.clarity || 0) * 2).toFixed(1));
  const avgCommunication = Number(((readiness.criteria.relevance || 0) * 2).toFixed(1));
  const avgCorrectness = Number(((readiness.criteria.accuracy || 0) * 2).toFixed(1));

  return {
    interviewId: interview._id,
    finalScore: interview.finalScore,
    evaluatedCount,
    expectedQuestionCount,
    endedEarly,
    readiness: interview.readiness,
    placementPrepPlan: interview.placementPrepPlan,
    confidence: avgConfidence,
    communication: avgCommunication,
    correctness: avgCorrectness,
    questionWiseScore: interview.questions,
  };
}

export async function getOwnedInterviewReport({ interviewId, userId }) {
  if (!interviewId || !mongoose.Types.ObjectId.isValid(interviewId)) {
    throw notFound("Interview not found.", "INTERVIEW_NOT_FOUND");
  }
  const interview = await Interview.findOne({ _id: interviewId, userId });
  if (!interview) {
    throw notFound("Interview not found.", "INTERVIEW_NOT_FOUND");
  }

  const readiness = interview.readiness || buildDeterministicReadiness(interview);
  const evaluatedCount = (interview.questions || []).filter(
    (q) => q.evaluation && q.evaluation.status !== "not_attempted"
  ).length;
  const expectedQuestionCount = QUESTION_COUNT_BY_DURATION[interview.durationMode] || null;
  const endedEarly = Boolean(expectedQuestionCount && evaluatedCount < expectedQuestionCount);

  return {
    interviewId: interview._id,
    role: interview.role,
    experience: interview.experience,
    mode: interview.mode,
    durationMode: interview.durationMode,
    status: interview.status,
    finalScore: Number((interview.finalScore || 0).toFixed(1)),
    evaluatedCount,
    expectedQuestionCount,
    endedEarly,
    readiness,
    placementPrepPlan: interview.placementPrepPlan,
    confidence: Number(((readiness.criteria?.clarity || 0) * 2).toFixed(1)),
    communication: Number(((readiness.criteria?.relevance || 0) * 2).toFixed(1)),
    correctness: Number(((readiness.criteria?.accuracy || 0) * 2).toFixed(1)),
    questionWiseScore: interview.questions,
  };
}
