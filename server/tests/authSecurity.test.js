import { beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";

const mockVerifyIdToken = vi.fn();

vi.mock("firebase-admin/app", () => ({
  getApps: vi.fn(() => [{ name: "default" }]),
  getApp: vi.fn(() => ({ name: "default" })),
  initializeApp: vi.fn(),
}));

vi.mock("firebase-admin/auth", () => ({
  getAuth: vi.fn(() => ({
    verifyIdToken: mockVerifyIdToken,
  })),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    findOne: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
  },
}));

import User from "../models/user.model.js";
import { googleAuth } from "../controllers/auth.controller.js";
import isAuth from "../middlewares/isAuth.js";
import csrfProtection from "../middlewares/csrf.js";

function createMockReq({
  method = "POST",
  originalUrl = "/api/auth/google",
  path = "/auth/google",
  headers = {},
  cookies = {},
  body = {},
} = {}) {
  const normalizedHeaders = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
  );
  return {
    method,
    originalUrl,
    path,
    headers: normalizedHeaders,
    cookies,
    body,
    get(name) {
      return normalizedHeaders[name.toLowerCase()];
    },
  };
}

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    cookiesSet: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, val, options) {
      this.cookiesSet[name] = { val, options };
      return this;
    },
  };
  return res;
}

describe("P0 Auth Security & CSRF Protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = "test-jwt-secret";
    process.env.FIREBASE_PROJECT_ID = "test-project";
  });

  it("returns 401 when googleAuth receives a fake email with no valid Firebase ID token", async () => {
    const req = createMockReq({
      body: { email: "victim@example.com", name: "Attacker" },
    });
    const res = createMockRes();

    await googleAuth(req, res);

    expect(res.statusCode).toBe(401);
    expect(User.findOne).not.toHaveBeenCalled();
  });

  it("returns 401 when Firebase verifyIdToken rejects or email_verified is false", async () => {
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: "fb-uid-1",
      email: "unverified@example.com",
      email_verified: false,
    });

    const req = createMockReq({
      body: { idToken: "fake-token" },
    });
    const res = createMockRes();

    await googleAuth(req, res);

    expect(res.statusCode).toBe(401);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("authenticates via verified Firebase token and ignores spoofed body email", async () => {
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: "fb-uid-123",
      email: "real@example.com",
      email_verified: true,
      name: "Real User",
    });

    User.findOne.mockResolvedValueOnce({
      _id: "507f1f77bcf86cd799439011",
      email: "real@example.com",
      name: "Real User",
      firebaseUid: "fb-uid-123",
    });

    const req = createMockReq({
      headers: { Authorization: "Bearer valid-firebase-token" },
      body: { email: "spoofed@example.com", name: "Spoofer" },
    });
    const res = createMockRes();

    await googleAuth(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe("real@example.com");
    expect(res.cookiesSet.token?.val).toBeTruthy();
  });

  it("returns 401 (never 500) on expired or malformed JWT in isAuth", async () => {
    const expiredToken = jwt.sign(
      { userId: "507f1f77bcf86cd799439011" },
      process.env.JWT_SECRET,
      { expiresIn: "-1s" }
    );

    const expiredReq = createMockReq({ cookies: { token: expiredToken } });
    const expiredRes = createMockRes();
    const expiredNext = vi.fn();
    await isAuth(expiredReq, expiredRes, expiredNext);

    expect(expiredRes.statusCode).toBe(401);
    expect(expiredNext).not.toHaveBeenCalled();

    const malformedReq = createMockReq({ cookies: { token: "not.a.valid.jwt" } });
    const malformedRes = createMockRes();
    const malformedNext = vi.fn();
    await isAuth(malformedReq, malformedRes, malformedNext);

    expect(malformedRes.statusCode).toBe(401);
    expect(malformedNext).not.toHaveBeenCalled();
  });

  it("returns 401 when JWT user no longer exists in MongoDB", async () => {
    const validToken = jwt.sign(
      { userId: "507f1f77bcf86cd799439011" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    User.findById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue(null),
    });

    const req = createMockReq({ cookies: { token: validToken } });
    const res = createMockRes();
    const next = vi.fn();

    await isAuth(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 403 on non-GET /api/* requests missing X-Requested-With, while allowing GET and webhook", () => {
    const missingReq = createMockReq({ method: "POST", originalUrl: "/api/auth/google" });
    const missingRes = createMockRes();
    const missingNext = vi.fn();
    csrfProtection(missingReq, missingRes, missingNext);
    expect(missingRes.statusCode).toBe(403);
    expect(missingNext).not.toHaveBeenCalled();

    const webhookReq = createMockReq({
      method: "POST",
      originalUrl: "/api/payment/webhook",
      path: "/payment/webhook",
    });
    const webhookRes = createMockRes();
    const webhookNext = vi.fn();
    csrfProtection(webhookReq, webhookRes, webhookNext);
    expect(webhookNext).toHaveBeenCalled();

    const getReq = createMockReq({ method: "GET", originalUrl: "/api/health" });
    const getRes = createMockRes();
    const getNext = vi.fn();
    csrfProtection(getReq, getRes, getNext);
    expect(getNext).toHaveBeenCalled();
  });
});
