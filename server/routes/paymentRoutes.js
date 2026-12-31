import express from "express";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { requireAuth, requireRole, isOwner } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Payment from "../models/Payment.js";
import { stripe } from "../utils/stripe.js";
import { syncPayment } from "../utils/syncPayment.js";

const router = express.Router();
// All payment routes share a limit of 60 calls per minute for each user.
const customerOnly = [requireAuth, requireRole("CUSTOMER"), rateLimit(60, 60 * 1000)];

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

// Returns the request only if it belongs to this customer.
async function findOwnRequest(requestId, user) {
  if (!mongoose.isValidObjectId(requestId)) return null;
  const request = await CollectionRequest.findById(requestId);
  return request && isOwner(request.customerId, user) ? request : null;
}

function findLastPayment(requestId) {
  return Payment.findOne({ requestId }).sort({ createdAt: -1 });
}

router.post("/checkout", customerOnly, async (req, res) => {
  const request = await findOwnRequest(req.body?.requestId, req.user);

  if (!request) return sendError(res, 404, "Request not found");
  if (request.paymentStatus === "PAID") {
    return sendError(res, 409, "This request is already paid");
  }
  if (request.status !== "AWAITING_PAYMENT") {
    return sendError(res, 409, "This request is not ready for payment");
  }

  // Check the last session before making a new one.
  const lastPayment = await findLastPayment(request._id);

  if (lastPayment) {
    const { state, url } = await syncPayment(lastPayment, request);

    if (state === "open") return res.json({ success: true, data: { url } });
    if (state === "paid" || state === "duplicate") {
      return sendError(res, 409, "This request is already paid");
    }
    if (state === "pending") {
      return sendError(res, 409, "Payment already submitted. Waiting for confirmation");
    }
    if (state === "mismatch") return sendError(res, 400, "Payment details do not match");
    // "expired": continue and create a new session.
  }

  const attempt = await Payment.countDocuments({ requestId: request._id });

  let session;
  try {
    session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        allowed_payment_method_types: ["card"],
        customer_email: req.user.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "bdt",
              // Stripe wants the smallest unit (poisha).
              unit_amount: Math.round(request.finalFee * 100),
              product_data: { name: `Waste collection ${request.requestNumber}` },
            },
          },
        ],
        metadata: { requestId: request.id, customerId: req.user.id },
        success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.CLIENT_URL}/payment/cancel?request_id=${request.id}`,
      },
      // Two fast clicks get the same session instead of two sessions.
      { idempotencyKey: `checkout-v2-${request.id}-${attempt}` },
    );
  } catch (error) {
    if (error.code === "amount_too_small") {
      return sendError(res, 400, "The final fee is too low for online payment");
    }
    throw error;
  }

  // Save it once, even if two calls arrive together.
  await Payment.updateOne(
    { stripeSessionId: session.id },
    {
      $setOnInsert: {
        requestId: request._id,
        customerId: request.customerId,
        amount: request.finalFee,
      },
    },
    { upsert: true },
  );

  // Only the payment status changes. The request stays AWAITING_PAYMENT.
  await CollectionRequest.updateOne(
    { _id: request._id, status: "AWAITING_PAYMENT", paymentStatus: { $ne: "PAID" } },
    { paymentStatus: "PENDING" },
  );

  res.json({ success: true, data: { url: session.url } });
});

router.post("/verify", customerOnly, async (req, res) => {
  const sessionId = req.body?.sessionId;

  if (typeof sessionId !== "string" || !sessionId.startsWith("cs_") || sessionId.length > 200) {
    return sendError(res, 400, "Invalid payment session");
  }

  const payment = await Payment.findOne({ stripeSessionId: sessionId });

  if (!payment || !isOwner(payment.customerId, req.user)) {
    return sendError(res, 404, "Payment not found");
  }

  const request = await CollectionRequest.findById(payment.requestId);
  if (!request) return sendError(res, 404, "Request not found");

  const { state } = await syncPayment(payment, request);

  if (state === "mismatch") return sendError(res, 400, "Payment details do not match");
  if (state === "duplicate") return sendError(res, 409, "This request is already paid");

  res.json({
    success: true,
    data: {
      requestId: request.id,
      requestNumber: request.requestNumber,
      amount: payment.amount,
      paid: state === "paid",
    },
  });
});

// Re-checks an unfinished payment when the customer opens the request.
router.post("/sync", customerOnly, async (req, res) => {
  const request = await findOwnRequest(req.body?.requestId, req.user);
  if (!request) return sendError(res, 404, "Request not found");

  let changed = false;

  if (request.status === "AWAITING_PAYMENT" && request.paymentStatus === "PENDING") {
    const payment = await findLastPayment(request._id);

    if (payment) {
      const { state } = await syncPayment(payment, request);
      changed = state === "paid" || state === "expired";
    }
  }

  res.json({ success: true, data: { changed } });
});

// The customer's own payment history.
router.get("/", customerOnly, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 100);
  const filter = { customerId: req.user._id };

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    const pattern = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
    const requests = await CollectionRequest.find({
      customerId: req.user._id,
      requestNumber: pattern,
    }).select("_id");
    filter.$or = [
      { transactionId: pattern },
      { requestId: { $in: requests.map((request) => request._id) } },
    ];
  }
  if (["PENDING", "PAID", "FAILED"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const total = await Payment.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / 8));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const payments = await Payment.find(filter)
    .sort({ createdAt: req.query.sort === "oldest" ? 1 : -1 })
    .skip((page - 1) * 8)
    .limit(8)
    .select("requestId transactionId amount method status paidAt createdAt")
    .populate("requestId", "requestNumber");

  res.json({ success: true, data: payments, meta: { page, totalPages, total } });
});

// One payment.
router.get("/:id", customerOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Payment not found");

  const own = { _id: req.params.id, customerId: req.user._id };
  const current = await Payment.findOne(own);
  if (!current) return sendError(res, 404, "Payment not found");

  if (current.status === "PENDING") {
    try {
      const request = await CollectionRequest.findById(current.requestId);
      if (request) await syncPayment(current, request);
    } catch (error) {
      // Temporary problem: show the saved data.
      console.error(error.message);
    }
  }

  const payment = await Payment.findOne(own)
    .select("requestId transactionId amount currency method status paidAt createdAt")
    .populate("requestId", "requestNumber");

  res.json({ success: true, data: payment });
});

export default router;