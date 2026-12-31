import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import User from "../models/User.js";

const router = Router();
const PAGE_SIZE = 8;
const FIELDS = "name email phone image isActive createdAt";
// _id breaks ties between operators with the same name.
const SORTS = { newest: { createdAt: -1 }, name: { name: 1, _id: 1 } };

const updateSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(50, "Name is too long"),
  phone: z.string().regex(/^01\d{9}$/, "Phone must be 01 followed by 9 digits"),
  isActive: z.boolean(),
});

// Every route in this file is for Admin only.
router.use(requireAuth, requireRole("ADMIN"));

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

function findOperator(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return User.findOne({ _id: id, role: "OPERATOR" }).select(FIELDS);
}

router.get("/", async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 50);
  const filter = { role: "OPERATOR" };

  if (search) {
    // Escape special characters, so the search is treated as plain text.
    const text = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ name: text }, { email: text }, { phone: text }];
  }
  if (req.query.status === "active") filter.isActive = true;
  if (req.query.status === "inactive") filter.isActive = false;

  const total = await User.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(req.query.page, 10) || 1), totalPages);

  const operators = await User.find(filter)
    .select(FIELDS)
    .sort(SORTS[req.query.sort] || SORTS.newest)
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);

  res.json({ success: true, data: operators, meta: { page, totalPages, total } });
});

// Details, statistics and the latest assigned requests.
router.get("/:id", async (req, res) => {
  const operator = await findOperator(req.params.id);
  if (!operator) return sendError(res, 404, "Operator not found");

  const [report] = await mongoose.connection
    .collection("collectionrequests")
    .aggregate([
      { $match: { operatorId: operator._id } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                completed: { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } },
                weight: { $sum: { $sum: "$items.actualWeight" } },
              },
            },
          ],
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 10 },
            { $project: { requestNumber: 1, status: 1 } },
          ],
        },
      },
    ])
    .toArray();

  const { total = 0, completed = 0, weight = 0 } = report.totals[0] || {};

  res.json({
    success: true,
    data: { operator, stats: { total, completed, weight }, requests: report.recent },
  });
});

router.put("/:id", async (req, res) => {
  const result = updateSchema.safeParse(req.body);
  if (!result.success) return sendError(res, 400, result.error.issues[0].message);

  const operator = await findOperator(req.params.id);
  if (!operator) return sendError(res, 404, "Operator not found");

  operator.set(result.data);
  await operator.save();
  res.json({ success: true, data: operator });
});

router.delete("/:id", async (req, res) => {
  const operator = await findOperator(req.params.id);
  if (!operator) return sendError(res, 404, "Operator not found");

  const db = mongoose.connection;
  const usedCount = await db
    .collection("collectionrequests")
    .countDocuments({ operatorId: operator._id });

  if (usedCount > 0) {
    operator.isActive = false;
    await operator.save();
    return res.json({
      success: true,
      data: { message: "Operator has collection records, so the account was deactivated" },
    });
  }

  // Remove the login data that Better Auth saved, then the user.
  await db.collection("session").deleteMany({ userId: operator._id });
  await db.collection("account").deleteMany({ userId: operator._id });
  await operator.deleteOne();

  res.json({ success: true, data: { message: "Operator deleted" } });
});

export default router;