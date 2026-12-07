import crypto from "crypto";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockVerifyIdToken,
  mockAxiosPost,
  mockUserFindById,
  mockUserFindOneAndUpdate,
  mockUserUpdateOne,
  mockInterviewFindOne,
  mockInterviewCreate,
  mockResumeProfileFindOne,
  mockPaymentFindOne,
  mockPaymentFindOneAndUpdate,
  mockRazorpayPaymentsFetch,
} = vi.hoisted(() => ({
  mockVerifyIdToken: vi.fn(),
  mockAxiosPost: vi.fn(),
  mockUserFindById: vi.fn(),
  mockUserFindOneAndUpdate: vi.fn(),
  mockUserUpdateOne: vi.fn(),
  mockInterviewFindOne: vi.fn(),
  mockInterviewCreate: vi.fn(),
  mockResumeProfileFindOne: vi.fn(),
  mockPaymentFindOne: vi.fn(),
  mockPaymentFindOneAndUpdate: vi.fn(),
  mockRazorpayPaymentsFetch: vi.fn(),
}));

vi.mock("axios", () => ({
  default: {
    post: mockAxiosPost,
  },
}));

vi.mock("firebase-admin/app", () => ({
  getApps: vi.fn(() => [{ name: "default" }]),
  initializeApp: vi.fn(),
}));

vi.mock("firebase-admin/auth", () => ({
  getAuth: vi.fn(() => ({
    verifyIdToken: mockVerifyIdToken,
  })),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    findById: mockUserFindById,
    findOne: vi.fn(),
    create: vi.fn(),
    findOneAndUpdate: mockUserFindOneAndUpdate,
    findByIdAndUpdate: vi.fn().mockResolvedValue({ _id: "507f1f77bcf86cd799439011", credits: 600 }),
    updateOne: mockUserUpdateOne,
  },
}));

vi.mock("../models/interview.model.js", () => ({
  default: {
    findOne: mockInterviewFindOne,
    create: mockInterviewCreate,
    find: vi.fn(),
    countDocuments: vi.fn(),
  },
}));

vi.mock("../models/resumeProfile.model.js", () => ({
  default: {
    findOne: mockResumeProfileFindOne,
  },
}));

vi.mock("../models/payment.model.js", () => ({
  default: {
    findOne: mockPaymentFindOne,
    findOneAndUpdate: mockPaymentFindOneAndUpdate,
  },
}));

vi.mock("../services/razorpay.service.js", () => ({
  default: {
    payments: {
      fetch: mockRazorpayPaymentsFetch,
    },
  },
}));

import app from "../index.js";
import { resetDailyCaps } from "../middlewares/rateLimit.js";

const USER_A = "507f1f77bcf86cd799439011";
const USER_B = "507f1f77bcf86cd799439022";
const INTERVIEW_ID = "507f1f77bcf86cd799439033";

function authCookieFor(userId) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "1h" });
  return `token=${token}`;
}

