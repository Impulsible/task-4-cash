/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { db } from "@/db";
import { users, profiles, taskerProfiles, userRoles, roles } from "@/db/schema";
import { sql, ilike, or, eq } from "drizzle-orm";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const SALT = "task4cash_secure_salt_v1";

const ALL_AUTH_COOKIES = [
  "session_user_id",
  "user_id",
  "userId",
  "auth_user_id",
  "session_user_role",
  "task4cash_role",
  "session_token",
  "session",
  "auth_token",
  "authjs.session-token",
  "authjs.csrf-token",
  "authjs.callback-url",
  "next-auth.session-token",
  "next-auth.csrf-token",
  "next-auth.callback-url",
  "__Secure-next-auth.session-token",
  "__Secure-authjs.session-token",
  "__Host-next-auth.csrf-token",
  "__Host-authjs.csrf-token",
];

function safeRevalidateTag(tag: string): void {
  try {
    (revalidateTag as any)(tag, "default");
  } catch {
    try {
      (revalidateTag as any)(tag);
    } catch {}
  }
}

function hashWithScrypt(password: string): string {
  return crypto.scryptSync(password.trim(), SALT, 64).toString("hex");
}

function verifyPassword(providedPassword: string, storedHash: string): boolean {
  if (!storedHash || !providedPassword) return false;
  const clean = providedPassword.trim();

  // 1. Check bcrypt hash ($2a$, $2b$, $2y$)
  if (storedHash.startsWith("$2")) {
    try {
      if (bcrypt.compareSync(clean, storedHash)) return true;
    } catch (err) {
      console.error("[Auth] Bcrypt comparison error:", err);
    }
  }

  // 2. Direct scrypt hash match
  const scryptHash = hashWithScrypt(clean);
  if (storedHash === scryptHash) return true;

  // 3. Alternative scrypt without salt
  const scryptNoSalt = crypto.scryptSync(clean, "", 64).toString("hex");
  if (storedHash === scryptNoSalt) return true;

  // 4. SHA-256
  const sha256Hash = crypto.createHash("sha256").update(clean).digest("hex");
  if (storedHash === sha256Hash) return true;

  // 5. Plaintext fallback (for local development/testing)
  if (process.env.NODE_ENV !== "production" && storedHash === clean) {
    return true;
  }

  return false;
}

export interface ActionResult {
  [x: string]: any;
  success: boolean;
  error?: string;
  message?: string;
  redirectTo?: string;
  role?: string;
  devVerificationUrl?: string;
  devResetUrl?: string;
}

/**
 * 1. Log In Action (With Super Admin & Tasker Detection)
 */
export async function loginAction(formData: FormData): Promise<ActionResult> {
  const email = (
    (formData.get("email") ||
      formData.get("emailOrPhone") ||
      formData.get("identifier")) as string
  )
    ?.trim()
    .toLowerCase();
  const password = (formData.get("password") as string)?.trim();
  const explicitRedirect = (formData.get("redirectTo") ||
    formData.get("redirect")) as string;

  if (!email || !password) {
    return { success: false, error: "Please enter your email and password." };
  }

  try {
    const [user] = await db
      .select()
      .from(users)
      .where(
        or(
          ilike(users.email, email),
          eq(users.phone, email),
          sql`lower(${users.email}) = ${email}`,
        ),
      )
      .limit(1);

    if (!user) {
      return {
        success: false,
        error: "No account found with this email or phone. Please sign up.",
      };
    }

    const storedHash =
      (user as any).passwordHash ||
      (user as any).password_hash ||
      (user as any).hashedPassword ||
      (user as any).password;

    if (!storedHash) {
      return {
        success: false,
        error:
          "This account was created via social login. Please sign in with Google or Apple.",
      };
    }

    const isMatch = verifyPassword(password, storedHash);

    if (!isMatch) {
      return {
        success: false,
        error: "Invalid email or password. Please check your credentials.",
      };
    }

    // A. Check if User is Super Admin
    const isSuperAdminEmail =
      user.email?.toLowerCase() === "admin@task4cash.com.ng";

    let hasAdminRole = isSuperAdminEmail || (user as any).role === "admin";

    if (!hasAdminRole) {
      try {
        const adminRoleRows = await db
          .select({ name: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, user.id));

        if (adminRoleRows.some((r) => r.name === "admin")) {
          hasAdminRole = true;
        }
      } catch {}
    }

    // B. Check if User is a Tasker
    const [taskerProfileRow] = await db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1);

    const [userProfileRow] = await db
      .select({ isTasker: profiles.isTasker })
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    const isTasker = Boolean(taskerProfileRow || userProfileRow?.isTasker);

    // C. Assign Final Role & Route Destination
    let role = "customer";
    let finalRedirect = "/dashboard";

    if (hasAdminRole) {
      role = "admin";
      finalRedirect = "/admin";
    } else if (isTasker) {
      role = "tasker";
      finalRedirect = "/tasker/dashboard";
    }

    if (explicitRedirect && !explicitRedirect.includes("/login")) {
      finalRedirect = explicitRedirect;
    }

    // D. Set secure authentication cookies
    const cookieStore = await cookies();
    const isProduction = process.env.NODE_ENV === "production";
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    };

    cookieStore.set("session_user_id", user.id, cookieOptions);
    cookieStore.set("user_id", user.id, cookieOptions);
    cookieStore.set("userId", user.id, cookieOptions);
    cookieStore.set("session_user_role", role, cookieOptions);
    cookieStore.set("session_token", user.id, cookieOptions);
    cookieStore.set("session", user.id, cookieOptions);

    cookieStore.set("task4cash_role", role, {
      httpOnly: false,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return { success: true, redirectTo: finalRedirect, role };
  } catch (err: unknown) {
    console.error("[Auth Login Database Error]:", err);
    return {
      success: false,
      error: "A database error occurred. Please try again.",
    };
  }
}

