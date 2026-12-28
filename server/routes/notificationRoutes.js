import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/auth.js";
import Notification from "../models/Notification.js";

const router = Router();

// Every route needs login, and only touches the user's own notifications.
router.use(requireAuth);

router.get("/", async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.filter === "unread") filter.isRead = false;

  const [items, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(20),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ]);

  res.json({ success: true, data: items, meta: { unread } });
});

router.patch("/read-all", async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, data: null });
});

router.patch("/:id/read", async (req, res) => {
  const notFound = () =>
    res.status(404).json({ success: false, message: "Notification not found" });

  if (!mongoose.isValidObjectId(req.params.id)) return notFound();

  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { returnDocument: "after" },
  );
  if (!notification) return notFound();

  res.json({ success: true, data: notification });
});

export default router;