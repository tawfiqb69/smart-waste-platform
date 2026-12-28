import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

// One waste category inside a request.
const itemSchema = new mongoose.Schema({
  categoryId: { type: ObjectId, ref: "Category", required: true },
  // Copies of the name and price, so later changes don't affect old requests.
  categoryName: { type: String, required: true },
  pricePerKg: { type: Number, required: true, min: 0.01 },
  estimatedWeight: { type: Number, required: true, min: 0.1, max: 1000 },
  description: { type: String, default: "" },
  image: { type: String, default: "" },

  // Filled later by the Operator.
  actualWeight: { type: Number, min: 0 },
  recyclableWeight: { type: Number, min: 0 },
  nonRecyclableWeight: { type: Number, min: 0 },
  recyclingCenterId: { type: ObjectId, ref: "RecyclingCenter" },
  processingNotes: { type: String, default: "" },
  processingStatus: { type: String, enum: ["PENDING", "PROCESSED"], default: "PENDING" },
});

const historySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    by: { type: ObjectId, ref: "User" },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const requestSchema = new mongoose.Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    customerId: { type: ObjectId, ref: "User", required: true },
    operatorId: { type: ObjectId, ref: "User" },
    areaId: { type: ObjectId, ref: "Area", required: true },
    address: { type: String, required: true, trim: true },
    preferredDate: { type: Date, required: true },
    preferredSlot: { type: String, required: true },
    instructions: { type: String, default: "" },
    scheduledDate: Date,
    scheduledSlot: String,
    status: {
      type: String,
      enum: [
        "REQUESTED",
        "APPROVED",
        "REJECTED",
        "SCHEDULED",
        "COLLECTED",
        "AWAITING_PAYMENT",
        "PAID",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "REQUESTED",
    },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PENDING", "PAID", "FAILED"],
      default: "UNPAID",
    },
    estimatedFee: { type: Number, required: true, min: 0 },
    finalFee: { type: Number, min: 0 },
    rejectionReason: { type: String, default: "" },
    collectionNotes: { type: String, default: "" },
    proofImage: { type: String, default: "" },
    collectedAt: Date,
    completedAt: Date,
    items: [itemSchema],
    statusHistory: [historySchema],
  },
  { timestamps: true },
);

// Make common searches faster.
requestSchema.index({ customerId: 1, createdAt: -1 });
requestSchema.index({ operatorId: 1, status: 1 });
requestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("CollectionRequest", requestSchema);