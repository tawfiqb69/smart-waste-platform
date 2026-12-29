import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import CollectionRequest from "../models/CollectionRequest.js";
import User from "../models/User.js";

const router = Router();
const operatorOnly = [requireAuth, requireRole("OPERATOR")];
const PAGE_SIZE = 8;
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

export default router;