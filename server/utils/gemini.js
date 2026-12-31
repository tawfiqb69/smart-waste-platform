import { env } from "../config/env.js";

// Sends the chat to Gemini and returns the reply text.
export async function askGemini(instruction, messages) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // The key goes in a header, so it never appears in a URL.
      "x-goog-api-key": env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instruction }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      })),
      generationConfig: { maxOutputTokens: 1000 },
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    const error = new Error(`Gemini request failed with status ${response.status}`);
    error.geminiStatus = response.status;
    throw error;
  }

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts || [];
  const reply = parts
    .filter((part) => !part.thought)
    .map((part) => part.text || "")
    .join("")
    .trim();

  if (!reply) throw new Error("Gemini returned an empty reply");
  return reply;
}