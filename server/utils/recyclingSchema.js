import { z } from "zod";

const weight = z
  .number({ message: "Enter both weights" })
  .min(0, "Weight cannot be negative")
  .max(5000, "Weight cannot be more than 5000 kg");

export const recyclingSchema = z.object({
  recyclableWeight: weight,
  nonRecyclableWeight: weight,
  // Empty means no recycling center.
  recyclingCenterId: z
    .string()
    .regex(/^([a-f\d]{24})?$/i, "Invalid recycling center")
    .default(""),
  processingNotes: z.string().trim().max(500, "Notes can be up to 500 characters").default(""),
});