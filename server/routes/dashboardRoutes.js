import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import CollectionRequest from "../models/CollectionRequest.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";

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

// Platform-wide statistics for the Admin.
router.get("/admin", requireAuth, requireRole("ADMIN"), async (req, res) => {
  // Turns a date into "2026-12" in Bangladesh time.
  const monthOf = (date) => ({ $dateToString: { format: "%Y-%m", date, timezone: "+06:00" } });
  const round = (value) => Math.round((value || 0) * 100) / 100;

  const onlyCollected = { $match: { collectedAt: { $ne: null } } };
  const onlyProcessed = { $match: { "items.processingStatus": "PROCESSED" } };
  const requestWeight = { $sum: { $sum: "$items.actualWeight" } };
  const recycledSums = {
    recyclable: { $sum: "$items.recyclableWeight" },
    nonRecyclable: { $sum: "$items.nonRecyclableWeight" },
  };

  const [userGroups, [facets], revenueGroups] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),

    // $facet runs several pipelines over the same collection.
    CollectionRequest.aggregate([
      {
        $facet: {
          statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          monthlyRequests: [{ $group: { _id: monthOf("$createdAt"), count: { $sum: 1 } } }],
          monthlyCollections: [
            onlyCollected,
            { $group: { _id: monthOf("$collectedAt"), count: { $sum: 1 }, weight: requestWeight } },
          ],
          categories: [
            onlyCollected,
            { $unwind: "$items" },
            { $group: { _id: "$items.categoryName", weight: { $sum: "$items.actualWeight" } } },
            { $sort: { weight: -1 } },
          ],
          recycling: [
            { $unwind: "$items" },
            onlyProcessed,
            { $group: { _id: null, ...recycledSums } },
          ],
          areas: [
            onlyCollected,
            { $group: { _id: "$areaId", count: { $sum: 1 }, weight: requestWeight } },
            { $lookup: { from: "areas", localField: "_id", foreignField: "_id", as: "area" } },
            { $sort: { weight: -1 } },
          ],
          centers: [
            { $unwind: "$items" },
            onlyProcessed,
            { $match: { "items.recyclingCenterId": { $ne: null } } },
            {
              $group: {
                _id: "$items.recyclingCenterId",
                processedItems: { $sum: 1 },
                weight: { $sum: "$items.actualWeight" },
                ...recycledSums,
              },
            },
            { $lookup: { from: "recyclingcenters", localField: "_id", foreignField: "_id", as: "center" } },
            { $sort: { weight: -1 } },
          ],
        },
      },
    ]),

    // Revenue counts verified payments only.
    Payment.aggregate([
      { $match: { status: "PAID" } },
      { $group: { _id: monthOf("$paidAt"), total: { $sum: "$amount" } } },
    ]),
  ]);

  const toCounts = (groups) => Object.fromEntries(groups.map((group) => [group._id, group.count]));
  const roleCounts = toCounts(userGroups);
  const statusCounts = toCounts(facets.statuses);

  // Last 6 months, including empty months.
  const now = new Date(Date.now() + 6 * 60 * 60 * 1000);
  const monthly = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const month = date.toISOString().slice(0, 7);
    const collection = facets.monthlyCollections.find((item) => item._id === month);

    monthly.push({
      month,
      requests: facets.monthlyRequests.find((item) => item._id === month)?.count || 0,
      collections: collection?.count || 0,
      weight: round(collection?.weight),
      revenue: round(revenueGroups.find((item) => item._id === month)?.total),
    });
  }

  const recycled = facets.recycling[0];

  res.json({
    success: true,
    data: {
      totals: {
        customers: roleCounts.CUSTOMER || 0,
        operators: roleCounts.OPERATOR || 0,
        requests: facets.statuses.reduce((sum, group) => sum + group.count, 0),
        pending: statusCounts.REQUESTED || 0,
        scheduled: statusCounts.SCHEDULED || 0,
        completed: statusCounts.COMPLETED || 0,
        collectedWeight: round(facets.categories.reduce((sum, group) => sum + group.weight, 0)),
        recycledWeight: round(recycled?.recyclable),
        revenue: round(revenueGroups.reduce((sum, group) => sum + group.total, 0)),
      },
      monthly,
      categories: facets.categories.map((group) => ({ name: group._id, weight: round(group.weight) })),
      recycling: {
        recyclable: round(recycled?.recyclable),
        nonRecyclable: round(recycled?.nonRecyclable),
      },
      statuses: facets.statuses.map((group) => ({ status: group._id, count: group.count })),
      areas: facets.areas.map((group) => ({
        name: group.area[0]?.name || "Unknown",
        city: group.area[0]?.city || "",
        collections: group.count,
        weight: round(group.weight),
      })),
      centers: facets.centers.map((group) => ({
        name: group.center[0]?.name || "Unknown",
        processedItems: group.processedItems,
        weight: round(group.weight),
        recyclable: round(group.recyclable),
        nonRecyclable: round(group.nonRecyclable),
      })),
    },
  });
});

export default router;