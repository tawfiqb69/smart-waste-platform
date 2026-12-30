import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const paymentSchema = new mongoose.Schema(
  {
    requestId: { type: ObjectId, ref: "CollectionRequest", required: true },
    customerId: { type: ObjectId, ref: "User", required: true },
    stripeSessionId: { type: String, required: true, unique: true },
    transactionId: { type: String, default: "" }, // filled after verification
    amount: { type: Number, required: true, min: 0 }, // in taka
    currency: { type: String, default: "bdt" },
    method: { type: String, default: "card" },
    status: { type: String, enum: ["PENDING", "PAID", "FAILED"], default: "PENDING" },
    paidAt: Date,
  },
  { timestamps: true },
);

// The database allows only one PAID payment per request.
paymentSchema.index(
  { requestId: 1 },
  { unique: true, partialFilterExpression: { status: "PAID" } },
);

export default mongoose.model("Payment", paymentSchema);