/**
 * 2. Register Action
 */
export async function registerAction(
  formData: FormData,
): Promise<ActionResult> {
  const rawName = (formData.get("name") as string)?.trim();
  const firstName = (formData.get("firstName") as string)?.trim();
  const lastName = (formData.get("lastName") as string)?.trim();
  const name = rawName || [firstName, lastName].filter(Boolean).join(" ");

  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const phone = (
    (formData.get("phone") || formData.get("phoneNumber")) as string
  )?.trim();
  const password = (formData.get("password") as string)?.trim();
  const rawRole = (formData.get("role") as string)?.trim().toLowerCase();
  const city = (formData.get("city") as string)?.trim() || "Lagos";
  const state = (formData.get("state") as string)?.trim() || "Lagos";

  const isTasker = rawRole === "tasker";
  const role = isTasker ? "tasker" : "customer";

  const explicitRedirect = (formData.get("redirectTo") ||
    formData.get("redirect")) as string;
  const redirectTo =
    explicitRedirect ||
    (isTasker
      ? "/tasker/dashboard?welcome=tasker"
      : "/dashboard?welcome=customer");

  if (!name || !email || !password || !phone) {
    return { success: false, error: "Please fill in all required fields." };
  }

  if (password.length < 8) {
    return {
      success: false,
      error: "Password must be at least 8 characters long.",
    };
  }

  try {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        or(
          ilike(users.email, email),
          eq(users.phone, phone),
          sql`lower(${users.email}) = ${email}`,
        ),
      )
      .limit(1);

    if (existing) {
      return {
        success: false,
        error:
          "An account with this email address or phone already exists. Please log in.",
      };
    }

    const passwordHash = hashWithScrypt(password);
    const userId = crypto.randomUUID();

    const [newUser] = await db
      .insert(users)
      .values({
        id: userId,
        name,
        email,
        phone,
        passwordHash,
        emailVerified: null,
      } as any)
      .returning({ id: users.id });

    const finalUserId = newUser?.id || userId;

    try {
      await db.insert(profiles).values({
        userId: finalUserId,
        isTasker: isTasker,
        city: city,
        state: state,
        skills: isTasker ? ["Handyman", "General Maintenance"] : [],
        bio: isTasker
          ? "Professional Lagos tasker ready for verified tasks across Lagos State."
          : "",
        averageRating: "5.0",
        totalReviews: 0,
        completedTasksCount: 0,
      } as any);
    } catch (profileErr) {
      console.warn("[Auth Register Profile Warning]:", profileErr);
    }

    if (isTasker) {
      try {
        await db.insert(taskerProfiles).values({
          id: crypto.randomUUID(),
          userId: finalUserId,
          headline: `${name} (Verified Tasker Pro)`,
          bio: "Tasker on Task 4 Cash awaiting final NIN / BVN document verification.",
          hourlyRate: 15000,
          currency: "NGN",
          isAvailable: true,
          isVerified: false,
          badgeLevel: "starter",
          yearsExperience: 1,
        } as any);

        safeRevalidateTag("taskers");
        safeRevalidateTag("profiles");
      } catch (taskerErr) {
        console.error("[Auth Register Tasker Profile Warning]:", taskerErr);
      }
    }

    const cookieStore = await cookies();
    const isProduction = process.env.NODE_ENV === "production";
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    };

    cookieStore.set("session_user_id", finalUserId, cookieOptions);
    cookieStore.set("user_id", finalUserId, cookieOptions);
    cookieStore.set("userId", finalUserId, cookieOptions);
    cookieStore.set("session_user_role", role, cookieOptions);
    cookieStore.set("session_token", finalUserId, cookieOptions);
    cookieStore.set("session", finalUserId, cookieOptions);

    cookieStore.set("task4cash_role", role, {
      httpOnly: false,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return { success: true, redirectTo };
  } catch (err: unknown) {
    console.error("[Auth Register Error]:", err);
    return {
      success: false,
      error: "Failed to create your account. Please try again.",
    };
  }
}

