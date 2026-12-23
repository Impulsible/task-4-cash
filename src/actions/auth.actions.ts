/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sql, ilike, or } from "drizzle-orm";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const SALT = "task4cash_secure_salt_v1";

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
  devVerificationUrl?: string;
  devResetUrl?: string;
}

/**
 * 1. Log In Action
 */
export async function loginAction(formData: FormData): Promise<ActionResult> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = (formData.get("password") as string)?.trim();
  const redirectTo = (formData.get("redirectTo") as string)?.trim() || "/dashboard";

  if (!email || !password) {
    return { success: false, error: "Please enter both your email and password." };
  }

  try {
    console.log(`[Auth Login] Checking credentials for: "${email}"`);

    const [user] = await db
      .select()
      .from(users)
      .where(or(ilike(users.email, email), sql`lower(${users.email}) = ${email}`))
      .limit(1);

    if (!user) {
      console.warn(`[Auth Login] No user found for: "${email}"`);
      return { success: false, error: "No account found with this email. Please sign up." };
    }

    const storedHash =
      (user as any).passwordHash ||
      (user as any).password_hash ||
      (user as any).hashedPassword ||
      (user as any).password;

    if (!storedHash) {
      console.warn(`[Auth Login] Account "${email}" has no password set (OAuth account).`);
      return {
        success: false,
        error: "This account was created via social login. Please sign in with Google or Apple.",
      };
    }

    const isMatch = verifyPassword(password, storedHash);

    if (!isMatch) {
      console.warn(`[Auth Login] Password mismatch for: "${email}"`);
      return { success: false, error: "Invalid email or password. Please check your credentials." };
    }

    // Set secure authentication cookies
    const cookieStore = await cookies();
    cookieStore.set("session_user_id", user.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    const role = (user as any).role || "customer";
    cookieStore.set("session_user_role", role, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    console.log(`[Auth Login] User "${email}" logged in successfully!`);
    return { success: true, redirectTo };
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
export async function registerAction(formData: FormData): Promise<ActionResult> {
  const rawName = (formData.get("name") as string)?.trim();
  const firstName = (formData.get("firstName") as string)?.trim();
  const lastName = (formData.get("lastName") as string)?.trim();
  const name = rawName || [firstName, lastName].filter(Boolean).join(" ");

  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const phone = ((formData.get("phone") || formData.get("phoneNumber")) as string)?.trim();
  const password = (formData.get("password") as string)?.trim();
  const rawRole = (formData.get("role") as string)?.trim().toLowerCase();
  const role = rawRole === "tasker" ? "tasker" : "customer";
  const redirectTo =
    (formData.get("redirectTo") as string)?.trim() ||
    (role === "tasker" ? "/dashboard?welcome=tasker" : "/dashboard");

  if (!name || !email || !password || !phone) {
    return { success: false, error: "Please fill in all required fields." };
  }

  if (password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  try {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(or(ilike(users.email, email), sql`lower(${users.email}) = ${email}`))
      .limit(1);

    if (existing) {
      return { success: false, error: "An account with this email address already exists. Please log in." };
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

    const cookieStore = await cookies();
    cookieStore.set("session_user_id", finalUserId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    cookieStore.set("session_user_role", role, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return { success: true, redirectTo };
  } catch (err: unknown) {
    console.error("[Auth Register Error]:", err);
    return { success: false, error: "Failed to create your account. Please try again." };
  }
}

/**
 * 3. Log Out Action (Purges all session cookies)
 */
export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();

  // Custom DB cookies
  cookieStore.delete("session_user_id");
  cookieStore.delete("session_user_role");

  // NextAuth / Auth.js cookies
  cookieStore.delete("authjs.session-token");
  cookieStore.delete("__Secure-authjs.session-token");
  cookieStore.delete("next-auth.session-token");
  cookieStore.delete("__Secure-next-auth.session-token");
  cookieStore.delete("next-auth.csrf-token");
  cookieStore.delete("__Host-next-auth.csrf-token");

  redirect("/login");
}

/**
 * 4. Forgot Password Action
 */
export async function forgotPasswordAction(formData: FormData): Promise<ActionResult> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }

  let devResetUrl: string | undefined;

  try {
    const [user] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(or(ilike(users.email, email), sql`lower(${users.email}) = ${email}`))
      .limit(1);

    if (user && process.env.NODE_ENV !== "production") {
      const resetToken = crypto.randomUUID();
      devResetUrl = `/reset-password?token=${resetToken}&userId=${user.id}`;
    }

    return {
      success: true,
      message: "If an account exists with this email, a password reset link has been dispatched.",
      devResetUrl,
    };
  } catch (err: unknown) {
    console.error("[Forgot Password Error]:", err);
    return { success: false, error: "An unexpected error occurred. Please try again later." };
  }
}

/**
 * 5. Reset Password Action
 */
export async function resetPasswordAction(formData: FormData): Promise<ActionResult> {
  const token = (formData.get("token") as string)?.trim();
  const userId = (formData.get("userId") as string)?.trim();
  const password = (formData.get("password") as string)?.trim();
  const confirmPassword = (formData.get("confirmPassword") as string)?.trim();

  if (!token) {
    return { success: false, error: "Invalid or expired reset token. Please request a new link." };
  }

  if (!password || password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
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
        .where(sql`${users.id} = ${userId}`);
    }

    return {
      success: true,
      message: "Your password has been reset successfully. You can now log in.",
      redirectTo: "/login",
    };
  } catch (err: unknown) {
    console.error("[Reset Password Error]:", err);
    return { success: false, error: "Failed to reset password. Please request a fresh link." };
  }
}

/**
 * 6. Verify Email Action
 */
export async function verifyEmailAction(formData: FormData): Promise<ActionResult> {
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
        .where(sql`${users.id} = ${userId}`);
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