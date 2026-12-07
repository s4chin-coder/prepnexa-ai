import express from "express";
import { z } from "zod";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import { aiRateLimiter, dailyAiCap } from "../middlewares/rateLimit.js";
import {
  ObjectIdSchema,
  validateBody,
  validateObjectIdParam,
  validateQuery,
} from "../middlewares/validate.js";
import { CreateInterviewRequestSchema } from "../schemas/aiContracts.js";
import {
  analyzeResume,
  createInterview,
  finishInterview,
  getInterviewById,
  getInterviewReport,
  getLatestResume,
  getMyInterviews,
  getProgressSummaryController,
  retryWeakestQuestion,
  startInterviewSession,
  submitAnswer,
} from "../controllers/interview.controller.js";

const RetryWeakestBodySchema = z
  .object({
    questionId: z.string().trim().min(1).optional(),
    answer: z.string().max(8000).optional(),
    timeTaken: z.coerce.number().min(0).max(3600).optional(),
  })
  .optional()
  .default({});

const SubmitAnswerBodySchema = z.object({
  interviewId: z.string().trim().min(1),
  questionId: z.string().trim().min(1).optional(),
  questionIndex: z.coerce.number().int().min(0).max(50).optional(),
  answer: z.string().max(8000).optional().default(""),
  timeTaken: z.coerce.number().min(0).max(3600).optional(),
  replayCount: z.coerce.number().int().min(0).max(50).optional(),
});

const HistoryPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const interviewRouter = express.Router();

// Resume intake & latest profile lookup
interviewRouter.post(
  "/resume",
  isAuth,
  aiRateLimiter,
  dailyAiCap("resume_upload"),
  upload.single("resume"),
  analyzeResume
);
interviewRouter.get("/resume/latest", isAuth, getLatestResume);

// Placement session lifecycle
interviewRouter.post(
  "/create",
  isAuth,
  aiRateLimiter,
  dailyAiCap("ai_turn"),
  validateBody(CreateInterviewRequestSchema),
  createInterview
);
interviewRouter.post(
  "/:id/start",
  isAuth,
  validateObjectIdParam("id"),
  startInterviewSession
);
interviewRouter.post(
  "/:id/finish",
  isAuth,
  validateObjectIdParam("id"),
  finishInterview
);
interviewRouter.post(
  "/:id/retry-weakest",
  isAuth,
  aiRateLimiter,
  dailyAiCap("ai_turn"),
  validateObjectIdParam("id"),
  validateBody(RetryWeakestBodySchema),
  retryWeakestQuestion
);

// Active answer submission & history routes
interviewRouter.post(
  "/submit-answer",
  isAuth,
  aiRateLimiter,
  dailyAiCap("ai_turn"),
  validateBody(SubmitAnswerBodySchema),
  submitAnswer
);
interviewRouter.get(
  "/get-interview",
  isAuth,
  validateQuery(HistoryPaginationQuerySchema),
  getMyInterviews
);
interviewRouter.get("/progress", isAuth, getProgressSummaryController);
interviewRouter.get(
  "/report/:id",
  isAuth,
  validateObjectIdParam("id"),
  getInterviewReport
);

// Interview lookup by ID
interviewRouter.get("/:id", isAuth, validateObjectIdParam("id"), getInterviewById);

export default interviewRouter;
