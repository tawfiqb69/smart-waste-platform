import multer from "multer";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Keep the file in memory, because Vercel has no permanent disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      const error = new Error("Only JPG, PNG and WEBP images are allowed");
      error.status = 400;
      return callback(error);
    }
    callback(null, true);
  },
}).single("image");

// Turn upload errors into clear messages.
export function uploadImage(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next();

    let message = "Invalid upload";
    if (error.code === "LIMIT_FILE_SIZE") message = "Image must be 2 MB or smaller";
    else if (error.status === 400) message = error.message;

    res.status(400).json({ success: false, message });
  });
}