"use client";

import "./globals.css";

// Used only when the root layout itself crashes, so it needs html and body.
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p>Please try again.</p>
        <button type="button" className="cursor-pointer underline" onClick={() => reset()}>
          Try again
        </button>
      </body>
    </html>
  );
}