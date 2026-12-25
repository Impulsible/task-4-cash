// src/lib/auth/session.ts
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, taskerProfiles } from "@/db/schema";

export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  phone?: string | null;
  role: string | null;
  image?: string | null;
  isTasker?: boolean;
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
 * Safely extracts a user UUID string from either a raw cookie or a JWT token.
 */
function extractUserIdFromCookieValue(value: string | undefined): string | null {
  if (!value) return null;

  // 1. If it is a JWT token (e.g. xxx.yyy.zzz)
  if (value.includes(".")) {
    try {
      const parts = value.split(".");
      if (parts.length === 3) {
        let payloadBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        while (payloadBase64.length % 4) {
          payloadBase64 += "=";
        }
        const decodedString = Buffer.from(payloadBase64, "base64").toString("utf-8");
        const payload = JSON.parse(decodedString);
        const extracted = payload.userId || payload.sub || payload.id;
        if (extracted && typeof extracted === "string" && extracted.trim().length > 0) {
          return extracted.trim();
        }
      }
    } catch {
      // Fall through to plain string check
    }
  }

  // 2. If it is a direct UUID string
  const clean = value.trim();
  if (clean.length > 0 && !clean.includes(".")) {
    return clean;
  }

  return null;
}

/**
 * Safely retrieves the current authenticated user session
 * without requesting unmigrated columns that cause PostgreSQL crashes.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();

    // Check for all standard session cookie keys
    const cookieValue =
      cookieStore.get("session_user_id")?.value ||
      cookieStore.get("user_id")?.value ||
      cookieStore.get("userId")?.value ||
      cookieStore.get("auth_user_id")?.value ||
      cookieStore.get("session_token")?.value ||
      cookieStore.get("session")?.value ||
      cookieStore.get("authjs.session-token")?.value;

    if (!cookieValue) {
      return null;
    }

    const userId = extractUserIdFromCookieValue(cookieValue);
    if (!userId) {
      return null;
    }

    // Query user by UUID string (users.id)
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        image: users.image,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!result || result.length === 0) {
      return null;
    }

    const foundUser = result[0];

    // Determine role by checking if the user has an active tasker profile
    let userRole = "customer";
    let isTasker = false;

    try {
      const taskerQuery = await db
        .select({ id: taskerProfiles.id })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, foundUser.id))
        .limit(1);

      if (taskerQuery.length > 0) {
        userRole = "tasker";
        isTasker = true;
      } else {
        const roleCookie =
          cookieStore.get("session_user_role")?.value ||
          cookieStore.get("task4cash_role")?.value;
        if (roleCookie === "tasker") {
          userRole = "tasker";
          isTasker = true;
        }
      }
    } catch {
      userRole = "customer";
    }

    return {
      id: foundUser.id,
      name: foundUser.name ?? (foundUser.email ? foundUser.email.split("@")[0] : null),
      email: foundUser.email ?? null,
      phone: foundUser.phone ?? null,
      role: userRole,
      image: foundUser.image ?? null,
      isTasker,
    };
  } catch (error) {
    if (isPrerenderSignal(error)) {
      return null;
    }

    console.error("[getCurrentUser Safe Error]:", error);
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