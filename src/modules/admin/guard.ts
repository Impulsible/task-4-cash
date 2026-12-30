// src/modules/admin/guard.ts
import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";

export const ADMIN_EMAIL = "admin@task4cash.com.ng";

export async function requireAdminSession(): Promise<SessionUser & { role: "admin" }> {
  const user = await getCurrentUser();

  if (!user || !user.id) {
    redirect(`/login?returnTo=/admin`);
  }

  const isAdmin =
    user.role === "admin" ||
    user.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (!isAdmin) {
    redirect("/dashboard");
  }

  return {
    ...user,
    role: "admin",
  };
}