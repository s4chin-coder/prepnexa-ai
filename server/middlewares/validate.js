import mongoose from "mongoose";
import { z } from "zod";

export const ObjectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid resource identifier",
  });

export function validateObjectIdParam(paramName = "id") {
  return (req, res, next) => {
    const rawValue = req.params?.[paramName];
    const parsed = ObjectIdSchema.safeParse(rawValue);
    if (!parsed.success) {
      return res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: "Resource not found.",
      });
    }
    return next();
  };
}

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    req.body = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Invalid query parameters",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}
