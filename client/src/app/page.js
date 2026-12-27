"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

// Temporary test page. We will replace it with the real home page later.
export default function HomePage() {
  const [status, setStatus] = useState("Checking server...");

  useEffect(() => {
    apiFetch("/api/health")
      .then((result) => setStatus(`Server says: ${result.message}`))
      .catch(() => setStatus("Could not connect to the server"));
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <p>{status}</p>
    </main>
  );
}