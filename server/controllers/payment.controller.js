import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";
import razorpay from "../services/razorpay.service.js";
import crypto from "crypto";

const PLAN_CONFIG = {
  starter: {
    id: "starter",
    name: "Starter Pack",
    amount: 50,
    credits: 200,
  },
  pro: {
    id: "pro",
    name: "Pro Pack",
    amount: 100,
    credits: 500,
  },
};

function timingSafeEqualHex(expectedHex, receivedHex) {
  const bufA = Buffer.from(String(expectedHex || ""), "utf8");
  const bufB = Buffer.from(String(receivedHex || ""), "utf8");
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export const createOrder = async (req, res) => {
  try {
    const { planId } = req.body;

    if (!planId || !PLAN_CONFIG[planId]) {
      return res.status(400).json({ message: "Invalid plan selected" });
    }

    const selectedPlan = PLAN_CONFIG[planId];

    const options = {
      amount: selectedPlan.amount * 100,
      currency: "INR",
      receipt: `receipt_${planId}_${Date.now()}`,
      notes: {
        planId: selectedPlan.id,
        credits: String(selectedPlan.credits),
      },
    };

    const order = await razorpay.orders.create(options);

    await Payment.create({
      userId: req.userId,
      planId: selectedPlan.id,
      amount: selectedPlan.amount,
      credits: selectedPlan.credits,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.status(200).json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      credits: selectedPlan.credits,
    });
  } catch (error) {
    return res.status(500).json({
      message: `Failed to create Razorpay order: ${error.message}`,
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment verification data" });
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
      .update(body)
      .digest("hex");

    if (!timingSafeEqualHex(expectedSignature, razorpay_signature)) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      userId: req.userId,
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (payment.status === "paid") {
      const existingUser = await User.findById(req.userId);
      return res.status(200).json({
        success: true,
        message: "Already processed",
        user: existingUser,
      });
    }

    const rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);
    if (
      !rzpPayment ||
      rzpPayment.status !== "captured" ||
      rzpPayment.order_id !== razorpay_order_id ||
      Number(rzpPayment.amount) !== Number(payment.amount) * 100
    ) {
      return res.status(400).json({ message: "Payment not captured or amount mismatch" });
    }

    const claimed = await Payment.findOneAndUpdate(
      {
        razorpayOrderId: razorpay_order_id,
        userId: req.userId,
        status: "created",
      },
      {
        $set: {
          status: "paid",
          razorpayPaymentId: razorpay_payment_id,
        },
      },
      { new: true }
    );

    if (!claimed) {
      const existingUser = await User.findById(req.userId);
      return res.status(200).json({
        success: true,
        message: "Already processed",
        user: existingUser,
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { $inc: { credits: claimed.credits } },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Payment verified and credits added",
      user: updatedUser,
    });
  } catch (error) {
    return res.status(500).json({
      message: `Failed to verify Razorpay payment: ${error.message}`,
    });
  }
};

export const razorpayWebhook = async (req, res) => {
  try {
    const signature =
      req.get?.("X-Razorpay-Signature") || req.headers?.["x-razorpay-signature"];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";

    if (!signature || !webhookSecret) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(
          typeof req.body === "string" ? req.body : JSON.stringify(req.body || {})
        );

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!timingSafeEqualHex(expectedSignature, signature)) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    if (payload?.event === "payment.captured") {
      const entity = payload?.payload?.payment?.entity;
      const orderId = entity?.order_id;
      const paymentId = entity?.id;
      const amountPaise = Number(entity?.amount);

      if (orderId && paymentId) {
        const payment = await Payment.findOne({ razorpayOrderId: orderId });
        if (payment && amountPaise === Number(payment.amount) * 100) {
          const claimed = await Payment.findOneAndUpdate(
            {
              razorpayOrderId: orderId,
              userId: payment.userId,
              status: "created",
            },
            {
              $set: {
                status: "paid",
                razorpayPaymentId: paymentId,
              },
            },
            { new: true }
          );

          if (claimed) {
            await User.findByIdAndUpdate(
              payment.userId,
              { $inc: { credits: claimed.credits } },
              { new: true }
            );
          }
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    return res.status(500).json({
      message: `Webhook error: ${error.message}`,
    });
  }
};
