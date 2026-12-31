import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Payment from "../models/Payment.js";

const router = Router();

// Statistics from the logged-in Customer's own records only.
router.get("/customer", requireAuth, requireRole("CUSTOMER"), async (req, res) => {
  // The ID comes from the verified token, never from the frontend.
  const customerId = req.user._id;

  const [statusGroups, weightResult, payments, recent] = await Promise.all([
    CollectionRequest.aggregate([
      { $match: { customerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate([
      { $match: { customerId } },
      { $unwind: "$items" },
      // Items without an actual weight are ignored by $sum.
      { $group: { _id: null, total: { $sum: "$items.actualWeight" } } },
    ]),
    Payment.find({ customerId, status: "PAID" }).select("amount").lean(),
    CollectionRequest.find({ customerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("requestNumber status createdAt estimatedFee finalFee items.categoryName")
      .lean(),
  ]);

  // Turns the groups into { REQUESTED: 2, PAID: 1 }.
  const statusCounts = {};
  for (const group of statusGroups) statusCounts[group._id] = group.count;

  const totalRequests = statusGroups.reduce((sum, group) => sum + group.count, 0);
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);

  res.json({
    success: true,
    data: {
      totalRequests,
      pending: statusCounts.REQUESTED || 0,
      scheduled: statusCounts.SCHEDULED || 0,
      completed: statusCounts.COMPLETED || 0,
      // Rounding avoids values like 0.30000000000000004.
      totalWeight: Math.round((weightResult[0]?.total || 0) * 100) / 100,
      totalPaid: Math.round(totalPaid * 100) / 100,
      statusCounts,
      recent,
    },
  });
});

export default router;