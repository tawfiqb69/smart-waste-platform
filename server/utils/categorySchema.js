import { z } from "zod";
import { isOurImage } from "./isOurImage.js";

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(50, "Name is too long"),
  description: z
    .string()
    .trim()
    .min(10, "Description needs at least 10 characters")
    .max(500, "Description is too long"),
  image: z.string().refine(isOurImage, "Please upload an image"),
  pricePerKg: z.coerce
    .number()
    .positive("Price must be more than 0")
    .max(100000, "Price is too high"),
  acceptedExamples: z.array(z.string().trim().min(1).max(50)).max(20, "Maximum 20 examples"),
  isActive: z.boolean(),
});