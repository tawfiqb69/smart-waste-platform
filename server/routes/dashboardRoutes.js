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

// Statistics for requests assigned to the logged-in Operator only.
router.get("/operator", requireAuth, requireRole("OPERATOR"), async (req, res) => {
  const operatorId = req.user._id;
  // collectedAt exists only after the waste has been collected.
  const collected = { operatorId, collectedAt: { $ne: null } };

  const [statusGroups, monthGroups, categoryGroups] = await Promise.all([
    CollectionRequest.aggregate([
      { $match: { operatorId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate([
      { $match: collected },
      {
        $group: {
          // +06:00 is Bangladesh time.
          _id: { $dateToString: { format: "%Y-%m", date: "$collectedAt", timezone: "+06:00" } },
          count: { $sum: 1 },
          // Adds the item weights of each request, then all requests of the month.
          weight: { $sum: { $sum: "$items.actualWeight" } },
        },
      },
    ]),
    CollectionRequest.aggregate([
      { $match: collected },
      { $unwind: "$items" },
      { $group: { _id: "$items.categoryName", weight: { $sum: "$items.actualWeight" } } },
      { $sort: { weight: -1 } },
    ]),
  ]);

  const statusCounts = {};
  for (const group of statusGroups) statusCounts[group._id] = group.count;

  const round = (value) => Math.round(value * 100) / 100;

  // Last 6 months, including months with no collections.
  const now = new Date(Date.now() + 6 * 60 * 60 * 1000);
  const monthly = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const month = date.toISOString().slice(0, 7);
    const group = monthGroups.find((item) => item._id === month);
    monthly.push({ month, count: group?.count || 0, weight: round(group?.weight || 0) });
  }

  res.json({
    success: true,
    data: {
      totalAssigned: statusGroups.reduce((sum, group) => sum + group.count, 0),
      newAssigned: statusCounts.APPROVED || 0,
      scheduled: statusCounts.SCHEDULED || 0,
      collected: monthGroups.reduce((sum, group) => sum + group.count, 0),
      completed: statusCounts.COMPLETED || 0,
      totalWeight: round(categoryGroups.reduce((sum, group) => sum + group.weight, 0)),
      monthly,
      categories: categoryGroups.map((group) => ({ name: group._id, weight: round(group.weight) })),
    },
  });
});

export default router;