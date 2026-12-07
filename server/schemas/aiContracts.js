import { z } from "zod";

export const InterviewModeSchema = z.enum(["Technical", "HR", "Mixed"]);

export const DurationModeSchema = z.enum([
  "rapid_15",
  "standard_30",
  "full_45",
  "flexible",
]);

export const PacingPlanSchema = z.object({
  durationMode: DurationModeSchema,
  durationMinutes: z.union([z.literal(0), z.literal(15), z.literal(30), z.literal(45)]),
  questionCount: z.union([z.literal(5), z.literal(8), z.literal(12)]),
  sessionCountdownEnabled: z.boolean(),
}).strict();

export const TargetJdSchema = z.string()
  .trim()
  .max(1500)
  .transform((value) => value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim());

export const SourceExcerptSchema = z.object({
  id: z.string().regex(/^p[1-9]\d*-e[1-9]\d*$/),
  page: z.number().int().min(1).max(12),
  text: z.string().trim().min(12).max(500),
}).strict();

export const ParsedResumeProfileSchema = z.object({
  role: z.string().trim().min(2).max(100),
  experience: z.object({
    summary: z.string().trim().min(2).max(240),
    years: z.number().min(0).max(50).nullable(),
    level: z.enum(["fresher", "junior", "mid", "senior"]),
  }).strict(),
  skills: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    evidenceRefs: z.array(z.string()).min(1).max(3),
  }).strict()).max(20),
  projects: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    summary: z.string().trim().min(8).max(300),
    evidenceRefs: z.array(z.string()).min(1).max(3),
  }).strict()).max(6),
  education: z.array(z.string().trim().min(2).max(180)).max(5),
  summary: z.string().trim().min(20).max(500),
  sourceExcerpts: z.array(SourceExcerptSchema).min(1).max(40),
}).strict();

export const ManualSetupSchema = z.object({
  role: z.string().trim().min(2).max(100),
  experience: z.string().trim().min(2).max(240),
  skills: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  projects: z.array(z.string().trim().min(1).max(160)).max(4).default([]),
}).strict();

export const SessionModeSchema = z.enum(["practice", "real"]);

export const CompanyPresetSchema = z.enum([
  "General",
  "Product",
  "Service",
  "Startup",
  "FinTech",
]);

export const InterviewStageSchema = z.enum([
  "intro",
  "resume_deep_dive",
  "core_cs",
  "scenario_design",
  "behavioral",
  "candidate_questions",
  "closing",
]);

export const FollowUpTypeSchema = z.enum([
  "clarify",
  "depth",
  "challenge",
  "edge_case",
  "trade_off",
  "ownership",
]);

function normalizeModeValue(val) {
  if (typeof val !== "string") return val;
  const lower = val.trim().toLowerCase();
  if (lower === "technical") return "Technical";
  if (lower === "hr") return "HR";
  if (lower === "mixed") return "Mixed";
  return val.trim();
}

function normalizeCompanyPresetValue(val) {
  if (typeof val !== "string") return val;
  const lower = val.trim().toLowerCase();
  if (lower === "general") return "General";
  if (lower === "product") return "Product";
  if (lower === "service") return "Service";
  if (lower === "startup") return "Startup";
  if (lower === "fintech") return "FinTech";
  return val.trim();
}

function normalizeCreateInterviewInput(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const {
    pacing,
    sessionStyle,
    companyTrack,
    companyStyle,
    ...rest
  } = raw;

  const rawResumeId = typeof rest.resumeId === "string" ? rest.resumeId.trim() : rest.resumeId;
  const normalizedResumeId =
    rawResumeId === undefined ||
    rawResumeId === null ||
    rawResumeId === "" ||
    rawResumeId === "undefined" ||
    rawResumeId === "null"
      ? undefined
      : rawResumeId;

  return {
    ...rest,
    ...(normalizedResumeId !== undefined ? { resumeId: normalizedResumeId } : { resumeId: undefined }),
    mode: normalizeModeValue(rest.mode),
    durationMode: rest.durationMode ?? pacing ?? "standard_30",
    sessionMode:
      typeof (rest.sessionMode ?? sessionStyle) === "string"
        ? (rest.sessionMode ?? sessionStyle).trim().toLowerCase()
        : rest.sessionMode ?? sessionStyle ?? "practice",
    companyPreset: normalizeCompanyPresetValue(
      rest.companyPreset ?? companyTrack ?? companyStyle ?? "General"
    ),
  };
}

