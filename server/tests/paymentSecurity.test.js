import crypto from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
    mockPaymentFindOne,
    mockPaymentFindOneAndUpdate,
    mockUserFindById,
    mockUserFindByIdAndUpdate,
    mockRazorpayPaymentsFetch,
} = vi.hoisted(() => ({
    mockPaymentFindOne: vi.fn(),
    mockPaymentFindOneAndUpdate: vi.fn(),
    mockUserFindById: vi.fn(),
    mockUserFindByIdAndUpdate: vi.fn(),
    mockRazorpayPaymentsFetch: vi.fn(),
}));

vi.mock("../models/payment.model.js", () => ({
    default: {
        findOne: mockPaymentFindOne,
        findOneAndUpdate: mockPaymentFindOneAndUpdate,
    },
}));

vi.mock("../models/user.model.js", () => ({
    default: {
        findById: mockUserFindById,
        findByIdAndUpdate: mockUserFindByIdAndUpdate,
    },
}));

vi.mock("../services/razorpay.service.js", () => ({
    default: {
        payments: {
            fetch: mockRazorpayPaymentsFetch,
        },
    },
}));

import { razorpayWebhook, verifyPayment } from "../controllers/payment.controller.js";

function createMockRes() {
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
        send(payload) {
            this.body = payload;
            return this;
        },
    };
    return res;
}

function signOrderPayment(orderId, paymentId, secret) {
    return crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");
}

function signWebhookPayload(rawBuffer, secret) {
    return crypto
        .createHmac("sha256", secret)
        .update(rawBuffer)
        .digest("hex");
}

