import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// These functions run on the Next.js server only.
export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export function getDashboardPath(role) {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "OPERATOR") return "/operator/dashboard";
  return "/dashboard";
}

export async function requireRole(role) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!user.isActive || user.role !== role) redirect("/access-denied");
  return user;
}

export async function redirectIfLoggedIn() {
  const user = await getUser();
  if (user) redirect("/after-login");
}