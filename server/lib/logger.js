import pino from "pino";
import pinoHttp from "pino-http";

const REDACT_PATHS = [
  "authorization",
  "*.authorization",
  "req.headers.authorization",
  "cookie",
  "*.cookie",
  "req.headers.cookie",
  "cookies",
  "*.cookies",
  "req.cookies",
  "apiKey",
  "*.apiKey",
  "OPENROUTER_API_KEY",
  "*.OPENROUTER_API_KEY",
  "resumeText",
  "*.resumeText",
  "req.body.resumeText",
  "targetJd",
  "*.targetJd",
  "req.body.targetJd",
  "answer",
  "*.answer",
  "req.body.answer",
  "token",
  "*.token",
  "idToken",
  "*.idToken",
  "req.body.idToken",
  "JWT_SECRET",
  "*.JWT_SECRET",
  "password",
  "*.password",
  "razorpay_signature",
  "*.razorpay_signature",
];

export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
  redact: {
    paths: REDACT_PATHS,
    censor: "[REDACTED]",
  },
});

export function createHttpLogger(customLogger = logger) {
  return pinoHttp({
    logger: customLogger,
    autoLogging: process.env.NODE_ENV !== "test",
    redact: {
      paths: REDACT_PATHS,
      censor: "[REDACTED]",
    },
  });
}

export default logger;
