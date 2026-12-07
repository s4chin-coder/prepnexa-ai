const ERROR_CODE_MESSAGES = {
  INSUFFICIENT_CREDITS:
    "You do not have enough credits to start an interview. Visit Pricing to top up your credits.",
  SESSION_EXPIRED:
    "This interview session has expired. Please review your report or start a new session.",
  SESSION_ALREADY_ENDED:
    "This interview session has already ended.",
  SESSION_ALREADY_COMPLETED:
    "This interview has already been completed.",
  INVALID_FILE_TYPE:
    "Only text-based PDF resume files are supported (max 5MB).",
  INVALID_PDF_SIGNATURE:
    "The uploaded file is not a valid PDF document.",
  INVALID_FILE_SIZE:
    "Resume PDF must be non-empty and under 5MB.",
  UNREADABLE_OR_SCANNED_PDF:
    "Could not extract text from this PDF. Please upload a text-based PDF rather than a scanned image.",
  RATE_LIMITED:
    "You are sending requests too quickly. Please wait a moment and try again.",
  RATE_LIMIT_EXCEEDED:
    "Too many requests right now. Please wait a moment and try again.",
  DAILY_LIMIT_EXCEEDED:
    "You have reached today's usage limit. Please try again tomorrow.",
};

export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const status = err?.response?.status;
  const data = err?.response?.data;
  const code = data?.code;

  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code];
  }

  if (status === 429) {
    return ERROR_CODE_MESSAGES.RATE_LIMITED;
  }

  return data?.message || data?.error?.message || fallback;
}