describe("P8 Supertest API Security, Credits, Payments & Rate Limits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetDailyCaps();
    process.env.JWT_SECRET = "test_jwt_secret_p8";
    process.env.OPENROUTER_API_KEY = "test_openrouter_key_p8";
    process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret_p8";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_rzp_wh_secret_p8";
    process.env.DAILY_AI_TURN_LIMIT = "100";
    mockUserFindById.mockImplementation((id) => ({
      _id: id,
      credits: 600,
      select: vi.fn().mockResolvedValue({ _id: id, credits: 600 }),
    }));
  });

  it("Auth: rejects fake Firebase token with 401", async () => {
    mockVerifyIdToken.mockRejectedValueOnce(new Error("Firebase ID token has invalid signature"));

    const res = await request(app)
      .post("/api/auth/google")
      .set("X-Requested-With", "XMLHttpRequest")
      .send({ idToken: "fake.firebase.token" });

    expect(res.status).toBe(401);
  });

  it("Ownership: User B cannot read User A's interview (404)", async () => {
    mockInterviewFindOne.mockResolvedValueOnce(null);

    const res = await request(app)
      .get(`/api/interview/${INTERVIEW_ID}`)
      .set("Cookie", authCookieFor(USER_B));

    expect(res.status).toBe(404);
    expect(mockInterviewFindOne).toHaveBeenCalledWith({
      _id: INTERVIEW_ID,
      userId: USER_B,
    });
  });

  it("Credits: atomic decrement under 2 parallel create requests + single refund on AI/persist failure", async () => {
    let availableCredits = 50;
    mockUserFindById.mockImplementation(() => ({
      select: vi.fn().mockResolvedValue({ _id: USER_A, credits: availableCredits }),
    }));
    mockUserFindOneAndUpdate.mockImplementation(async (query) => {
      const minRequired = query?.credits?.$gte ?? 50;
      if (availableCredits >= minRequired) {
        availableCredits -= minRequired;
        return { _id: USER_A, credits: availableCredits };
      }
      return null;
    });

    mockAxiosPost.mockResolvedValue({
      data: {
        id: "req-open",
        choices: [
          {
            message: {
              content: JSON.stringify({
                topicSeeds: ["Backend", "Databases"],
                openingQuestion: {
                  id: crypto.randomUUID(),
                  parentQuestionId: null,
                  isFollowUp: false,
                  text: "Tell me about your recent backend API project and its architecture.",
                  targetSkill: "Node.js",
                  topic: "project",
                  difficulty: "easy",
                  timeLimitSeconds: 90,
                  expectedKeyPoints: ["architecture", "database"],
                  resumeEvidence: [],
                },
              }),
            },
          },
        ],
        usage: { prompt_tokens: 50, completion_tokens: 80 },
      },
    });

    mockInterviewCreate.mockImplementation(async (doc) => ({
      _id: INTERVIEW_ID,
      ...doc,
    }));

    const payload = {
      mode: "Technical",
      durationMode: "rapid_15",
      manualSetup: { role: "Backend Engineer", experience: "2 Years" },
    };

    const [res1, res2] = await Promise.all([
      request(app)
        .post("/api/interview/create")
        .set("X-Requested-With", "XMLHttpRequest")
        .set("Cookie", authCookieFor(USER_A))
        .send(payload),
      request(app)
        .post("/api/interview/create")
        .set("X-Requested-With", "XMLHttpRequest")
        .set("Cookie", authCookieFor(USER_A))
        .send(payload),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 400]);

    // Now test single refund when Interview.create fails after credit reservation
    availableCredits = 100;
    mockInterviewCreate.mockRejectedValueOnce(new Error("DB write error"));
    mockUserUpdateOne.mockResolvedValue({ modifiedCount: 1 });

    const failRes = await request(app)
      .post("/api/interview/create")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send(payload);

    expect(failRes.status).toBe(500);
    expect(mockUserUpdateOne).toHaveBeenCalledTimes(1);
    expect(mockUserUpdateOne).toHaveBeenCalledWith(
      { _id: USER_A },
      { $inc: { credits: 50 } }
    );
  });

  it("Payments: double verify idempotency + payment.captured webhook", async () => {
    const orderId = "order_p8_1";
    const paymentId = "pay_p8_1";
    const sig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const record = {
      _id: "paydoc_1",
      userId: USER_A,
      razorpayOrderId: orderId,
      amount: 499,
      credits: 500,
      status: "created",
    };

    mockPaymentFindOne.mockResolvedValue(record);
    mockRazorpayPaymentsFetch.mockResolvedValue({
      id: paymentId,
      order_id: orderId,
      status: "captured",
      amount: 49900,
    });
    mockPaymentFindOneAndUpdate
      .mockResolvedValueOnce({ ...record, status: "paid", razorpayPaymentId: paymentId })
      .mockResolvedValueOnce(null);

    const firstVerify = await request(app)
      .post("/api/payment/verify")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig,
      });
    expect(firstVerify.status).toBe(200);

    const secondVerify = await request(app)
      .post("/api/payment/verify")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig,
      });
    expect(secondVerify.status).toBe(200);

    const rawWebhook = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: paymentId,
            order_id: orderId,
            status: "captured",
            amount: 49900,
          },
        },
      },
    });
    const whSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawWebhook)
      .digest("hex");

    const whRes = await request(app)
      .post("/api/payment/webhook")
      .set("Content-Type", "application/json")
      .set("X-Razorpay-Signature", whSig)
      .send(rawWebhook);
    expect(whRes.status).toBe(200);
  });

  it("Rate-limit 429 & expired session late-answer handling", async () => {
    const qId = crypto.randomUUID();
    mockInterviewFindOne.mockResolvedValue({
      _id: INTERVIEW_ID,
      userId: USER_A,
      mode: "Technical",
      status: "in_progress",
      expiresAt: new Date(Date.now() - 60_000),
      aiMetrics: [],
      questions: [
        {
          id: qId,
          text: "Explain ACID properties.",
          topic: "core_cs",
          expectedKeyPoints: ["atomicity", "consistency"],
          answer: "",
        },
      ],
      save: vi.fn().mockResolvedValue(true),
    });

    const lateRes = await request(app)
      .post("/api/interview/submit-answer")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send({
        interviewId: INTERVIEW_ID,
        questionId: qId,
        answer: "Atomicity means all or nothing.",
      });

    expect(lateRes.status).toBe(200);
    expect(lateRes.body.sessionExpired).toBe(true);
    expect(lateRes.body.isCompleted).toBe(true);

    // Daily AI cap 429 check
    process.env.DAILY_AI_TURN_LIMIT = "1";
    const blockedRes = await request(app)
      .post("/api/interview/submit-answer")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send({
        interviewId: INTERVIEW_ID,
        questionId: qId,
        answer: "Second request should hit 429.",
      });

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.code).toBe("DAILY_LIMIT_EXCEEDED");
  });

  it("Setup payload aliases: accepts mode, pacing, sessionStyle, companyTrack, and resumeId on POST /api/interview/create (201)", async () => {
    const RESUME_ID = "507f1f77bcf86cd799439044";
    mockResumeProfileFindOne.mockResolvedValueOnce({
      _id: RESUME_ID,
      userId: USER_A,
      profile: {
        role: "Backend Engineer",
        experience: { summary: "2 years Node.js", years: 2, level: "junior" },
        skills: [{ name: "Node.js", evidenceRefs: ["p1-e1"] }],
        projects: [
          {
            name: "Order Service",
            summary: "Built idempotent order processing API.",
            evidenceRefs: ["p1-e1"],
          },
        ],
        education: ["B.Tech CSE"],
        summary: "Backend developer experienced in Node.js and MongoDB.",
        sourceExcerpts: [
          {
            id: "p1-e1",
            page: 1,
            text: "Built idempotent Order Service in Node.js and MongoDB.",
          },
        ],
      },
    });
    mockUserFindOneAndUpdate.mockResolvedValueOnce({ _id: USER_A, credits: 550 });
    mockAxiosPost.mockResolvedValueOnce({
      data: {
        id: "req-alias-open",
        choices: [
          {
            message: {
              content: JSON.stringify({
                topicSeeds: ["Order Service", "Databases"],
                openingQuestion: {
                  id: crypto.randomUUID(),
                  parentQuestionId: null,
                  isFollowUp: false,
                  text: "Walk me through the architecture of your Order Service.",
                  targetSkill: "Node.js",
                  topic: "project",
                  difficulty: "easy",
                  timeLimitSeconds: 90,
                  expectedKeyPoints: ["idempotency", "database"],
                  resumeEvidence: [{ excerptId: "p1-e1", quote: "Built idempotent Order Service in Node.js" }],
                },
              }),
            },
          },
        ],
        usage: { prompt_tokens: 60, completion_tokens: 90 },
      },
    });
    mockInterviewCreate.mockImplementationOnce(async (doc) => ({
      _id: INTERVIEW_ID,
      ...doc,
    }));

    const res = await request(app)
      .post("/api/interview/create")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send({
        mode: "technical",
        pacing: "rapid_15",
        sessionStyle: "PRACTICE",
        companyTrack: "fintech",
        resumeId: RESUME_ID,
      });

    expect(res.status).toBe(201);
    expect(res.body.mode).toBe("Technical");
    expect(res.body.sessionMode).toBe("practice");
    expect(res.body.companyPreset).toBe("FinTech");
    expect(res.body.currentQuestion).toBeDefined();
    expect(res.body.questions).toHaveLength(1);
  });

  it("Route match & empty resumeId coercion: POST /api/interview/create never hits 404 when resumeId is empty", async () => {
    mockUserFindOneAndUpdate.mockResolvedValueOnce({ _id: USER_A, credits: 550 });
    mockAxiosPost.mockResolvedValueOnce({
      data: {
        id: "req-empty-resume",
        choices: [
          {
            message: {
              content: JSON.stringify({
                topicSeeds: ["Backend", "Databases"],
                openingQuestion: {
                  id: crypto.randomUUID(),
                  parentQuestionId: null,
                  isFollowUp: false,
                  text: "Explain how you design idempotent REST APIs.",
                  targetSkill: "Node.js",
                  topic: "core_cs",
                  difficulty: "easy",
                  timeLimitSeconds: 90,
                  expectedKeyPoints: ["idempotency", "status codes"],
                  resumeEvidence: [],
                },
              }),
            },
          },
        ],
        usage: { prompt_tokens: 40, completion_tokens: 70 },
      },
    });
    mockInterviewCreate.mockImplementationOnce(async (doc) => ({
      _id: INTERVIEW_ID,
      ...doc,
    }));

    const res = await request(app)
      .post("/api/interview/create")
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", authCookieFor(USER_A))
      .send({
        mode: "Technical",
        durationMode: "standard_30",
        resumeId: "",
        manualSetup: { role: "Backend Engineer", experience: "2 Years" },
      });

    expect(res.status).toBe(201);
    expect(res.body.currentQuestion.text).toContain("idempotent REST APIs");
  });

  it("Cross-site Bearer auth: isAuth accepts Authorization: Bearer <token> without cookies", async () => {
    mockInterviewFindOne.mockResolvedValueOnce(null);
    const token = jwt.sign({ userId: USER_A }, process.env.JWT_SECRET, { expiresIn: "1h" });

    const res = await request(app)
      .get(`/api/interview/${INTERVIEW_ID}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
    expect(mockInterviewFindOne).toHaveBeenCalledWith({
      _id: INTERVIEW_ID,
      userId: USER_A,
    });
  });
});
