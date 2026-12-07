import crypto from "crypto";
import mongoose from "mongoose";

const EvaluationSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["pending", "evaluated", "not_attempted", "time_expired", "too_short"],
      default: "pending",
    },
    score: { type: Number, min: 0, max: 10, default: 0 },
    criteria: {
      clarity: { type: Number, min: 0, max: 5, default: 0 },
      depth: { type: Number, min: 0, max: 5, default: 0 },
      accuracy: { type: Number, min: 0, max: 5, default: 0 },
      relevance: { type: Number, min: 0, max: 5, default: 0 },
    },
    star: {
      situation: Number,
      task: Number,
      action: Number,
      result: Number,
      missingParts: [String],
    },
    deterministic: {
      wordCount: Number,
      keyPointCoverage: Number,
      formulaVersion: String,
    },
    strengths: [String],
    missingConcepts: [String],
    feedback: String,
    improvedUserAnswer: { type: String, required: true, maxlength: 1400 },
    rewriteImprovements: {
      type: [{ type: String, minlength: 4, maxlength: 160 }],
      validate: [
        (value) => value.length >= 1 && value.length <= 3,
        "Expected 1 to 3 rewrite improvements",
      ],
    },
    followUp: {
      trigger: Boolean,
      reason: String,
      targetGap: String,
    },
  },
  { _id: false }
);

const QuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, default: () => crypto.randomUUID() },
    parentQuestionId: { type: String, default: null },
    isFollowUp: { type: Boolean, default: false },
    followUpType: {
      type: String,
      enum: ["clarify", "depth", "challenge", "edge_case", "trade_off", "ownership", null],
      default: null,
    },
    hintUsed: { type: Boolean, default: false },
    replayCount: { type: Number, default: 0 },
    text: { type: String, maxlength: 360 },
    targetSkill: String,
    topic: String,
    difficulty: { type: String, enum: ["easy", "medium", "hard"] },
    timeLimitSeconds: Number,
    expectedKeyPoints: [String],
    resumeEvidence: [{ excerptId: String, quote: String }],
    answer: { type: String, default: "", maxlength: 8000 },
    evaluation: EvaluationSchema,
    drillAttempts: [
      {
        answer: String,
        evaluation: EvaluationSchema,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    // Legacy compatibility fields for existing records and endpoints
    question: String,
    timeLimit: Number,
    feedback: String,
    score: { type: Number, default: 0 },
    confidence: { type: Number, default: 0 },
    communication: { type: Number, default: 0 },
    correctness: { type: Number, default: 0 },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResumeProfile",
      default: null,
    },
    profileSource: {
      type: String,
      enum: ["resume", "manual"],
      required: true,
    },
    role: {
      type: String,
      required: true,
      maxlength: 100,
    },
    experience: {
      type: String,
      required: true,
      maxlength: 240,
    },
    mode: {
      type: String,
      enum: ["Technical", "HR", "Mixed"],
      required: true,
    },
    sessionMode: {
      type: String,
      enum: ["practice", "real"],
      default: "practice",
    },
    sessionStyle: {
      type: String,
      enum: ["practice", "real"],
      default: "practice",
    },
    companyPreset: {
      type: String,
      enum: ["General", "Product", "Service", "Startup", "FinTech"],
      default: "General",
    },
    companyTrack: {
      type: String,
      enum: ["General", "Product", "Service", "Startup", "FinTech"],
      default: "General",
    },
    coveredTopics: {
      type: [String],
      default: [],
    },
    hintsUsed: {
      type: Number,
      default: 0,
    },
    currentStage: {
      type: String,
      enum: [
        "intro",
        "resume_deep_dive",
        "core_cs",
        "scenario_design",
        "behavioral",
        "candidate_questions",
        "closing",
      ],
      default: "intro",
    },
    durationMode: {
      type: String,
      enum: ["rapid_15", "standard_30", "full_45", "flexible"],
      required: true,
    },
    durationMinutes: {
      type: Number,
      enum: [0, 15, 30, 45],
      required: true,
    },
    startedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    targetJd: { type: String, default: "", maxlength: 1500 },
    profile: {
      type: Object,
      required: true,
    },
    questions: [QuestionSchema],
    finalScore: { type: Number, min: 0, max: 10, default: 0 },
    readiness: {
      criteria: Object,
      topicScores: Object,
      jdSkillGaps: [Object],
    },
    placementPrepPlan: { type: Object, default: null },
    status: {
      type: String,
      enum: ["created", "in_progress", "completed", "expired", "Incompleted"],
      default: "created",
      index: true,
    },
    aiMetrics: [
      {
        operation: String,
        model: String,
        durationMs: Number,
        retryCount: Number,
        inputTokens: Number,
        outputTokens: Number,
        providerRequestId: String,
        outcome: String,
      },
    ],
    // Legacy compatibility field for existing records
    resumeText: { type: String },
  },
  { timestamps: true }
);

interviewSchema.index({ userId: 1, createdAt: -1 });

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
