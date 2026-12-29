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

// Only images uploaded to our own Cloudinary account are accepted.
function isOurImage(url) {
  const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
  return url.startsWith(prefix) && url.length <= 500;
}

// Record the collected weights and calculate the final fee.
router.patch("/assigned/:id/collect", operatorOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const own = { _id: req.params.id, operatorId: req.user._id };
  const current = await CollectionRequest.findOne(own);
  if (!current) return sendError(res, 404, "Request not found");
  if (current.status !== "SCHEDULED") {
    return sendError(res, 409, "Only a scheduled request can be collected");
  }

  const weights = req.body?.items;
  if (!Array.isArray(weights) || weights.length !== current.items.length) {
    return sendError(res, 400, "Enter the weight of every category");
  }

  const changes = {};
  let totalWeight = 0;
  let totalFee = 0;

  // Go through the saved items, so every category needs its own weight.
  for (const [index, item] of current.items.entries()) {
    const entry = weights.find((w) => w?.itemId === item.id);
    const value = entry?.actualWeight;

    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 5000) {
      return sendError(res, 400, `Enter a weight from 0 to 5000 kg for ${item.categoryName}`);
    }

    const weight = Math.round(value * 100) / 100;
    changes[`items.${index}.actualWeight`] = weight;
    totalWeight += weight;
    // The price saved when the customer made the request.
    totalFee += weight * item.pricePerKg;
  }

  if (totalWeight <= 0) return sendError(res, 400, "Total weight must be above 0 kg");

  const notes = String(req.body?.notes || "").trim();
  if (notes.length > 500) return sendError(res, 400, "Notes can be up to 500 characters");

  const proofImage = String(req.body?.proofImage || "");
  if (proofImage && !isOurImage(proofImage)) {
    return sendError(res, 400, "Invalid proof image");
  }

  const finalFee = Math.round(totalFee * 100) / 100;

  // The status check stops a second submission.
  const request = await CollectionRequest.findOneAndUpdate(
    { ...own, status: "SCHEDULED" },
    {
      $set: {
        ...changes,
        finalFee,
        collectionNotes: notes,
        proofImage,
        collectedAt: new Date(),
        status: "AWAITING_PAYMENT",
      },
      $push: {
        statusHistory: {
          $each: [
            { status: "COLLECTED", by: req.user._id },
            { status: "AWAITING_PAYMENT", by: req.user._id },
          ],
        },
      },
    },
    { returnDocument: "after" },
  );

  if (!request) return sendError(res, 409, "This request has already changed. Refresh the page");

  await notify([request.customerId], {
    type: "WASTE_COLLECTED",
    message: `Waste collected for ${request.requestNumber}. Final fee: ৳${finalFee}`,
    requestId: request._id,
  });

  res.json({ success: true, data: request });
});

// Only images uploaded to our own Cloudinary account are accepted.
function isOurImage(url) {
  const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
  return url.startsWith(prefix) && url.length <= 500;
}

// Record the collected weights and calculate the final fee.
router.patch("/assigned/:id/collect", operatorOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const own = { _id: req.params.id, operatorId: req.user._id };
  const current = await CollectionRequest.findOne(own);
  if (!current) return sendError(res, 404, "Request not found");
  if (current.status !== "SCHEDULED") {
    return sendError(res, 409, "Only a scheduled request can be collected");
  }

  const weights = req.body?.items;
  if (!Array.isArray(weights) || weights.length !== current.items.length) {
    return sendError(res, 400, "Enter the weight of every category");
  }

  const changes = {};
  let totalWeight = 0;
  let totalFee = 0;

  // Go through the saved items, so every category needs its own weight.
  for (const [index, item] of current.items.entries()) {
    const entry = weights.find((w) => w?.itemId === item.id);
    const value = entry?.actualWeight;

    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 5000) {
      return sendError(res, 400, `Enter a weight from 0 to 5000 kg for ${item.categoryName}`);
    }

    const weight = Math.round(value * 100) / 100;
    changes[`items.${index}.actualWeight`] = weight;
    totalWeight += weight;
    // The price saved when the customer made the request.
    totalFee += weight * item.pricePerKg;
  }

  if (totalWeight <= 0) return sendError(res, 400, "Total weight must be above 0 kg");

  const notes = String(req.body?.notes || "").trim();
  if (notes.length > 500) return sendError(res, 400, "Notes can be up to 500 characters");

  const proofImage = String(req.body?.proofImage || "");
  if (proofImage && !isOurImage(proofImage)) {
    return sendError(res, 400, "Invalid proof image");
  }

  const finalFee = Math.round(totalFee * 100) / 100;

  // The status check stops a second submission.
  const request = await CollectionRequest.findOneAndUpdate(
    { ...own, status: "SCHEDULED" },
    {
      $set: {
        ...changes,
        finalFee,
        collectionNotes: notes,
        proofImage,
        collectedAt: new Date(),
        status: "AWAITING_PAYMENT",
      },
      $push: {
        statusHistory: {
          $each: [
            { status: "COLLECTED", by: req.user._id },
            { status: "AWAITING_PAYMENT", by: req.user._id },
          ],
        },
      },
    },
    { returnDocument: "after" },
  );

  if (!request) return sendError(res, 409, "This request has already changed. Refresh the page");

  await notify([request.customerId], {
    type: "WASTE_COLLECTED",
    message: `Waste collected for ${request.requestNumber}. Final fee: ৳${finalFee}`,
    requestId: request._id,
  });

  res.json({ success: true, data: request });
});

export default router;