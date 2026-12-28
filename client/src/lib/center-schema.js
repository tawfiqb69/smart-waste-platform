import { z } from "zod";

export const centerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(50, "Name is too long"),
  address: z.string().trim().min(5, "Address is too short").max(200, "Address is too long"),
  isActive: z.boolean(),
});