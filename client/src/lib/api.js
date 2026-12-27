const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Use this function for every call to our Express server.
export async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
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