export const CreateInterviewRequestSchema = z.preprocess(
  normalizeCreateInterviewInput,
  z
    .object({
      mode: InterviewModeSchema,
      durationMode: DurationModeSchema.default("standard_30"),
      sessionMode: SessionModeSchema.default("practice"),
      companyPreset: CompanyPresetSchema.default("General"),
      targetJd: TargetJdSchema.default(""),
      resumeId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
      manualSetup: ManualSetupSchema.optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      if (Boolean(value.resumeId) === Boolean(value.manualSetup)) {
        ctx.addIssue({
          code: "custom",
          message: "Provide exactly one of resumeId or manualSetup",
        });
      }
    })
);

export const GeneratedQuestionSchema = z.object({
  id: z.string().uuid(),
  parentQuestionId: z.string().uuid().nullable(),
  isFollowUp: z.boolean(),
  text: z.string().trim().min(12).max(360),
  targetSkill: z.string().trim().min(1).max(80),
  topic: z.enum(["intro", "project", "core_cs", "coding", "behavioral", "role_fit"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  timeLimitSeconds: z.number().int().min(45).max(180),
  expectedKeyPoints: z.array(z.string().trim().min(2).max(120)).min(2).max(6),
  resumeEvidence: z.array(z.object({
    excerptId: z.string(),
    quote: z.string().trim().min(8).max(220),
  }).strict()).max(2),
}).strict();

export const GeneratedQuestionSetSchema = z.object({
  questionCount: z.union([z.literal(5), z.literal(8), z.literal(12)]),
  questions: z.array(GeneratedQuestionSchema).min(5).max(12),
}).strict().superRefine((value, ctx) => {
  if (value.questions.length !== value.questionCount) {
    ctx.addIssue({ code: "custom", message: "Question count does not match pacing" });
  }
  if (value.questions.some((question) => question.isFollowUp || question.parentQuestionId !== null)) {
    ctx.addIssue({ code: "custom", message: "Main set cannot contain follow-ups" });
  }
});

export const StarAssessmentSchema = z.object({
  situation: z.number().int().min(0).max(2),
  task: z.number().int().min(0).max(2),
  action: z.number().int().min(0).max(3),
  result: z.number().int().min(0).max(3),
  missingParts: z.array(z.enum(["situation", "task", "action", "result"])).max(4),
}).strict();

export const KeyPointJudgementSchema = z.object({
  point: z.string().trim().min(1).max(160),
  covered: z.boolean(),
  evidence: z.string().trim().max(220),
}).strict();

export const AnswerEvaluationSchema = z.object({
  score: z.number().min(0).max(10),
  criteria: z.object({
    clarity: z.number().int().min(0).max(5),
    depth: z.number().int().min(0).max(5),
    accuracy: z.number().int().min(0).max(5),
    relevance: z.number().int().min(0).max(5),
  }).strict(),
  star: StarAssessmentSchema.nullable(),
  keyPointJudgements: z.array(KeyPointJudgementSchema).max(6).optional(),
  strengths: z.array(z.string().trim().min(3).max(180)).max(3),
  missingConcepts: z.array(z.string().trim().min(2).max(100)).max(6),
  feedback: z.string().trim().min(12).max(700),
  improvedUserAnswer: z.string().trim().min(20).max(1400),
  rewriteImprovements: z.array(z.string().trim().min(4).max(160)).min(1).max(3),
  interviewerReply: z.string().trim().min(8).max(260),
  followUp: z.object({
    trigger: z.boolean(),
    reason: z.string().trim().min(3).max(160),
    targetGap: z.string().trim().min(2).max(100).nullable(),
    followUpType: FollowUpTypeSchema.nullable().optional(),
  }).strict(),
}).strict();

export const PlacementPrepPlanSchema = z.object({
  readinessSummary: z.string().trim().min(20).max(500),
  jdSkillGaps: z.array(z.object({
    skill: z.string().trim().min(1).max(80),
    evidence: z.string().trim().min(8).max(220),
    priority: z.enum(["high", "medium", "low"]),
  }).strict()).max(10),
  days: z.array(z.object({
    day: z.number().int().min(1).max(7),
    focus: z.string().trim().min(3).max(100),
    why: z.string().trim().min(12).max(240),
    actions: z.array(z.string().trim().min(3).max(180)).min(2).max(4),
    practiceQuestionIds: z.array(z.string().uuid()).max(3),
  }).strict()).length(7),
}).strict();
