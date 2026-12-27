import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const DASHBOARDS = {
  ADMIN: "/admin/dashboard",
  OPERATOR: "/operator/dashboard",
  CUSTOMER: "/dashboard",
};

// Runs on the server before the pages listed in "matcher" open.
export async function proxy(request) {
    const { pathname } = request.nextUrl;
//   console.log("PROXY:", pathname);

  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user;

  const goTo = (path) => NextResponse.redirect(new URL(path, request.url));

  // Logged-in users do not need the login or register page.
  if (pathname === "/login" || pathname === "/register") {
    return user ? goTo(DASHBOARDS[user.role]) : NextResponse.next();
  }

  if (!user) return goTo("/login");
  if (!user.isActive) return goTo("/access-denied");

  // Send each user to the dashboard for their role.
  if (pathname === "/after-login") return goTo(DASHBOARDS[user.role]);

  let requiredRole = "CUSTOMER";
  if (pathname.startsWith("/admin")) requiredRole = "ADMIN";
  if (pathname.startsWith("/operator")) requiredRole = "OPERATOR";

  if (user.role !== requiredRole) return goTo("/access-denied");

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/after-login",
    "/dashboard/:path*",
    "/operator/:path*",
    "/admin/:path*",
  ],
};