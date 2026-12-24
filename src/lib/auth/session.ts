/* eslint-disable @typescript-eslint/no-explicit-any */
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  image?: string | null;
}

/**
 * Checks if the thrown error is a Next.js static prerender or dynamic server boundary signal.
 */
function isPrerenderSignal(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { digest?: string; message?: string };
  return (
    err.digest === "HANGING_PROMISE_REJECTION" ||
    err.digest === "NEXT_PRERENDER_INTERRUPTED_NO_FALLBACK" ||
    err.digest === "DYNAMIC_SERVER_USAGE" ||
    (typeof err.message === "string" &&
      (err.message.includes("prerender") ||
        err.message.includes("Dynamic server usage") ||
        err.message.includes("cookies()")))
  );
}

/**
 * Safely retrieves the current authenticated user session
 * without requesting unmigrated columns that cause PostgreSQL crashes.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();

    // Check for standard session identifiers
    const sessionUserId =
      cookieStore.get("session_user_id")?.value ||
      cookieStore.get("user_id")?.value ||
      cookieStore.get("userId")?.value ||
      cookieStore.get("auth_user_id")?.value ||
      cookieStore.get("authjs.session-token")?.value;

    if (!sessionUserId) {
      return null;
    }

    // Explicitly query ONLY the essential columns required for UI and authentication
    // This prevents PostgreSQL errors when tables lack columns like mfa_enabled, deleted_at, etc.
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
      })
      .from(users)
      .where(eq(users.id, sessionUserId))
      .limit(1);

    if (!result || result.length === 0) {
      return null;
    }

    const foundUser = result[0];

    // Safely attempt to read role if available, default to 'customer'
    let userRole = "customer";
    try {
      if ("role" in users) {
        const roleQuery = await db
          .select({ role: (users as any).role })
          .from(users)
          .where(eq(users.id, sessionUserId))
          .limit(1);
        if (roleQuery[0]?.role) {
          userRole = roleQuery[0].role;
        }
      }
    } catch {
      userRole = "customer";
    }

    return {
      id: foundUser.id,
      name: foundUser.name ?? (foundUser.email ? foundUser.email.split("@")[0] : null),
      email: foundUser.email ?? null,
      role: userRole,
    };
  } catch (error) {
    // Silently return null for Next.js 16 static prerendering boundaries
    if (isPrerenderSignal(error)) {
      return null;
    }

    console.error("[getCurrentUser Safe Error]:", error);
    // Return null instead of crashing the entire page
    return null;
  }
}

/**
 * Ensures a user session exists or throws an error.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized: Please sign in to continue.");
  }
  return user;
}