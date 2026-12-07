import express from "express";
import { z } from "zod";
import isAuth from "../middlewares/isAuth.js";
import { createOrder, verifyPayment } from "../controllers/payment.controller.js";
import { validateBody } from "../middlewares/validate.js";

const CreateOrderBodySchema = z.object({
  planId: z.string().trim().min(1).max(60),
});

const VerifyPaymentBodySchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(120),
  razorpay_payment_id: z.string().trim().min(1).max(120),
  razorpay_signature: z.string().trim().min(1).max(256),
});

const paymentRouter = express.Router();

paymentRouter.post("/order", isAuth, validateBody(CreateOrderBodySchema), createOrder);
paymentRouter.post("/verify", isAuth, validateBody(VerifyPaymentBodySchema), verifyPayment);

export default paymentRouter;
