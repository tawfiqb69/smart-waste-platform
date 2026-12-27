"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

// Temporary test page. We will replace it with the real home page later.
export default function HomePage() {
  const [status, setStatus] = useState("Checking server...");
  const [message, setMessage] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { data: session, isPending } = authClient.useSession();
  const [apiUser, setApiUser] = useState("Checking token...");
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    apiFetch("/api/users/me")
      .then((result) => setApiUser(`Express verified: ${result.data.email}`))
      .catch((error) => setApiUser(`Express said: ${error.message}`));
  }, [userId]);

  useEffect(() => {
    apiFetch("/api/health")
      .then((result) => setStatus(`Server says: ${result.message}`))
      .catch(() => setStatus("Could not connect to the server"));
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);
    setMessage("");

    try {
      const { error } = await authClient.signOut();
      setMessage(error ? "Logout failed" : "You have logged out.");
    } catch {
      setMessage("Logout failed");
    }

    setIsLoggingOut(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      <p>{status}</p>

      {isPending ? (
        <p>Loading...</p>
      ) : session ? (
        <>
          <p>
            Logged in as {session.user.name} ({session.user.role})
          </p>
          <p>{apiUser}</p>
          <Button onClick={handleLogout} disabled={isLoggingOut}>
            {isLoggingOut ? "Logging out..." : "Log out"}
          </Button>
        </>
      ) : (
        <div className="flex gap-4">
          <Link href="/login" className="underline">Log in</Link>
          <Link href="/register" className="underline">Register</Link>
        </div>
      )}

      {message && <p>{message}</p>}
    </main>
  );
}