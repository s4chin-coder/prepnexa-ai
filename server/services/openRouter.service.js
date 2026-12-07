import axios from "axios";
import { upstreamError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
const FALLBACK_MODEL = "openai/gpt-4o-mini";
const DEFAULT_TIMEOUT_MS = Math.max(
  25000,
  Number(process.env.AI_TIMEOUT_MS || process.env.OPENROUTER_TIMEOUT_MS) || 25000
);
const DEFAULT_MAX_RETRIES = Number(process.env.AI_RETRY_LIMIT) || 2;

const TRANSIENT_NETWORK_CODES = new Set([
  "ECONNABORTED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ERR_NETWORK",
]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(error) {
  const status = error?.response?.status;
  if (status === 429 || (status >= 500 && status < 600)) {
    return true;
  }
  if (!error?.response && TRANSIENT_NETWORK_CODES.has(error?.code)) {
    return true;
  }
  return false;
}

export function safeJsonParse(text) {
  let cleaned = String(text || "").trim();
  // Strip leading/trailing markdown code fences (```json ... ``` or ``` ... ```)
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const objectMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }
    throw new Error("Invalid JSON returned by AI");
  }
}

function formatProviderErrorMessage(error) {
  const status = error?.response?.status;
  const providerMsg =
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    "";

  if (status === 401 || status === 403) {
    return `OpenRouter API key missing or invalid (${status})`;
  }
  if (status === 404) {
    return "OpenRouter model unavailable (404)";
  }
  if (status === 429) {
    return "AI rate limit exceeded (429); please retry shortly";
  }
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "AI generation timed out";
  }
  if (status) {
    return providerMsg
      ? `AI service error (${status}): ${String(providerMsg).slice(0, 140)}`
      : `AI service request failed (${status})`;
  }
  return "AI service request failed";
}

async function postChatCompletion(
  messages,
  { model, timeoutMs, maxRetries, temperature = 0.3, useJsonFormat = false }
) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw upstreamError("Messages array is empty", "AI_INVALID_REQUEST");
  }

  if (!process.env.OPENROUTER_API_KEY) {
    throw upstreamError("OpenRouter API key missing or invalid (401)", "AI_CONFIG_MISSING");
  }

  let activeModel = model;
  let includeJsonFormat = useJsonFormat;
  let usedModelFallback = false;
  let retryCount = 0;
  const startedAt = Date.now();

  while (true) {
    try {
      const payload = {
        model: activeModel,
        messages,
        temperature,
        ...(includeJsonFormat ? { response_format: { type: "json_object" } } : {}),
      };

      const response = await axios.post(OPENROUTER_URL, payload, {
        timeout: timeoutMs,
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
      });

      const content = response?.data?.choices?.[0]?.message?.content;
      if (!content || !String(content).trim()) {
        throw upstreamError("AI returned an empty response", "AI_EMPTY_RESPONSE");
      }

      const usage = response?.data?.usage || {};
      const providerRequestId =
        response?.data?.id ||
        response?.headers?.["x-request-id"] ||
        "";

      return {
        content: String(content).trim(),
        modelUsed: activeModel,
        retryCount,
        durationMs: Date.now() - startedAt,
        inputTokens: Number(usage.prompt_tokens || 0),
        outputTokens: Number(usage.completion_tokens || 0),
        providerRequestId: String(providerRequestId),
      };
    } catch (error) {
      const status = error?.response?.status;
      const providerMsg =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message;

      // Automatic fallback on 400/404 (unsupported/retired model slug or rejected response_format)
      if ((status === 400 || status === 404) && !usedModelFallback) {
        usedModelFallback = true;
        includeJsonFormat = false;
        if (activeModel !== FALLBACK_MODEL) {
          logger.warn(
            { primaryModel: activeModel, fallbackModel: FALLBACK_MODEL, status, providerMsg },
            "Primary OpenRouter model returned 400/404; falling back to openai/gpt-4o-mini"
          );
          activeModel = FALLBACK_MODEL;
        }
        continue;
      }

      if (retryCount < maxRetries && isTransientError(error)) {
        retryCount += 1;
        const backoffMs =
          Math.min(2000, 350 * 2 ** (retryCount - 1)) +
          Math.floor(Math.random() * 150);
        await sleep(backoffMs);
        continue;
      }

      logger.warn(
        {
          model: activeModel,
          status,
          code: error?.code,
          providerMsg,
          retryCount,
          durationMs: Date.now() - startedAt,
        },
        "OpenRouter request failed"
      );

      if (error?.isOperational) {
        throw error;
      }

      throw upstreamError(formatProviderErrorMessage(error), "AI_UPSTREAM_ERROR");
    }
  }
}

