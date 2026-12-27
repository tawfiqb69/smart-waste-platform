import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import Area from "../models/Area.js";
import { areaSchema } from "../utils/areaSchema.js";

const router = Router();
const adminOnly = [requireAuth, requireRole("ADMIN")];
const PAGE_SIZE = 8;

const SORTS = {
  newest: { createdAt: -1 },
  name: { name: 1 },
  city: { city: 1, name: 1 },
};

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

// Public: only active areas.
router.get("/", async (req, res) => {
  const areas = await Area.find({ isActive: true })
    .sort({ city: 1, name: 1 })
    .select("name city description");

  res.json({ success: true, data: areas });
});

// Admin: all areas with search, filter, sort and pages.
router.get("/admin", adminOnly, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 50);
  const filter = {};

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    const text = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ name: text }, { city: text }];
  }
  if (req.query.status === "active") filter.isActive = true;
  if (req.query.status === "inactive") filter.isActive = false;

  const total = await Area.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const areas = await Area.find(filter)
    .sort(SORTS[req.query.sort] || SORTS.newest)
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);

  res.json({ success: true, data: areas, meta: { page, totalPages, total } });
});

router.post("/", adminOnly, async (req, res) => {
  const result = areaSchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const area = await Area.create(result.data);
  res.status(201).json({ success: true, data: area });
});

router.put("/:id", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Area not found");

  const result = areaSchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const area = await Area.findByIdAndUpdate(req.params.id, result.data, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!area) return sendError(res, 404, "Area not found");

  res.json({ success: true, data: area });
});

router.delete("/:id", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Area not found");

  const area = await Area.findById(req.params.id);
  if (!area) return sendError(res, 404, "Area not found");

  // Is this area used in any collection request?
  const usedCount = await mongoose.connection
    .collection("collectionrequests")
    .countDocuments({ areaId: area._id });

  if (usedCount > 0) {
    area.isActive = false;
    await area.save();
    return res.json({
      success: true,
      data: { message: "Area is used in requests, so it was deactivated" },
    });
  }

  await area.deleteOne();
  res.json({ success: true, data: { message: "Area deleted" } });
});

// Duplicate error from MongoDB.
router.use((err, req, res, next) => {
  if (err.code === 11000) return sendError(res, 409, "This area already exists in this city");
  next(err);
});

export default router;