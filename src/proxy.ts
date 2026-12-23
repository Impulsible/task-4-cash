import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. PUBLIC TASK ROUTES (Allow anyone to browse tasks and view details)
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

  // If it's a public route (like /, /tasks, /tasks/[id], /categories, etc.), let them through
  if (!isCustomerRoute && !isTaskerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  // 5. CHECK AUTHENTICATION FOR PROTECTED ROUTES
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: process.env.NODE_ENV === 'production',
  });

  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const roles = (token.roles as string[] | undefined) ?? [];

  // 6. ROLE AUTHORIZATION FOR ADMIN ROUTES
  if (isAdminRoute) {
    if (!roles.some((r) => ['admin', 'support', 'moderator', 'finance'].includes(r))) {
      return NextResponse.redirect(new URL('/', req.url));
    }
  }

  return NextResponse.next();
}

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