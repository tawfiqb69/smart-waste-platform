import { z } from "zod";

// Same rules as the server. The form sends examples as one comma separated text.
export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(50, "Name is too long"),
  description: z
    .string()
    .trim()
    .min(10, "Description needs at least 10 characters")
    .max(500, "Description is too long"),
  image: z.string().min(1, "Please upload an image"),
  pricePerKg: z.coerce
    .number()
    .positive("Price must be more than 0")
    .max(100000, "Price is too high"),
  acceptedExamples: z
    .string()
    .transform((text) => text.split(",").map((item) => item.trim()).filter(Boolean))
    .pipe(
      z
        .array(z.string().max(50, "Each example must be 50 characters or fewer"))
        .max(20, "Maximum 20 examples"),
    ),
  isActive: z.boolean(),
});