import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, taskerProfiles } from "@/db/schema";

export const ADMIN_EMAIL = "admin@task4cash.com.ng";

export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  phone?: string | null;
  role: "tasker" | "customer" | "admin" | string;
  image?: string | null;
  isTasker: boolean;
  taskerProfileId?: string | null;
}

/**
 * Check if error is an internal Next.js control-flow signal (redirect, notFound, PPR boundary, prerender bailout).
 * In Next.js 15/16, these MUST be re-thrown so the engine can handle routing and streaming.
 */
function isNextInternalError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if (
    "digest" in error &&
    typeof (error as { digest: unknown }).digest === "string"
  ) {
    return true;
  }
  const message = (error as { message?: string })?.message || "";
  return (
    message.includes("cookies()") ||
    message.includes("headers()") ||
    message.includes("Dynamic server usage") ||
    message.includes("prerender")
  );
}

/**
 * Safe base64url decode that works in Node and Edge runtimes.
 */
function safeBase64UrlDecode(str: string): string | null {
  try {
    let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }
    if (typeof Buffer !== "undefined") {
      return Buffer.from(base64, "base64").toString("utf-8");
    }
    return atob(base64);
  } catch {
    return null;
  }
}

/**
 * Safely extracts a user UUID string from raw cookie, JSON, or JWT token.
 */
function extractUserIdFromCookieValue(
  value: string | undefined,
): string | null {
  if (!value) return null;

  const trimmed = value.trim();

  // 1. JWT token format (header.payload.signature)
  if (trimmed.includes(".")) {
    try {
      const parts = trimmed.split(".");
      if (parts.length === 3) {
        const decodedString = safeBase64UrlDecode(parts[1]);
        if (decodedString) {
          const payload = JSON.parse(decodedString);
          const extracted =
            payload.userId || payload.sub || payload.id || payload.user?.id;

          if (
            extracted &&
            typeof extracted === "string" &&
            extracted.trim().length > 0
          ) {
            return extracted.trim();
          }
        }
      }
    } catch {
      // Unsigned/encrypted token payload: fall through to direct string check
    }
  }

  // 2. Direct UUID or ID string
  if (trimmed.length > 0 && !trimmed.includes(".")) {
    return trimmed;
  }

  return null;
}

/**
 * Deduplicated per-request session resolver.
 * React cache() ensures this runs ONCE per request across layouts and pages.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const cookieStore = await cookies();

    // Check standard session cookie keys
    const cookieValue =
      cookieStore.get("session_user_id")?.value ||
      cookieStore.get("user_id")?.value ||
      cookieStore.get("userId")?.value ||
      cookieStore.get("auth_user_id")?.value ||
      cookieStore.get("session_token")?.value ||
      cookieStore.get("session")?.value ||
      cookieStore.get("task4cash_session")?.value ||
      cookieStore.get("next-auth.session-token")?.value ||
      cookieStore.get("__Secure-next-auth.session-token")?.value ||
      cookieStore.get("authjs.session-token")?.value ||
      cookieStore.get("__Secure-authjs.session-token")?.value;

    if (!cookieValue) {
      return null;
    }

    const userId = extractUserIdFromCookieValue(cookieValue);
    if (!userId) {
      return null;
    }

    // Query user data safely
    const [foundUser] = await db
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

    if (!foundUser) {
      return null;
    }

    // 1. Check if Super Admin
    const isSuperAdmin =
      foundUser.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

    // 2. Check if tasker profile exists (DB authoritative source)
    let taskerProfileId: string | null = null;
    let isTaskerByDb = false;

    if (!isSuperAdmin) {
      try {
        const [profile] = await db
          .select({ id: taskerProfiles.id })
          .from(taskerProfiles)
          .where(eq(taskerProfiles.userId, foundUser.id))
          .limit(1);

        if (profile) {
          taskerProfileId = profile.id;
          isTaskerByDb = true;
        }
      } catch {
        // Fallback smoothly if query fails
      }
    }

    // 3. Fallback to cookie role
    const roleCookie =
      cookieStore.get("session_user_role")?.value?.toLowerCase() ||
      cookieStore.get("task4cash_role")?.value?.toLowerCase();

    let finalRole = "customer";
    if (isSuperAdmin || roleCookie === "admin") {
      finalRole = "admin";
    } else if (isTaskerByDb || roleCookie === "tasker") {
      finalRole = "tasker";
    }

    const isTasker = finalRole === "tasker";

    return {
      id: foundUser.id,
      name:
        foundUser.name ??
        (foundUser.email ? foundUser.email.split("@")[0] : "User"),
      email: foundUser.email ?? null,
      phone: foundUser.phone ?? null,
      role: finalRole,
      image: foundUser.image ?? null,
      isTasker,
      taskerProfileId,
    };
  } catch (error) {
    if (isNextInternalError(error)) {
      throw error;
    }

    console.error("[getCurrentUser Error]:", error);
    return null;
  }
});

/**
 * Options for requiring authentication.
 */
interface RequireUserOptions {
  /** If true, redirects to login instead of throwing an Error. Defaults to true. */
  redirectIfUnauthorized?: boolean;
  /** Custom login path. Defaults to "/login". */
  redirectTo?: string;
  /** If true, checks that the user is a verified tasker. */
  requireTasker?: boolean;
}

/**
 * Ensures a user session exists.
 * In Server Components, redirects cleanly to login by default rather than throwing unhandled errors.
 */
export async function requireUser(
  options: RequireUserOptions = {
    redirectIfUnauthorized: true,
    redirectTo: "/login",
  },
): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    if (options.redirectIfUnauthorized !== false) {
      redirect(options.redirectTo || "/login");
    }
    throw new Error("Unauthorized: Please sign in to continue.");
  }

  if (options.requireTasker && !user.isTasker) {
    redirect("/become-a-tasker");
  }

  return user;
}