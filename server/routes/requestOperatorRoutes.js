import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import CollectionRequest from "../models/CollectionRequest.js";
import User from "../models/User.js";
import { notify } from "../utils/notify.js";

const router = Router();
const operatorOnly = [requireAuth, requireRole("OPERATOR")];
const PAGE_SIZE = 8;
const SLOTS = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];
const STATUSES = CollectionRequest.schema.path("status").enumValues;

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

// List of requests assigned to this operator.
router.get("/assigned", operatorOnly, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 50);
  const filter = { operatorId: req.user._id };

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    const pattern = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
    const customers = await User.find({ name: pattern }).select("_id");
    filter.$or = [
      { requestNumber: pattern },
      { customerId: { $in: customers.map((customer) => customer._id) } },
    ];
  }
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const total = await CollectionRequest.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const requests = await CollectionRequest.find(filter)
    .sort({ preferredDate: req.query.sort === "latest" ? -1 : 1, createdAt: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .select("requestNumber customerId areaId address preferredDate preferredSlot status items.categoryName items.estimatedWeight")
    .populate("customerId", "name")
    .populate("areaId", "name city");

  res.json({ success: true, data: requests, meta: { page, totalPages, total } });
});

// One assigned request.
router.get("/assigned/:id", operatorOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const request = await CollectionRequest.findOne({
    _id: req.params.id,
    operatorId: req.user._id,
  })
    .populate("customerId", "name email phone")
    .populate("areaId", "name city");

  if (!request) return sendError(res, 404, "Request not found");
  res.json({ success: true, data: request });
});

// Confirm the pickup date and time.
router.patch("/assigned/:id/schedule", operatorOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const date = String(req.body?.date || "");
  const slot = String(req.body?.slot || "");
  const parsed = new Date(date);

  // Rejects wrong formats and dates that don't exist, like 31 February.
  const isRealDate =
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().startsWith(date);
  if (!isRealDate) return sendError(res, 400, "Select a valid pickup date");

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  if (date < today) return sendError(res, 400, "Pickup date cannot be in the past");
  if (!SLOTS.includes(slot)) return sendError(res, 400, "Select a time slot");

  const own = { _id: req.params.id, operatorId: req.user._id };

  const request = await CollectionRequest.findOneAndUpdate(
    { ...own, status: "APPROVED" },
    {
      $set: { status: "SCHEDULED", scheduledDate: parsed, scheduledSlot: slot },
      $push: { statusHistory: { status: "SCHEDULED", by: req.user._id } },
    },
    { returnDocument: "after" },
  );

  if (!request) {
    const exists = await CollectionRequest.exists(own);
    if (!exists) return sendError(res, 404, "Request not found");
    return sendError(res, 409, "Only an approved request can be scheduled");
  }

  await notify([request.customerId], {
    type: "PICKUP_SCHEDULED",
    message: `Pickup for ${request.requestNumber} is scheduled on ${date}, ${slot}`,
    requestId: request._id,
  });

  res.json({ success: true, data: request });
});

export default router;