import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isCustomerRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/tasks') ||
    pathname.startsWith('/bookings') ||
    pathname.startsWith('/messages') ||
    pathname.startsWith('/settings');

  const isTaskerRoute =
    pathname.startsWith('/wallet') || pathname.startsWith('/applications');

  const isAdminRoute = pathname.startsWith('/admin');

  if (!isCustomerRoute && !isTaskerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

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
    '/tasks/:path*',
    '/bookings/:path*',
    '/messages/:path*',
    '/settings/:path*',
    '/wallet/:path*',
    '/applications/:path*',
    '/admin/:path*',
  ],
};
