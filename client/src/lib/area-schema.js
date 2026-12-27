import { z } from "zod";

export const areaSchema = z.object({
  name: z.string().trim().min(2, "Area name is too short").max(50, "Area name is too long"),
  city: z.string().trim().min(2, "City is too short").max(50, "City is too long"),
  description: z
    .string()
    .trim()
    .min(5, "Description needs at least 5 characters")
    .max(300, "Description is too long"),
  isActive: z.boolean(),
});