/**
 * Backward-compatible raw completion helper (used by resume.service.js).
 */
export const askAi = async (messages, options = {}) => {
  const result = await postChatCompletion(messages, {
    model: options.model || DEFAULT_MODEL,
    timeoutMs: options.timeoutMs || DEFAULT_TIMEOUT_MS,
    maxRetries: options.maxRetries ?? DEFAULT_MAX_RETRIES,
    temperature: options.temperature ?? 0.3,
  });
  return result.content;
};

/**
 * Structured AI gateway with timeout, transient-only retries, 1 schema-repair attempt,
 * strict Zod validation, and redacted latency/token/requestId metrics.
 */
export async function callStructuredAi({
  operation,
  promptVersion,
  messages,
  schema,
  normalize,
  model = DEFAULT_MODEL,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRetries = DEFAULT_MAX_RETRIES,
  temperature = 0.2,
}) {
  const startedAt = Date.now();
  let totalRetries = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let lastRequestId = "";

  const firstCall = await postChatCompletion(messages, {
    model,
    timeoutMs,
    maxRetries,
    temperature,
  });

  totalRetries += firstCall.retryCount;
  totalInputTokens += firstCall.inputTokens;
  totalOutputTokens += firstCall.outputTokens;
  lastRequestId = firstCall.providerRequestId;

  let firstError = "";
  try {
    const parsed = safeJsonParse(firstCall.content);
    const candidate = normalize ? normalize(parsed) : parsed;
    const validated = schema.safeParse(candidate);
    if (validated.success) {
      const metric = {
        operation,
        model: firstCall.modelUsed || model,
        durationMs: Date.now() - startedAt,
        retryCount: totalRetries,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        providerRequestId: lastRequestId,
        outcome: "success",
      };
      logger.info({ ...metric, promptVersion }, "Structured AI call succeeded");
      return { data: validated.data, metric };
    }
    firstError = validated.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
  } catch (err) {
    firstError = err.message;
  }

  logger.warn(
    { operation, promptVersion, model: firstCall.modelUsed || model, validationPath: firstError },
    "Structured AI response failed validation; attempting single repair"
  );

  const repairMessages = [
    ...messages,
    { role: "assistant", content: firstCall.content.slice(0, 3000) },
    {
      role: "user",
      content: `Your previous JSON failed validation (${firstError}). Return ONLY corrected valid JSON matching the exact required schema.`,
    },
  ];

  const repairCall = await postChatCompletion(repairMessages, {
    model: firstCall.modelUsed || model,
    timeoutMs,
    maxRetries,
    temperature: 0.1,
  });

  totalRetries += repairCall.retryCount;
  totalInputTokens += repairCall.inputTokens;
  totalOutputTokens += repairCall.outputTokens;
  lastRequestId = repairCall.providerRequestId || lastRequestId;

  let repairError = "";
  try {
    const parsed = safeJsonParse(repairCall.content);
    const candidate = normalize ? normalize(parsed) : parsed;
    const validated = schema.safeParse(candidate);
    if (validated.success) {
      const metric = {
        operation,
        model: repairCall.modelUsed || model,
        durationMs: Date.now() - startedAt,
        retryCount: totalRetries,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        providerRequestId: lastRequestId,
        outcome: "repaired",
      };
      logger.info({ ...metric, promptVersion }, "Structured AI call succeeded after repair");
      return { data: validated.data, metric };
    }
    repairError = validated.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
  } catch (err) {
    repairError = err.message;
  }

  logger.error(
    {
      operation,
      promptVersion,
      model: repairCall.modelUsed || model,
      durationMs: Date.now() - startedAt,
      retryCount: totalRetries,
      providerRequestId: lastRequestId,
      validationPath: repairError,
      outcome: "schema_failed",
    },
    "Structured AI call failed after repair"
  );

  throw upstreamError("AI response failed schema validation", "AI_SCHEMA_ERROR");
}
