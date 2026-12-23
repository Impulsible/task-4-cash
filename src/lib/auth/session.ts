import { auth } from '@/lib/auth';

export async function getSession() {
  return auth();
}

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

export function hasRole(user: { roles?: string[] } | null, role: string): boolean {
  if (!user?.roles) return false;
  return user.roles.includes(role);
}
