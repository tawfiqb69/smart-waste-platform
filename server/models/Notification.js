import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "NEW_REQUEST",
        "REQUEST_APPROVED",
        "REQUEST_REJECTED",
        "REQUEST_ASSIGNED",
        "PICKUP_SCHEDULED",
        "WASTE_COLLECTED",
        "PAYMENT_COMPLETED",
        "RECYCLING_COMPLETED",
      ],
      required: true,
    },
    message: { type: String, required: true },
    requestId: { type: ObjectId, ref: "CollectionRequest" },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

export default mongoose.model("Notification", notificationSchema);