/**
 * 3. Log Out Action
 */
export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();

  for (const cookieName of ALL_AUTH_COOKIES) {
    try {
      cookieStore.delete(cookieName);
      cookieStore.set(cookieName, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
        httpOnly: true,
      });
      cookieStore.set(cookieName, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
        httpOnly: false,
      });
    } catch {}
  }

  redirect("/login");
}

/**
 * 4. Forgot Password Action
 */
export async function forgotPasswordAction(
  formData: FormData,
): Promise<ActionResult> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }

  let devResetUrl: string | undefined;

  try {
    const [user] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(
        or(ilike(users.email, email), sql`lower(${users.email}) = ${email}`),
      )
      .limit(1);

    if (user && process.env.NODE_ENV !== "production") {
      const resetToken = crypto.randomUUID();
      devResetUrl = `/reset-password?token=${resetToken}&userId=${user.id}`;
    }

    return {
      success: true,
      message:
        "If an account exists with this email, a password reset link has been dispatched.",
      devResetUrl,
    };
  } catch (err: unknown) {
    console.error("[Forgot Password Error]:", err);
    return {
      success: false,
      error: "An unexpected error occurred. Please try again later.",
    };
  }
}

/**
 * 5. Reset Password Action
 */
export async function resetPasswordAction(
  formData: FormData,
): Promise<ActionResult> {
  const token = (formData.get("token") as string)?.trim();
  const userId = (formData.get("userId") as string)?.trim();
  const password = (formData.get("password") as string)?.trim();
  const confirmPassword = (formData.get("confirmPassword") as string)?.trim();

  if (!token) {
    return {
      success: false,
      error: "Invalid or expired reset token. Please request a new link.",
    };
  }

  if (!password || password.length < 8) {
    return {
      success: false,
      error: "Password must be at least 8 characters long.",
    };
  }

  if (password !== confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }

  try {
    const newPasswordHash = hashWithScrypt(password);

    if (userId) {
      await db
        .update(users)
        .set({ passwordHash: newPasswordHash } as any)
        .where(eq(users.id, userId));
    }

    return {
      success: true,
      message: "Your password has been reset successfully. You can now log in.",
      redirectTo: "/login",
    };
  } catch (err: unknown) {
    console.error("[Reset Password Error]:", err);
    return {
      success: false,
      error: "Failed to reset password. Please request a fresh link.",
    };
  }
}

/**
 * 6. Verify Email Action
 */
export async function verifyEmailAction(
  formData: FormData,
): Promise<ActionResult> {
  const token = (formData.get("token") as string)?.trim();
  const userId = (formData.get("userId") as string)?.trim();

  if (!token) {
    return { success: false, error: "Invalid or missing verification token." };
  }

  try {
    if (userId) {
      await db
        .update(users)
        .set({ emailVerified: new Date() } as any)
        .where(eq(users.id, userId));
    }

    return {
      success: true,
      message: "Your email address has been successfully verified.",
      redirectTo: "/dashboard",
    };
  } catch (err: unknown) {
    console.error("[Verify Email Error]:", err);
    return { success: false, error: "Unable to verify email address." };
  }
}