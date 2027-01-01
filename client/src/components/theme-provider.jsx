"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

// In the browser, mark the theme script as data so React 19 does not warn.
// On the server it stays a normal script, so the theme loads without flashing.
const scriptProps =
  typeof window === "undefined" ? undefined : { type: "application/json" };

export function ThemeProvider(props) {
  return <NextThemesProvider {...props} scriptProps={scriptProps} />;
}