describe("P1 Payment Security & Idempotency", () => {
    const KEY_SECRET = "test_razorpay_key_secret";
    const WEBHOOK_SECRET = "test_razorpay_webhook_secret";

    beforeEach(() => {
        vi.clearAllMocks();
        process.env.RAZORPAY_KEY_SECRET = KEY_SECRET;
        process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;
    });

    it("returns 400 when verifyPayment signature is invalid", async () => {
        const orderId = "order_bad_sig";
        const paymentId = "pay_bad_sig";

        mockPaymentFindOne.mockResolvedValue({
            _id: "p1",
            userId: "user_1",
            razorpayOrderId: orderId,
            amount: 499,
            credits: 500,
            status: "created",
        });

        const req = {
            userId: "user_1",
            body: {
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: "0".repeat(64),
            },
        };
        const res = createMockRes();

        await verifyPayment(req, res);

        expect(res.statusCode).toBe(400);
        expect(mockRazorpayPaymentsFetch).not.toHaveBeenCalled();
        expect(mockPaymentFindOneAndUpdate).not.toHaveBeenCalled();
        expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    it("returns 404 when verifying a foreign order not owned by req.userId", async () => {
        const orderId = "order_foreign";
        const paymentId = "pay_foreign";
        const signature = signOrderPayment(orderId, paymentId, KEY_SECRET);

        mockPaymentFindOne.mockResolvedValue(null);

        const req = {
            userId: "user_attacker",
            body: {
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature,
            },
        };
        const res = createMockRes();

        await verifyPayment(req, res);

        expect(mockPaymentFindOne).toHaveBeenCalledWith({
            razorpayOrderId: orderId,
            userId: "user_attacker",
        });
        expect(res.statusCode).toBe(404);
        expect(mockPaymentFindOneAndUpdate).not.toHaveBeenCalled();
        expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    it("double verifyPayment awards credits only once (idempotent)", async () => {
        const orderId = "order_double";
        const paymentId = "pay_double";
        const signature = signOrderPayment(orderId, paymentId, KEY_SECRET);

        const paymentRecord = {
            _id: "p2",
            userId: "user_1",
            razorpayOrderId: orderId,
            amount: 499,
            credits: 500,
            status: "created",
        };

        mockPaymentFindOne.mockResolvedValue(paymentRecord);
        mockRazorpayPaymentsFetch.mockResolvedValue({
            id: paymentId,
            order_id: orderId,
            status: "captured",
            amount: 49900,
        });

        // First call atomically claims created -> paid; second call sees null (already paid)
        mockPaymentFindOneAndUpdate
            .mockResolvedValueOnce({ ...paymentRecord, status: "paid", razorpayPaymentId: paymentId })
            .mockResolvedValueOnce(null);

        mockUserFindByIdAndUpdate.mockResolvedValue({
            _id: "user_1",
            credits: 600,
        });
        mockUserFindById.mockResolvedValue({
            _id: "user_1",
            credits: 600,
        });

        const req1 = {
            userId: "user_1",
            body: {
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature,
            },
        };
        const res1 = createMockRes();
        await verifyPayment(req1, res1);

        expect(res1.statusCode).toBe(200);
        expect(mockUserFindByIdAndUpdate).toHaveBeenCalledTimes(1);

        const req2 = {
            userId: "user_1",
            body: {
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature,
            },
        };
        const res2 = createMockRes();
        await verifyPayment(req2, res2);

        expect(res2.statusCode).toBe(200);
        expect(mockUserFindByIdAndUpdate).toHaveBeenCalledTimes(1);
    });

    it("webhook rejects invalid X-Razorpay-Signature with 400", async () => {
        const rawBody = Buffer.from(
            JSON.stringify({
                event: "payment.captured",
                payload: {
                    payment: {
                        entity: {
                            id: "pay_wh_bad",
                            order_id: "order_wh_bad",
                            status: "captured",
                            amount: 49900,
                        },
                    },
                },
            })
        );

        const req = {
            headers: { "x-razorpay-signature": "f".repeat(64) },
            body: rawBody,
        };
        const res = createMockRes();

        await razorpayWebhook(req, res);

        expect(res.statusCode).toBe(400);
        expect(mockPaymentFindOneAndUpdate).not.toHaveBeenCalled();
        expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    it("payment.captured webhook credits idempotently across duplicate deliveries", async () => {
        const orderId = "order_wh_ok";
        const paymentId = "pay_wh_ok";
        const rawBody = Buffer.from(
            JSON.stringify({
                event: "payment.captured",
                payload: {
                    payment: {
                        entity: {
                            id: paymentId,
                            order_id: orderId,
                            status: "captured",
                            amount: 49900,
                        },
                    },
                },
            })
        );
        const signature = signWebhookPayload(rawBody, WEBHOOK_SECRET);

        mockPaymentFindOne.mockResolvedValue({
            _id: "p3",
            userId: "user_1",
            razorpayOrderId: orderId,
            amount: 499,
            credits: 500,
            status: "created",
        });

        mockPaymentFindOneAndUpdate
            .mockResolvedValueOnce({
                _id: "p3",
                userId: "user_1",
                razorpayOrderId: orderId,
                amount: 499,
                credits: 500,
                status: "paid",
                razorpayPaymentId: paymentId,
            })
            .mockResolvedValueOnce(null);

        mockUserFindByIdAndUpdate.mockResolvedValue({
            _id: "user_1",
            credits: 600,
        });
        mockUserFindById.mockResolvedValue({
            _id: "user_1",
            credits: 600,
        });

        const req1 = {
            headers: { "x-razorpay-signature": signature },
            body: rawBody,
        };
        const res1 = createMockRes();
        await razorpayWebhook(req1, res1);

        expect(res1.statusCode).toBe(200);
        expect(mockUserFindByIdAndUpdate).toHaveBeenCalledTimes(1);

        const req2 = {
            headers: { "x-razorpay-signature": signature },
            body: rawBody,
        };
        const res2 = createMockRes();
        await razorpayWebhook(req2, res2);

        expect(res2.statusCode).toBe(200);
        expect(mockUserFindByIdAndUpdate).toHaveBeenCalledTimes(1);
    });
});
