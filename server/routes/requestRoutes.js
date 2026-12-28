import { randomBytes } from "node:crypto";
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import Area from "../models/Area.js";
import Category from "../models/Category.js";
import CollectionRequest from "../models/CollectionRequest.js";
import { requestSchema } from "../utils/requestSchema.js";

const router = Router();
const customerOnly = [requireAuth, requireRole("CUSTOMER")];

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

// Example: WC-20261228-A1B2C3
function makeRequestNumber() {
  const date = new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
    .replaceAll("-", "");
  return `WC-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

router.post("/", customerOnly, async (req, res) => {
  // Google users have no phone number at first.
  if (!/^01\d{9}$/.test(req.user.phone || "")) {
    return sendError(res, 400, "Add your phone number before requesting a pickup");
  }

  const result = requestSchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);
  const data = result.data;

  const area = await Area.findOne({ _id: data.areaId, isActive: true });
  if (!area) return sendError(res, 400, "This service area is not available");

  const categories = await Category.find({
    _id: { $in: data.items.map((item) => item.categoryId) },
    isActive: true,
  });
  if (categories.length !== data.items.length) {
    return sendError(res, 400, "A selected category is not available");
  }

  // Take the name and price from the database, never from the browser.
  const items = data.items.map((item) => {
    const category = categories.find((c) => c.id === item.categoryId.toLowerCase());
    return { ...item, categoryName: category.name, pricePerKg: category.pricePerKg };
  });

  const total = items.reduce((sum, item) => sum + item.estimatedWeight * item.pricePerKg, 0);

  const request = await CollectionRequest.create({
    requestNumber: makeRequestNumber(),
    customerId: req.user._id,
    areaId: area._id,
    address: data.address,
    preferredDate: data.preferredDate,
    preferredSlot: data.preferredSlot,
    instructions: data.instructions,
    items,
    estimatedFee: Math.round(total * 100) / 100,
    status: "REQUESTED",
    paymentStatus: "UNPAID",
    statusHistory: [{ status: "REQUESTED", by: req.user._id }],
  });

  res.status(201).json({ success: true, data: request });
});

// Very rare: the random request number already exists.
router.use((err, req, res, next) => {
  if (err.code === 11000) return sendError(res, 409, "Please submit again");
  next(err);
});

export default router;