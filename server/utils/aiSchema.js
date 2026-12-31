import { z } from "zod";

const message = z
  .object({
    role: z.enum(["user", "assistant"]),
    text: z.string().trim().min(1, "Message is empty").max(8000, "Message is too long"),
  })
  // Users get a shorter limit than the AI's own replies.
  .refine((m) => m.role !== "user" || m.text.length <= 500, "A message can be up to 500 characters");

export const aiSchema = z.object({
  messages: z
    .array(message)
    .min(1, "Type a message")
    .max(50, "Chat is too long")
    .refine((list) => list.at(-1)?.role === "user", "The last message must be yours"),
});