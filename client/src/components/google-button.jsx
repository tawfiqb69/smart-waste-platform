"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

// Turns the error code in the URL into a readable message.
function getErrorMessage(code) {
  if (!code) return "";
  if (code === "account_not_linked") {
    return "This email already has a password account. Please log in with your password.";
  }
  return "Google login failed. Please try again.";
}

function GoogleButtonContent() {
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const errorText = message || getErrorMessage(searchParams.get("error"));

  async function handleClick() {
    setIsLoading(true);
    setMessage("");

    try {
      // On success the browser leaves this page and goes to Google.
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/after-login",
        errorCallbackURL: "/login",
      });
      if (error) {
        setMessage(error.message || "Google login failed");
        setIsLoading(false);
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleClick} disabled={isLoading}>
        {isLoading ? "Opening Google..." : "Continue with Google"}
      </Button>
      {errorText && <p role="alert" className="text-sm text-destructive">{errorText}</p>}
    </div>
  );
}

// Next.js needs Suspense around any component that uses useSearchParams.
export default function GoogleButton() {
  return (
    <Suspense fallback={null}>
      <GoogleButtonContent />
    </Suspense>
  );
}