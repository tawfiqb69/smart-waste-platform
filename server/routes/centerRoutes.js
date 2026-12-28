import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import RecyclingCenter from "../models/RecyclingCenter.js";
import { centerSchema } from "../utils/centerSchema.js";

const router = Router();
const adminOnly = [requireAuth, requireRole("ADMIN")];
const PAGE_SIZE = 8;
const SORTS = { newest: { createdAt: -1 }, name: { name: 1 } };

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

// Active centres, for Operators and Admin.
router.get("/", requireAuth, requireRole("OPERATOR", "ADMIN"), async (req, res) => {
  const centers = await RecyclingCenter.find({ isActive: true })
    .sort({ name: 1 })
    .select("name address");

  res.json({ success: true, data: centers });
});

router.get("/admin", adminOnly, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 50);
  const filter = {};

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    const text = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ name: text }, { address: text }];
  }
  if (req.query.status === "active") filter.isActive = true;
  if (req.query.status === "inactive") filter.isActive = false;

  const total = await RecyclingCenter.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const centers = await RecyclingCenter.find(filter)
    .sort(SORTS[req.query.sort] || SORTS.newest)
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);

  res.json({ success: true, data: centers, meta: { page, totalPages, total } });
});

router.post("/", adminOnly, async (req, res) => {
  const result = centerSchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const center = await RecyclingCenter.create(result.data);
  res.status(201).json({ success: true, data: center });
});

router.put("/:id", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Centre not found");

  const result = centerSchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const center = await RecyclingCenter.findByIdAndUpdate(req.params.id, result.data, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!center) return sendError(res, 404, "Centre not found");

  res.json({ success: true, data: center });
});

router.delete("/:id", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Centre not found");

  const center = await RecyclingCenter.findById(req.params.id);
  if (!center) return sendError(res, 404, "Centre not found");

  const usedCount = await mongoose.connection
    .collection("collectionrequests")
    .countDocuments({ "items.recyclingCenterId": center._id });

  if (usedCount > 0) {
    center.isActive = false;
    await center.save();
    return res.json({
      success: true,
      data: { message: "Centre is used in records, so it was deactivated" },
    });
  }

  await center.deleteOne();
  res.json({ success: true, data: { message: "Centre deleted" } });
});

// Duplicate name error from MongoDB.
router.use((err, req, res, next) => {
  if (err.code === 11000) return sendError(res, 409, "A centre with this name already exists");
  next(err);
});

export default router;