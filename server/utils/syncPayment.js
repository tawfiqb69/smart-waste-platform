import CollectionRequest from "../models/CollectionRequest.js";
import Payment from "../models/Payment.js";
import { notify } from "./notify.js";
import { stripe } from "./stripe.js";

// Asks Stripe about one payment and updates our records to match.
// Returns { state, url }.
export async function syncPayment(payment, request) {
  // If Stripe is unreachable this throws, and nothing is changed.
  const session = await stripe.checkout.sessions.retrieve(payment.stripeSessionId);

  if (session.status === "open") return { state: "open", url: session.url };

  if (session.status === "expired") {
    await Payment.updateOne({ _id: payment._id, status: "PENDING" }, { status: "FAILED" });
    await CollectionRequest.updateOne(
      { _id: request._id, status: "AWAITING_PAYMENT", paymentStatus: "PENDING" },
      { paymentStatus: "FAILED" },
    );
    return { state: "expired" };
  }

  if (session.payment_status !== "paid") return { state: "pending" };

  // The session must match our own records.
  const matches =
    session.metadata?.requestId === request.id &&
    session.metadata?.customerId === String(payment.customerId) &&
    session.currency === "bdt" &&
    session.amount_total === Math.round(payment.amount * 100) &&
    payment.amount === request.finalFee;

  if (!matches) return { state: "mismatch" };

  try {
    // Does nothing if this payment is already PAID.
    await Payment.updateOne(
      { _id: payment._id, status: { $ne: "PAID" } },
      { status: "PAID", transactionId: String(session.payment_intent), paidAt: new Date() },
    );
  } catch (error) {
    // 11000: another PAID payment already exists for this request.
    if (error.code === 11000) return { state: "duplicate" };
    throw error;
  }

  // Only the first call finds AWAITING_PAYMENT, so we notify only once.
  const updated = await CollectionRequest.findOneAndUpdate(
    { _id: request._id, status: "AWAITING_PAYMENT" },
    {
      $set: { status: "PAID", paymentStatus: "PAID" },
      $push: { statusHistory: { status: "PAID", by: payment.customerId } },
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

  return { state: "paid" };
}