import { randomBytes } from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import Area from "../models/Area.js";
import Category from "../models/Category.js";
import CollectionRequest from "../models/CollectionRequest.js";
import { requestSchema } from "../utils/requestSchema.js";
import { notifyAdmins } from "../utils/notify.js";

const router = Router();
const customerOnly = [requireAuth, requireRole("CUSTOMER")];
const PAGE_SIZE = 8;
const CANCELLABLE = ["REQUESTED", "APPROVED", "SCHEDULED"];
const STATUSES = CollectionRequest.schema.path("status").enumValues;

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

// Customer: own requests with search, status filter, date sort and pages.
router.get("/", customerOnly, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 30);
  const filter = { customerId: req.user._id };

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    filter.requestNumber = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const total = await CollectionRequest.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const requests = await CollectionRequest.find(filter)
    .sort({ createdAt: req.query.sort === "oldest" ? 1 : -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .select("requestNumber status paymentStatus estimatedFee finalFee createdAt items.categoryName");

  res.json({ success: true, data: requests, meta: { page, totalPages, total } });
});

// Customer: one of their own requests.
router.get("/:id", customerOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const request = await CollectionRequest.findOne({
    _id: req.params.id,
    customerId: req.user._id,
  })
    .populate("areaId", "name city")
    .populate("operatorId", "name phone")
    .populate("items.recyclingCenterId", "name");

  if (!request) return sendError(res, 404, "Request not found");
  res.json({ success: true, data: request });
});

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

  await notifyAdmins({
    type: "NEW_REQUEST",
    message: `New pickup request ${request.requestNumber}`,
    requestId: request._id,
  });

  res.status(201).json({ success: true, data: request });
});

// Customer: cancel before collection starts.
router.patch("/:id/cancel", customerOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const own = { _id: req.params.id, customerId: req.user._id };

  // The status check and the change happen in one step.
  const request = await CollectionRequest.findOneAndUpdate(
    { ...own, status: { $in: CANCELLABLE } },
    {
      $set: { status: "CANCELLED" },
      $push: { statusHistory: { status: "CANCELLED", by: req.user._id } },
    },
    { returnDocument: "after" },
  );

  if (!request) {
    const exists = await CollectionRequest.exists(own);
    if (!exists) return sendError(res, 404, "Request not found");
    return sendError(res, 409, "This request can no longer be cancelled");
  }

  res.json({ success: true, data: request });
});

// Very rare: the random request number already exists.
router.use((err, req, res, next) => {
  if (err.code === 11000) return sendError(res, 409, "Please submit again");
  next(err);
});

export default router;