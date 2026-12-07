import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().trim().optional(),
  MONGODB_URL: z.string().trim().optional(),
  JWT_SECRET: z.string().trim().min(1, "JWT_SECRET is required"),
  CLIENT_URL: z.string().trim().min(1, "CLIENT_URL is required"),
  OPENROUTER_API_KEY: z.string().trim().min(1, "OPENROUTER_API_KEY is required"),
  FIREBASE_PROJECT_ID: z.string().trim().min(1, "FIREBASE_PROJECT_ID is required"),
});

export function validateEnv(env = process.env) {
  const result = EnvSchema.safeParse(env);
  const missingKeys = result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join(".") || "ENV");

  if (!String(env?.MONGO_URI || "").trim() && !String(env?.MONGODB_URL || "").trim()) {
    missingKeys.push("MONGO_URI");
  }

  if (missingKeys.length > 0) {
    const uniqueKeys = Array.from(new Set(missingKeys));
    throw new Error(
      `Missing or invalid required environment variables: ${uniqueKeys.join(", ")}`
    );
  }
  return result.data;
}

export function getAllowedOrigins(clientUrl = process.env.CLIENT_URL) {
  return String(clientUrl || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}
