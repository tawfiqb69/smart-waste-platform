import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";

const router = Router();

// Login is checked first, so strangers cannot send files.
// Up to 20 uploads per minute for each user.
router.post("/", requireAuth, rateLimit(20, 60 * 1000), uploadImage, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Please choose an image" });
  }

  try {
    const result = await uploadToCloudinary(req.file.buffer);
    res.status(201).json({ success: true, data: { url: result.secure_url } });
  } catch (error) {
    // 400 from Cloudinary means the file itself is bad.
    if (error.http_code === 400) {
      return res.status(400).json({ success: false, message: "The file is not a valid image" });
    }
    throw error;
  }
});

export default router;