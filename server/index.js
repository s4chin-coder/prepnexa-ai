import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import mongoose from "mongoose";
import connectDb from "./config/connectDb.js";
import { getAllowedOrigins, validateEnv } from "./config/env.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import { createHttpLogger, logger } from "./lib/logger.js";
import { captureServerException, initServerSentry } from "./lib/sentry.js";
import { toPublicError } from "./lib/errors.js";
import csrfProtection from "./middlewares/csrf.js";
import { apiRateLimiter } from "./middlewares/rateLimit.js";
import { cleanupOrphanedUploads } from "./services/resume.service.js";
import { razorpayWebhook } from "./controllers/payment.controller.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";
import paymentRouter from "./routes/payment.route.js";

dotenv.config();
if (process.env.NODE_ENV !== "test") {
  validateEnv();
  initServerSentry();
}

mongoose.set("sanitizeFilter", true);

const app = express();

app.set("trust proxy", 1);
app.use(helmet());

const allowedOrigins = getAllowedOrigins();

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};

app.use(cors(corsOptions));
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(createHttpLogger());
app.use("/api", apiRateLimiter);
app.use("/api", csrfProtection);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Prepnexa AI backend is running",
  });
});

app.get("/health", (req, res) => {
  const readyState = mongoose.connection.readyState;
  const isConnected = readyState === 1;
  return res.status(isConnected ? 200 : 503).json({
    ok: isConnected,
    status: isConnected ? "healthy" : "unhealthy",
    db: isConnected ? "connected" : "disconnected",
    uptime: Math.round(process.uptime()),
  });
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/payment", paymentRouter);

app.use((err, req, res, _next) => {
  if (err?.name === "ZodError" && Array.isArray(err.issues)) {
    logger.warn({ err, path: req.originalUrl, method: req.method }, "Request validation error");
    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: err.issues[0]?.message || "Invalid request payload",
      details: err.issues,
    });
  }

  if (err?.name === "ValidationError") {
    logger.warn({ err, path: req.originalUrl, method: req.method }, "Mongoose validation error");
    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: err.message || "Invalid data provided",
    });
  }

  const { status, body } = toPublicError(err);
  if (status >= 500) {
    logger.error(
      { err, stack: err?.stack, path: req.originalUrl, method: req.method },
      "Unhandled server error"
    );
    captureServerException(err, { path: req.originalUrl, method: req.method });
  }
  return res.status(status).json({
    success: false,
    ...body,
  });
});

const PORT = Number(process.env.PORT) || 5000;

if (process.env.NODE_ENV !== "test") {
  const server = app.listen(PORT, async () => {
    logger.info({ port: PORT }, "Server running");
    await cleanupOrphanedUploads();
    await connectDb();
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, "Graceful shutdown initiated");
    const forceExitTimer = setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10000);
    forceExitTimer.unref();

    server.close(async () => {
      try {
        await mongoose.connection.close();
        logger.info("MongoDB connection closed");
        process.exit(0);
      } catch (err) {
        logger.error({ err }, "Error closing MongoDB connection");
        process.exit(1);
      }
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

export default app;
