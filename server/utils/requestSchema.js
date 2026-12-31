import { z } from "zod";
import { isOurImage } from "./isOurImage.js";

export const TIME_SLOTS = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];

// Today's date in Bangladesh, like "2026-12-28".
function todayInDhaka() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}

// Rejects wrong formats and dates that don't exist, like 2027-02-30.
function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const itemSchema = z.object({
  categoryId: id,
  estimatedWeight: z
    .number()
    .min(0.1, "Weight must be at least 0.1 kg")
    .max(1000, "Weight cannot be more than 1000 kg"),
  description: z.string().trim().max(300, "Description is too long").default(""),
  // Empty, or an image uploaded to our Cloudinary.
  image: z
    .string()
    .max(500)
    .refine((v) => v === "" || isOurImage(v), "Invalid image")
    .default(""),
});

export const requestSchema = z.object({
  items: z
    .array(itemSchema)
    .min(1, "Select at least one category")
    .max(20, "Too many categories")
    .refine(
      (items) => new Set(items.map((i) => i.categoryId)).size === items.length,
      "A category is selected twice",
    ),
  areaId: id,
  address: z
    .string()
    .trim()
    .min(10, "Address needs at least 10 characters")
    .max(300, "Address is too long"),
  preferredDate: z
    .string()
    .refine(isRealDate, "Invalid date")
    .refine((v) => v >= todayInDhaka(), "Pickup date cannot be in the past"),
  preferredSlot: z.enum(TIME_SLOTS, { message: "Select a time slot" }),
  instructions: z.string().trim().max(500, "Instructions are too long").default(""),
});