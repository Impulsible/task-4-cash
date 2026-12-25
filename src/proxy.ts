// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. PUBLIC TASK ROUTES (Allow browsing and viewing tasks)
  const isProtectedTaskRoute =
    pathname === "/tasks/create" ||
    pathname.startsWith("/tasks/create/") ||
    pathname.endsWith("/edit") ||
    pathname.endsWith("/manage");

  // 2. CUSTOMER PROTECTED ROUTES
  const isCustomerRoute =
    pathname.startsWith("/dashboard") ||
    isProtectedTaskRoute ||
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/settings");

  // 3. TASKER / ARTISAN PROTECTED ROUTES
  const isTaskerRoute =
    pathname.startsWith("/tasker") ||
    pathname.startsWith("/wallet") ||
    pathname.startsWith("/applications") ||
    pathname.startsWith("/my-applications");

  // 4. ADMIN PROTECTED ROUTES
  const isAdminRoute = pathname.startsWith("/admin");

  // 5. AUTH PAGES (Login, Register, etc.)
  const isAuthRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password");

  // 6. Redirect legacy /my-tasks to /dashboard
  if (pathname === "/my-tasks") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // 7. CHECK SESSION COOKIES (From loginAction / login API route)
  const sessionUserId =
    req.cookies.get("session_user_id")?.value ||
    req.cookies.get("user_id")?.value ||
    req.cookies.get("session_token")?.value ||
    req.cookies.get("session")?.value;

  const sessionUserRole =
    req.cookies.get("session_user_role")?.value ||
    req.cookies.get("task4cash_role")?.value ||
    "customer";

  // 8. CHECK NEXTAUTH JWT TOKEN (From Social Auth / NextAuth if used)
  let token = null;
  try {
    token = await getToken({
      req,
      secret: process.env.AUTH_SECRET,
      secureCookie: process.env.NODE_ENV === "production",
    });
  } catch {
    token = null;
  }

  const isAuthenticated = Boolean(sessionUserId || token);

  // 9. If user is already authenticated and visits /login or /register, redirect to appropriate dashboard
  if (isAuthenticated && isAuthRoute) {
    const targetDashboard =
      sessionUserRole === "tasker" ? "/tasker/dashboard" : "/dashboard";
    return NextResponse.redirect(new URL(targetDashboard, req.url));
  }

  // Allow public access to all other marketing and non-protected routes
  if (!isCustomerRoute && !isTaskerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  // 10. If not authenticated, redirect to login
  if (!isAuthenticated) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 11. Role check for admin area
  if (isAdminRoute) {
    const roles = (token?.roles as string[] | undefined) ?? [sessionUserRole];
    if (
      !roles.some((r) =>
        ["admin", "support", "moderator", "finance"].includes(r)
      )
    ) {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  return NextResponse.next();
}

// Export default and middleware alias to satisfy Turbopack in Next.js 16
export default proxy;
export { proxy as middleware };

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/tasker/:path*",
    "/tasks/create",
    "/tasks/:path*/edit",
    "/tasks/:path*/manage",
    "/bookings/:path*",
    "/messages/:path*",
    "/settings/:path*",
    "/wallet/:path*",
    "/applications/:path*",
    "/my-applications/:path*",
    "/my-tasks",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
  ],
};