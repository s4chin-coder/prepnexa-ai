import rateLimit from "express-rate-limit";

function buildRateLimitResponse(message) {
  return {
    success: false,
    code: "RATE_LIMIT_EXCEEDED",
    message,
  };
}

export function createRateLimiter({ windowMs, max, message, skipInTest = true }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: skipInTest ? () => process.env.NODE_ENV === "test" : undefined,
    keyGenerator: (req) => (req.userId ? `user:${String(req.userId)}` : req.ip),
    validate: { keyGeneratorIpFallback: false },
    handler: (req, res) => {
      res.status(429).json(buildRateLimitResponse(message));
    },
  });
}

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many authentication attempts. Please try again later.",
});

export const aiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: "Too many AI requests. Please slow down and try again shortly.",
});

export const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: "Too many requests. Please try again later.",
});

const dailyCounters = new Map();

function getUtcDayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyCapLimit(kind) {
  if (kind === "resume_upload") {
    return Math.max(1, Number(process.env.DAILY_RESUME_UPLOAD_LIMIT) || 10);
  }
  return Math.max(1, Number(process.env.DAILY_AI_TURN_LIMIT) || 100);
}

export function checkAndIncrementDailyCap({ userId, kind = "ai_turn" }) {
  const day = getUtcDayKey();
  // Prune stale days lazily to keep map bounded
  for (const key of dailyCounters.keys()) {
    if (!key.startsWith(`${day}:`)) {
      dailyCounters.delete(key);
    }
  }

  const counterKey = `${day}:${String(userId)}:${kind}`;
  const current = dailyCounters.get(counterKey) || 0;
  const limit = getDailyCapLimit(kind);

  if (current >= limit) {
    return { allowed: false, current, limit };
  }

  dailyCounters.set(counterKey, current + 1);
  return { allowed: true, current: current + 1, limit };
}

export function resetDailyCaps() {
  dailyCounters.clear();
}

export function dailyAiCap(kind = "ai_turn") {
  return (req, res, next) => {
    if (!req.userId) {
      return next();
    }
    const { allowed, limit } = checkAndIncrementDailyCap({
      userId: req.userId,
      kind,
    });
    if (!allowed) {
      const label = kind === "resume_upload" ? "resume uploads" : "AI interview turns";
      return res.status(429).json({
        success: false,
        code: "DAILY_LIMIT_EXCEEDED",
        message: `Daily limit of ${limit} ${label} reached. Please try again tomorrow.`,
      });
    }
    return next();
  };
}
