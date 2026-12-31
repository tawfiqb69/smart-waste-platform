import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import Category from "../models/Category.js";
import { categorySchema } from "../utils/categorySchema.js";

const router = Router();
const adminOnly = [requireAuth, requireRole("ADMIN")];
const PAGE_SIZE = 8;

const SORTS = {
  newest: { createdAt: -1 },
  name: { name: 1 },
  // Name breaks ties, so pages stay in a fixed order.
  price: { pricePerKg: 1, name: 1 },
};

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

// Public: only active categories.
router.get("/", async (req, res) => {
  const categories = await Category.find({ isActive: true })
    .sort({ name: 1 })
    .select("name description image pricePerKg acceptedExamples");

  res.json({ success: true, data: categories });
});

// Admin: all categories with search, filter, sort and pages.
router.get("/admin", adminOnly, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 50);
  const filter = {};

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  }
  if (req.query.status === "active") filter.isActive = true;
  if (req.query.status === "inactive") filter.isActive = false;

  const total = await Category.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const categories = await Category.find(filter)
    .sort(SORTS[req.query.sort] || SORTS.newest)
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);

  res.json({ success: true, data: categories, meta: { page, totalPages, total } });
});

router.post("/", adminOnly, async (req, res) => {
  const result = categorySchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const category = await Category.create(result.data);
  res.status(201).json({ success: true, data: category });
});

router.put("/:id", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Category not found");

  const result = categorySchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const category = await Category.findByIdAndUpdate(req.params.id, result.data, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!category) return sendError(res, 404, "Category not found");

  res.json({ success: true, data: category });
});

router.delete("/:id", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 404, "Category not found");

  const category = await Category.findById(req.params.id);
  if (!category) return sendError(res, 404, "Category not found");

  // Is this category used in any collection request?
  const usedCount = await mongoose.connection
    .collection("collectionrequests")
    .countDocuments({ "items.categoryId": category._id });

  if (usedCount > 0) {
    category.isActive = false;
    await category.save();
    return res.json({
      success: true,
      data: { message: "Category is used in requests, so it was deactivated" },
    });
  }

  await category.deleteOne();
  res.json({ success: true, data: { message: "Category deleted" } });
});

// Duplicate name error from MongoDB.
router.use((err, req, res, next) => {
  if (err.code === 11000) return sendError(res, 409, "A category with this name already exists");
  next(err);
});

export default router;