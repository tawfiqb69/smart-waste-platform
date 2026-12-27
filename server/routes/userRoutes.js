import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// Returns the logged-in user's own details.
router.get("/me", requireAuth, (req, res) => {
  const { id, name, email, phone, role, image } = req.user;
  res.json({ success: true, data: { id, name, email, phone, role, image } });
});

// Temporary route to test roles. We will remove it in T19.
router.get("/admin-test", requireAuth, requireRole("ADMIN"), (req, res) => {
  res.json({ success: true, data: "You are an admin" });
});

export default router;