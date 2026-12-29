import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import CollectionRequest from "../models/CollectionRequest.js";
import User from "../models/User.js";
import { notify } from "../utils/notify.js";

const router = Router();
const adminOnly = [requireAuth, requireRole("ADMIN")];
const BEFORE_COLLECTION = ["REQUESTED", "APPROVED", "SCHEDULED"];
const activeOperator = { role: "OPERATOR", isActive: { $ne: false } };

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

async function findOperator(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return User.findOne({ _id: id, ...activeOperator });
}

// Changes the request only if it still matches the filter.
function changeRequest(id, filter, update) {
  return CollectionRequest.findOneAndUpdate({ _id: id, ...filter }, update, {
    returnDocument: "after",
  });
}

async function sendConflict(res, id) {
  const exists = await CollectionRequest.exists({ _id: id });
  if (!exists) return sendError(res, 404, "Request not found");
  sendError(res, 409, "This action is not allowed for the current request status");
}

function notifyNewOperator(request) {
  return notify([request.operatorId], {
    type: "REQUEST_ASSIGNED",
    message: `New pickup assignment: ${request.requestNumber}`,
    requestId: request._id,
  });
}

// Active operators for the dropdown.
router.get("/operators", adminOnly, async (req, res) => {
  const operators = await User.find(activeOperator).select("name phone").sort({ name: 1 });
  res.json({ success: true, data: operators });
});

// Check the request id for all the actions below.
router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return sendError(res, 404, "Request not found");
  next();
});

router.patch("/:id/approve", adminOnly, async (req, res) => {
  const operator = await findOperator(req.body?.operatorId);
  if (!operator) return sendError(res, 400, "Select an active operator");

  const request = await changeRequest(
    req.params.id,
    { status: "REQUESTED" },
    {
      $set: { status: "APPROVED", operatorId: operator._id },
      $push: { statusHistory: { status: "APPROVED", by: req.user._id } },
    },
  );
  if (!request) return sendConflict(res, req.params.id);

  await notify([request.customerId], {
    type: "REQUEST_APPROVED",
    message: `Your request ${request.requestNumber} is approved`,
    requestId: request._id,
  });
  await notifyNewOperator(request);

  res.json({ success: true, data: request });
});

router.patch("/:id/assign", adminOnly, async (req, res) => {
  const operator = await findOperator(req.body?.operatorId);
  if (!operator) return sendError(res, 400, "Select an active operator");

  const otherOperator = { operatorId: { $ne: operator._id } };

  // Scheduled: go back to APPROVED, so the new operator sets the schedule.
  let request = await changeRequest(
    req.params.id,
    { status: "SCHEDULED", ...otherOperator },
    {
      $set: { status: "APPROVED", operatorId: operator._id },
      $unset: { scheduledDate: 1, scheduledSlot: 1 },
      $push: { statusHistory: { status: "APPROVED", by: req.user._id } },
    },
  );

  // Approved but not scheduled: only change the operator.
  if (!request) {
    request = await changeRequest(
      req.params.id,
      { status: "APPROVED", ...otherOperator },
      { $set: { operatorId: operator._id } },
    );
  }
  if (!request) return sendConflict(res, req.params.id);

  await notifyNewOperator(request);
  res.json({ success: true, data: request });
});

router.patch("/:id/reject", adminOnly, async (req, res) => {
  const reason = String(req.body?.reason || "").trim();
  if (reason.length < 3 || reason.length > 300) {
    return sendError(res, 400, "Enter a reason of 3 to 300 characters");
  }

  const request = await changeRequest(
    req.params.id,
    { status: { $in: BEFORE_COLLECTION } },
    {
      $set: { status: "REJECTED", rejectionReason: reason },
      $push: { statusHistory: { status: "REJECTED", by: req.user._id } },
    },
  );
  if (!request) return sendConflict(res, req.params.id);

  await notify([request.customerId], {
    type: "REQUEST_REJECTED",
    message: `Your request ${request.requestNumber} was rejected`,
    requestId: request._id,
  });

  res.json({ success: true, data: request });
});

router.patch("/:id/admin-cancel", adminOnly, async (req, res) => {
  const request = await changeRequest(
    req.params.id,
    { status: { $in: BEFORE_COLLECTION } },
    {
      $set: { status: "CANCELLED" },
      $push: { statusHistory: { status: "CANCELLED", by: req.user._id } },
    },
  );
  if (!request) return sendConflict(res, req.params.id);

  res.json({ success: true, data: request });
});

export default router;