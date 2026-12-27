import mongoose from "mongoose";

// Better Auth creates and owns this collection. We use the same one.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    image: String,
    role: {
      type: String,
      enum: ["ADMIN", "OPERATOR", "CUSTOMER"],
      default: "CUSTOMER",
    },
    isActive: { type: Boolean, default: true },
  },
  {
    collection: "user",
    timestamps: true,
    // Leave creating the collection and indexes to Better Auth.
    autoCreate: false,
    autoIndex: false,
  }
);

export default mongoose.model("User", userSchema);