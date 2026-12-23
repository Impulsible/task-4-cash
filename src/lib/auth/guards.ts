import { redirect } from 'next/navigation';
import { auth } from './index';

export async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }
  return session.user;
}

export async function requireRole(allowedRoles: string[]) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }
  const userRoles = (session.user as any).roles as string[] | undefined;
  if (!userRoles || !allowedRoles.some((r) => userRoles.includes(r))) {
    redirect('/dashboard');
  }
  return session.user;
}
