import { z } from "zod";

// Same rules as the server. The server is still the real check.
export const TIME_SLOTS = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];

export function todayInDhaka() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}

const itemSchema = z.object({
  categoryId: z.string(),
  estimatedWeight: z
    .number()
    .min(0.1, "Weight must be at least 0.1 kg")
    .max(1000, "Weight cannot be more than 1000 kg"),
  description: z.string().trim().max(300, "Description is too long"),
  image: z.string(),
});

export const requestSchema = z.object({
  items: z
    .array(itemSchema)
    .min(1, "Select at least one category")
    .max(20, "Select 20 categories or fewer"),
  areaId: z.string().min(1, "Select a service area"),
  address: z
    .string()
    .trim()
    .min(10, "Address needs at least 10 characters")
    .max(300, "Address is too long"),
  preferredDate: z
    .string()
    .min(1, "Select a date")
    .refine((v) => v >= todayInDhaka(), "Pickup date cannot be in the past"),
  preferredSlot: z.enum(TIME_SLOTS, { message: "Select a time slot" }),
  instructions: z.string().trim().max(500, "Instructions are too long"),
});