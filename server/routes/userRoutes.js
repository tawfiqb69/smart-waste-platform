import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Returns the logged-in user's own details.
router.get("/me", requireAuth, (req, res) => {
  const { id, name, email, phone, role, image } = req.user;
  res.json({ success: true, data: { id, name, email, phone, role, image } });
});

export default router;