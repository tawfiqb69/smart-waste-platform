// Simple in-memory limit per user. It resets when the server restarts.
export function rateLimit(limit, windowMs) {
  const users = new Map();

  return (req, res, next) => {
    const key = String(req.user._id);
    const now = Date.now();
    const recent = (users.get(key) || []).filter((time) => now - time < windowMs);

    if (recent.length >= limit) {
      return res
        .status(429)
        .json({ success: false, message: "Too many messages. Please wait a minute" });
    }

    users.set(key, [...recent, now]);
    next();
  };
}