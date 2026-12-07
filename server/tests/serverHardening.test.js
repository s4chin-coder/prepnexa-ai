import mongoose from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockUserUpdateOne,
  mockInterviewFind,
  mockInterviewCountDocuments,
  mockLoggerWarn,
} = vi.hoisted(() => ({
  mockUserUpdateOne: vi.fn(),
  mockInterviewFind: vi.fn(),
  mockInterviewCountDocuments: vi.fn(),
  mockLoggerWarn: vi.fn(),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    updateOne: mockUserUpdateOne,
    findOneAndUpdate: vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock("../models/interview.model.js", () => ({
  default: {
    find: mockInterviewFind,
    countDocuments: mockInterviewCountDocuments,
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("../lib/logger.js", () => ({
  logger: {
    info: vi.fn(),
    warn: mockLoggerWarn,
    error: vi.fn(),
  },
  createHttpLogger: vi.fn(() => (_req, _res, next) => next()),
}));

import { getAllowedOrigins, validateEnv } from "../config/env.js";
import {
  createRateLimiter,
  dailyAiCap,
  resetDailyCaps,
} from "../middlewares/rateLimit.js";
import { validateBody, validateObjectIdParam } from "../middlewares/validate.js";
import {
  createSingleUseCreditRefund,
  listOwnedInterviews,
} from "../services/interview.service.js";
import { z } from "zod";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    getHeader(name) {
      return this.headers[name];
    },
    append() {},
  };
}

describe("P2 Server Hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetDailyCaps();
  });

  it("validateEnv fails fast with missing key names without leaking secret values", () => {
    expect(() =>
      validateEnv({
        JWT_SECRET: "super-secret-value-123",
        CLIENT_URL: "http://localhost:5173",
      })
    ).toThrow(/OPENROUTER_API_KEY/);

    try {
      validateEnv({
        JWT_SECRET: "super-secret-value-123",
      });
    } catch (err) {
      expect(err.message).not.toContain("super-secret-value-123");
      expect(err.message).toContain("CLIENT_URL");
      expect(err.message).toContain("MONGO_URI");
    }
  });

  it("getAllowedOrigins parses comma-separated CLIENT_URL with no hardcoded origins", () => {
    const origins = getAllowedOrigins("https://app.example.com, https://admin.example.com ");
    expect(origins).toEqual(["https://app.example.com", "https://admin.example.com"]);
    expect(getAllowedOrigins("")).toEqual([]);
  });

  it("validateObjectIdParam returns 404 on invalid ObjectId and calls next() on valid ObjectId", () => {
    const middleware = validateObjectIdParam("id");

    const badReq = { params: { id: "invalid-object-id" } };
    const badRes = createMockRes();
    const badNext = vi.fn();
    middleware(badReq, badRes, badNext);

    expect(badRes.statusCode).toBe(404);
    expect(badRes.body?.code).toBe("NOT_FOUND");
    expect(badNext).not.toHaveBeenCalled();

    const goodReq = { params: { id: "507f1f77bcf86cd799439011" } };
    const goodRes = createMockRes();
    const goodNext = vi.fn();
    middleware(goodReq, goodRes, goodNext);

    expect(goodNext).toHaveBeenCalledTimes(1);
  });

  it("validateBody returns 400 on invalid request payload", () => {
    const schema = z.object({ planId: z.string().min(1) });
    const middleware = validateBody(schema);

    const req = { body: { planId: "" } };
    const res = createMockRes();
    const next = vi.fn();
    middleware(req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body?.code).toBe("VALIDATION_ERROR");
    expect(next).not.toHaveBeenCalled();
  });

  it("dailyAiCap returns 429 once per-user daily cap is exceeded", () => {
    process.env.DAILY_AI_TURN_LIMIT = "2";
    const middleware = dailyAiCap("ai_turn");

    for (let i = 0; i < 2; i++) {
      const req = { userId: "user_cap_1" };
      const res = createMockRes();
      const next = vi.fn();
      middleware(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    }

    const blockedReq = { userId: "user_cap_1" };
    const blockedRes = createMockRes();
    const blockedNext = vi.fn();
    middleware(blockedReq, blockedRes, blockedNext);

    expect(blockedRes.statusCode).toBe(429);
    expect(blockedRes.body?.code).toBe("DAILY_LIMIT_EXCEEDED");
    expect(blockedNext).not.toHaveBeenCalled();
  });

  it("express-rate-limit middleware returns 429 when max requests are exceeded", async () => {
    const limiter = createRateLimiter({
      windowMs: 60 * 1000,
      max: 2,
      message: "Rate limit hit",
      skipInTest: false,
    });

    const makeReq = () => ({
      ip: "127.0.0.1",
      userId: "user_rl_1",
      app: { get: () => false },
      headers: {},
    });

    for (let i = 0; i < 2; i++) {
      const res = createMockRes();
      const next = vi.fn();
      await limiter(makeReq(), res, next);
      expect(next).toHaveBeenCalledTimes(1);
    }

    const blockedRes = createMockRes();
    const blockedNext = vi.fn();
    await limiter(makeReq(), blockedRes, blockedNext);

    expect(blockedRes.statusCode).toBe(429);
    expect(blockedRes.body?.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(blockedNext).not.toHaveBeenCalled();
  });

  it("createSingleUseCreditRefund refunds credits at most once and logs the refund", async () => {
    mockUserUpdateOne.mockResolvedValue({ modifiedCount: 1 });

    const refundOnce = createSingleUseCreditRefund("user_refund_1", 50, {
      operation: "create_interview",
    });

    const first = await refundOnce("AI_FAILED");
    const second = await refundOnce("AI_FAILED");

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(mockUserUpdateOne).toHaveBeenCalledTimes(1);
    expect(mockUserUpdateOne).toHaveBeenCalledWith(
      { _id: "user_refund_1" },
      { $inc: { credits: 50 } }
    );
    expect(mockLoggerWarn).toHaveBeenCalledTimes(1);
  });

  it("listOwnedInterviews applies page and limit pagination", async () => {
    const mockSelect = vi.fn().mockResolvedValue([{ _id: "i1" }]);
    const mockLimit = vi.fn().mockReturnValue({ select: mockSelect });
    const mockSkip = vi.fn().mockReturnValue({ limit: mockLimit });
    const mockSort = vi.fn().mockReturnValue({ skip: mockSkip });
    mockInterviewFind.mockReturnValue({ sort: mockSort });
    mockInterviewCountDocuments.mockResolvedValue(25);

    const result = await listOwnedInterviews({
      userId: "user_hist_1",
      page: 2,
      limit: 10,
    });

    expect(mockSkip).toHaveBeenCalledWith(10);
    expect(mockLimit).toHaveBeenCalledWith(10);
    expect(result).toEqual({
      interviews: [{ _id: "i1" }],
      total: 25,
      page: 2,
      limit: 10,
      totalPages: 3,
    });
  });

  it("mongoose.trusted preserves $gte operator when sanitizeFilter is enabled", () => {
    mongoose.set("sanitizeFilter", true);
    const TestSchema = new mongoose.Schema({ credits: Number });
    const TestModel =
      mongoose.models.SanitizeFilterTest ||
      mongoose.model("SanitizeFilterTest", TestSchema);

    const query = TestModel.findOne({ credits: mongoose.trusted({ $gte: 50 }) });
    const filter = query.getFilter();
    expect(filter.credits.$gte).toBe(50);
    expect(() => query.cast(TestModel)).not.toThrow();
  });
});
