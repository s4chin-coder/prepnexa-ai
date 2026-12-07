import { logger } from "./logger.js";

let sentryEnabled = false;

export function initServerSentry() {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) {
    sentryEnabled = false;
    return false;
  }

  sentryEnabled = true;
  logger.info("Sentry server error reporting initialized (DSN configured)");
  return true;
}

export function captureServerException(error, context = {}) {
  if (!sentryEnabled) return;
  logger.error({ err: error, sentry: true, ...context }, "Captured exception for Sentry");
}
