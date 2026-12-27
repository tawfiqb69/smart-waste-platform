import { authClient } from "@/lib/auth-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Use this function for every call to our Express server.
export async function apiFetch(path, options = {}) {
  // Gives a token when logged in, and nothing when logged out.
  const { data } = await authClient.token();

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
           // For file uploads the browser sets the Content-Type itself.
      ...(!(options.body instanceof FormData) && { "Content-Type": "application/json" }),
      ...(data?.token && { Authorization: `Bearer ${data.token}` }),
      ...options.headers,
    },
  });

  // If the reply is not JSON, result becomes null.
  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "Request failed");
  }

  return result;
}