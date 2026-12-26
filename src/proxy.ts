import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1. PROTECTED TASK ACTION ROUTES
  const isProtectedTaskRoute =
    pathname === "/tasks/create" ||
    pathname.startsWith("/tasks/create/") ||
    pathname.endsWith("/edit") ||
    pathname.endsWith("/manage") ||
    pathname.endsWith("/make-offer");

  // 2. CUSTOMER PROTECTED ROUTES
  const isCustomerRoute =
    pathname.startsWith("/dashboard") ||
    isProtectedTaskRoute ||
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/settings") ||
    pathname === "/profile" ||
    pathname.startsWith("/profile/");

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
    pathname.startsWith("/signup") ||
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

  // 8. CHECK NEXTAUTH JWT TOKEN (From Social Auth / NextAuth if used)
  let token = null;
  const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

  try {
    token = await getToken({
      req,
      secret: authSecret,
      secureCookie: process.env.NODE_ENV === "production",
    });
  } catch {
    token = null;
  }

  const tokenRole =
    typeof token?.role === "string" ? token.role.toLowerCase() : "";

  const sessionUserRole = (
    req.cookies.get("session_user_role")?.value ||
    req.cookies.get("task4cash_role")?.value ||
    tokenRole ||
    "customer"
  ).toLowerCase();

  const isAuthenticated = Boolean(sessionUserId || token);

  // 9. If user is already authenticated and visits /login or /register
  if (isAuthenticated && isAuthRoute) {
    const callbackUrl =
      req.nextUrl.searchParams.get("callbackUrl") ||
      req.nextUrl.searchParams.get("redirect");

    // Safe internal redirect check (prevents open-redirect attacks)
    if (
      callbackUrl &&
      callbackUrl.startsWith("/") &&
      !callbackUrl.startsWith("//") &&
      !callbackUrl.includes("://")
    ) {
      return NextResponse.redirect(new URL(callbackUrl, req.url));
    }

    const isArtisan =
      sessionUserRole === "tasker" ||
      sessionUserRole === "artisan" ||
      tokenRole === "artisan" ||
      tokenRole === "tasker";

    const targetDashboard = isArtisan ? "/tasker/dashboard" : "/dashboard";
    return NextResponse.redirect(new URL(targetDashboard, req.url));
  }

  // Allow public access to public marketing routes
  if (!isCustomerRoute && !isTaskerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  // 10. If not authenticated, redirect to login with both callbackUrl and redirect preserved
  if (!isAuthenticated) {
    const loginUrl = new URL("/login", req.url);
    const destination = pathname + search;
    loginUrl.searchParams.set("callbackUrl", destination);
    loginUrl.searchParams.set("redirect", destination);
    return NextResponse.redirect(loginUrl);
  }

  // 11. Role check for admin area
  if (isAdminRoute) {
    const roles = (token?.roles as string[] | undefined) ?? [sessionUserRole];
    if (
      !roles.some((r) =>
        ["admin", "support", "moderator", "finance"].includes(r.toLowerCase()),
      )
    ) {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  return NextResponse.next();
}

export default middleware;
export { middleware as proxy };

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/tasker/:path*",
    "/tasks/create",
    "/tasks/create/:path*",
    "/tasks/:path*/edit",
    "/tasks/:path*/manage",
    "/tasks/:path*/make-offer",
    "/bookings/:path*",
    "/messages/:path*",
    "/settings/:path*",
    "/profile",
    "/profile/:path*",
    "/wallet/:path*",
    "/applications/:path*",
    "/my-applications/:path*",
    "/my-tasks",
    "/admin/:path*",
    "/login",
    "/register",
    "/signup",
    "/forgot-password",
  ],
};