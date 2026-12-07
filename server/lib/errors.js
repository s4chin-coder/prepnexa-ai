import { logger } from "./logger.js";

/**
 * Typed domain error with public error code and HTTP status.
 */
export class DomainError extends Error {
  constructor(message, { code = "INTERNAL_ERROR", status = 500, details = undefined } = {}) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.isOperational = true;
  }
}

export function isDomainError(err) {
  return err instanceof DomainError || Boolean(err?.isOperational && err?.code && err?.status);
}

export function badRequest(message, code = "BAD_REQUEST", details) {
  return new DomainError(message, { code, status: 400, details });
}

export function unauthorized(message = "Authentication required", code = "UNAUTHORIZED", details) {
  return new DomainError(message, { code, status: 401, details });
}

export function forbidden(message = "Access denied", code = "FORBIDDEN", details) {
  return new DomainError(message, { code, status: 403, details });
}

export function notFound(message = "Resource not found", code = "NOT_FOUND", details) {
  return new DomainError(message, { code, status: 404, details });
}

export function conflict(message, code = "CONFLICT", details) {
  return new DomainError(message, { code, status: 409, details });
}

export function unprocessable(message, code = "VALIDATION_ERROR", details) {
  return new DomainError(message, { code, status: 422, details });
}

export function rateLimited(message = "Too many requests", code = "RATE_LIMITED", details) {
  return new DomainError(message, { code, status: 429, details });
}

export function upstreamError(message = "AI service unavailable", code = "AI_UPSTREAM_ERROR", details) {
  return new DomainError(message, { code, status: 502, details });
}

export function serviceUnavailable(message = "Service temporarily unavailable", code = "SERVICE_UNAVAILABLE", details) {
  return new DomainError(message, { code, status: 503, details });
}

export function toPublicError(err) {
  if (isDomainError(err)) {
    return {
      status: err.status,
      body: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    };
  }

  if (err?.name === "ZodError" && Array.isArray(err.issues)) {
    return {
      status: 400,
      body: {
        code: "VALIDATION_ERROR",
        message: err.issues[0]?.message || "Invalid request payload",
        details: err.issues,
      },
    };
  }

  if (err?.name === "ValidationError") {
    return {
      status: 400,
      body: {
        code: "VALIDATION_ERROR",
        message: err.message || "Invalid data provided",
      },
    };
  }

  if (err?.name === "CastError" && err?.path === "_id") {
    return {
      status: 404,
      body: {
        code: "NOT_FOUND",
        message: "Requested resource was not found.",
      },
    };
  }

  logger.error(
    { err, name: err?.name, message: err?.message, stack: err?.stack },
    "Unhandled server error"
  );

  return {
    status: 500,
    body: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  };
}
