import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. PUBLIC TASK ROUTES (Allow anyone to browse tasks and search)
  // Only protect creating or editing tasks
  const isProtectedTaskRoute =
    pathname === '/tasks/create' ||
    pathname.startsWith('/tasks/create/') ||
    pathname.endsWith('/edit') ||
    pathname.endsWith('/manage');

  // 2. CUSTOMER PROTECTED ROUTES
  const isCustomerRoute =
    pathname.startsWith('/dashboard') ||
    isProtectedTaskRoute ||
    pathname.startsWith('/bookings') ||
    pathname.startsWith('/messages') ||
    pathname.startsWith('/settings');

  // 3. TASKER PROTECTED ROUTES
  const isTaskerRoute =
    pathname.startsWith('/wallet') ||
    pathname.startsWith('/applications');

  // 4. ADMIN PROTECTED ROUTES
  const isAdminRoute = pathname.startsWith('/admin');

  // Allow public access to /, /tasks, /tasks/[id], /categories, /login, /register, etc.
  if (!isCustomerRoute && !isTaskerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  // 5. CHECK SESSION COOKIES (From loginAction / registerAction)
  const sessionUserId = req.cookies.get('session_user_id')?.value;
  const sessionUserRole = req.cookies.get('session_user_role')?.value || 'customer';

  // 6. CHECK NEXTAUTH JWT TOKEN (From Social Auth / NextAuth)
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: process.env.NODE_ENV === 'production',
  });

  const isAuthenticated = Boolean(sessionUserId || token);

  // If neither cookie nor token exists, redirect to login
  if (!isAuthenticated) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 7. ROLE CHECK FOR ADMIN
  if (isAdminRoute) {
    const roles = (token?.roles as string[] | undefined) ?? [sessionUserRole];
    if (!roles.some((r) => ['admin', 'support', 'moderator', 'finance'].includes(r))) {
      return NextResponse.redirect(new URL('/', req.url));
    }
  }

  return NextResponse.next();
}

// Export default and middleware alias to satisfy Turbopack in Next.js 16
export default proxy;
export { proxy as middleware };

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/tasks/create',
    '/tasks/:path*/edit',
    '/tasks/:path*/manage',
    '/bookings/:path*',
    '/messages/:path*',
    '/settings/:path*',
    '/wallet/:path*',
    '/applications/:path*',
    '/admin/:path*',
  ],
};