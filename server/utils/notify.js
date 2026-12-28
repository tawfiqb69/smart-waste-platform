import Notification from "../models/Notification.js";
import User from "../models/User.js";

// A failed notification must not fail the main action, so errors are only logged.
export async function notify(userIds, data) {
  try {
    await Notification.insertMany(userIds.map((userId) => ({ ...data, userId })));
  } catch (error) {
    console.error("Notification failed:", error);
  }
}

export async function notifyAdmins(data) {
  try {
    const admins = await User.find({ role: "ADMIN", isActive: { $ne: false } }).select("_id");
    await notify(admins.map((admin) => admin._id), data);
  } catch (error) {
    console.error("Notification failed:", error);
  }
}