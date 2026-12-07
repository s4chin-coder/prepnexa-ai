import express from "express";
import { z } from "zod";
import { googleAuth, logOut } from "../controllers/auth.controller.js";
import { authRateLimiter } from "../middlewares/rateLimit.js";
import { validateBody } from "../middlewares/validate.js";

const GoogleAuthBodySchema = z
  .object({
    idToken: z.string().trim().min(1).max(8192).optional(),
  })
  .passthrough();

const authRouter = express.Router();

authRouter.post("/google", authRateLimiter, validateBody(GoogleAuthBodySchema), googleAuth);
authRouter.get("/logout", authRateLimiter, logOut);

export default authRouter;
