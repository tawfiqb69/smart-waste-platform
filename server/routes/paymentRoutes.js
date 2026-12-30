import express from "express";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { requireAuth, requireRole, isOwner } from "../middleware/auth.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Payment from "../models/Payment.js";
import { stripe } from "../utils/stripe.js";
import { notify } from "../utils/notify.js";

const router = express.Router();

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

router.post("/checkout", requireAuth, requireRole("CUSTOMER"), async (req, res) => {
  const requestId = req.body?.requestId;

  if (!mongoose.isValidObjectId(requestId)) {
    return sendError(res, 400, "Invalid request ID");
  }

  const request = await CollectionRequest.findById(requestId);

  // Same reply for "missing" and "not yours", so IDs can't be guessed.
  if (!request || !isOwner(request.customerId, req.user)) {
    return sendError(res, 404, "Request not found");
  }
  if (request.paymentStatus === "PAID") {
    return sendError(res, 409, "This request is already paid");
  }
  if (request.status !== "AWAITING_PAYMENT") {
    return sendError(res, 409, "This request is not ready for payment");
  }

  // Reuse the last session if it is still usable.
  const lastPayment = await Payment.findOne({ requestId }).sort({ createdAt: -1 });

  if (lastPayment) {
    const oldSession = await stripe.checkout.sessions.retrieve(lastPayment.stripeSessionId);

    if (oldSession.status === "open") {
      return res.json({ success: true, data: { url: oldSession.url } });
    }
    if (oldSession.status === "complete") {
      return sendError(res, 409, "Payment already submitted. Waiting for confirmation");
    }
    // Otherwise it expired, so we create a new one below.
  }

  const attempt = await Payment.countDocuments({ requestId });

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

router.post("/verify", requireAuth, requireRole("CUSTOMER"), async (req, res) => {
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

  // Ask Stripe. The browser's word is never trusted.
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const data = { requestId: request.id, requestNumber: request.requestNumber };

  if (session.status !== "complete" || session.payment_status !== "paid") {
    return res.json({ success: true, data: { ...data, paid: false } });
  }

  // The session must match our own records.
  const matches =
    session.metadata?.requestId === request.id &&
    session.metadata?.customerId === req.user.id &&
    session.currency === "bdt" &&
    session.amount_total === Math.round(payment.amount * 100) &&
    payment.amount === request.finalFee;

  if (!matches) return sendError(res, 400, "Payment details do not match");

  try {
    // Does nothing if this payment is already PAID.
    await Payment.updateOne(
      { _id: payment._id, status: { $ne: "PAID" } },
      { status: "PAID", transactionId: String(session.payment_intent), paidAt: new Date() },
    );
  } catch (error) {
    // 11000: another PAID payment already exists for this request.
    if (error.code === 11000) return sendError(res, 409, "This request is already paid");
    throw error;
  }

  // Only the first call finds AWAITING_PAYMENT, so we notify only once.
  const updated = await CollectionRequest.findOneAndUpdate(
    { _id: request._id, status: "AWAITING_PAYMENT" },
    {
      $set: { status: "PAID", paymentStatus: "PAID" },
      $push: { statusHistory: { status: "PAID", by: req.user._id } },
    },
    { returnDocument: "after" },
  );

  if (updated) {
    await notify([request.customerId], {
      type: "PAYMENT_COMPLETED",
      message: `Payment of ৳${payment.amount} received for ${request.requestNumber}`,
      requestId: request._id,
    });
  }

  res.json({ success: true, data: { ...data, paid: true, amount: payment.amount } });
});

export default router;