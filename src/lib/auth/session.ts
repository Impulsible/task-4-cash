/* eslint-disable @typescript-eslint/no-explicit-any */
import { auth } from '@/lib/auth';
import { cookies } from 'next/headers';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface AuthenticatedUser {
  id: string;
  name: string | null;
  email: string;
  phone?: string | null;
  role: 'customer' | 'tasker' | 'admin' | string;
  roles: string[];
  avatarUrl?: string | null;
}

/**
 * Returns the currently authenticated user by checking custom session cookies first,
 * then falling back to NextAuth JWT session.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    // 1. Check custom DB session cookies (from loginAction / registerAction)
    const cookieStore = await cookies();
    const sessionUserId = cookieStore.get('session_user_id')?.value;
    const sessionRole = cookieStore.get('session_user_role')?.value || 'customer';

    if (sessionUserId) {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, sessionUserId))
        .limit(1);

      if (user) {
        const rawName =
          user.name ||
          [(user as any).firstName, (user as any).lastName].filter(Boolean).join(' ') ||
          user.email;

        const role = (user as any).role || sessionRole;
        const rolesList: string[] = (user as any).roles || [role];

        return {
          id: user.id,
          name: rawName,
          email: user.email,
          phone: user.phone || (user as any).phoneNumber || null,
          role,
          roles: rolesList,
          avatarUrl: (user as any).avatarUrl || (user as any).image || null,
        };
      }
    }

    // 2. Fallback to NextAuth session
    try {
      const session = await auth();
      if (session?.user?.id) {
        const userRoles = (session.user as any).roles || [(session.user as any).role || 'customer'];
        return {
          id: session.user.id,
          name: session.user.name || null,
          email: session.user.email || '',
          role: userRoles[0] || 'customer',
          roles: userRoles,
          avatarUrl: session.user.image || null,
        };
      }
    } catch {
      // NextAuth session not initialized
    }

    return null;
  } catch (error) {
    console.error('[getCurrentUser Error]:', error);
    return null;
  }
}

export async function getSession() {
  return auth();
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

export function hasRole(user: { roles?: string[] } | null, role: string): boolean {
  if (!user?.roles) return false;
  return user.roles.includes(role);
}