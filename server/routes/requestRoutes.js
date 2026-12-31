import { randomBytes } from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import Area from "../models/Area.js";
import Category from "../models/Category.js";
import CollectionRequest from "../models/CollectionRequest.js";
import { requestSchema } from "../utils/requestSchema.js";
import { notifyAdmins } from "../utils/notify.js";
import { dateRange } from "../utils/dateRange.js";
import requestAdminRoutes from "./requestAdminRoutes.js";
import requestOperatorRoutes from "./requestOperatorRoutes.js";

const router = Router();
// Must stay above "/:id", so "/operators" is not read as an id.
router.use(requestAdminRoutes);
router.use(requestOperatorRoutes);
const customerOnly = [requireAuth, requireRole("CUSTOMER")];
const customerOrAdmin = [requireAuth, requireRole("CUSTOMER", "ADMIN")];
const PAGE_SIZE = 8;
const CANCELLABLE = ["REQUESTED", "APPROVED", "SCHEDULED"];
const STATUSES = CollectionRequest.schema.path("status").enumValues;
const PAYMENT_STATUSES = CollectionRequest.schema.path("paymentStatus").enumValues;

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

// Admin: all requests. Customer: only their own.
router.get("/", customerOrAdmin, async (req, res) => {
  const isAdmin = req.user.role === "ADMIN";
  const search = String(req.query.search || "").trim().slice(0, 50);
  const filter = isAdmin ? {} : { customerId: req.user._id };

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    const pattern = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };

    if (isAdmin) {
      // Admin can search by request number or customer name.
      const customers = await mongoose.model("User").find({ name: pattern }).select("_id");
      filter.$or = [
        { requestNumber: pattern },
        { customerId: { $in: customers.map((customer) => customer._id) } },
      ];
    } else {
      filter.requestNumber = pattern;
    }
  }
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (PAYMENT_STATUSES.includes(req.query.paymentStatus)) {
    filter.paymentStatus = req.query.paymentStatus;
  }
  // Area and pickup date filters are for Admin.
  if (isAdmin) {
    if (mongoose.isValidObjectId(req.query.areaId)) filter.areaId = req.query.areaId;

    const { range, error } = dateRange(req.query.from, req.query.to);
    if (error) return sendError(res, 400, error);
    if (range) filter.preferredDate = range;
  }

  const total = await CollectionRequest.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const query = CollectionRequest.find(filter)
    .sort({ createdAt: req.query.sort === "oldest" ? 1 : -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .select("requestNumber customerId status paymentStatus estimatedFee finalFee createdAt items.categoryName");

  if (isAdmin) query.populate("customerId", "name");

  const requests = await query;
  res.json({ success: true, data: requests, meta: { page, totalPages, total } });
});

// Admin: every area (also inactive ones) for the filter dropdown.
router.get("/areas", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const areas = await Area.find().sort({ city: 1, name: 1 }).select("name city");
  res.json({ success: true, data: areas });
});

// Admin: any request. Customer: only their own.
router.get("/:id", customerOrAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Request not found");

  const filter = { _id: req.params.id };
  if (req.user.role !== "ADMIN") filter.customerId = req.user._id;

  const request = await CollectionRequest.findOne(filter)
    .populate("customerId", "name email phone")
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