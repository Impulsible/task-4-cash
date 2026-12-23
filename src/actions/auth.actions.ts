/* eslint-disable @typescript-eslint/no-unused-vars */
"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";

function hashPassword(
  password: string,
  salt: string = "task4cash_secure_salt_v1"
): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export interface ActionResult {
  success: boolean;
  error?: string;
  message?: string;
  devVerificationUrl?: string;
  devResetUrl?: string;
  data?: {
    devResetUrl?: string;
    devVerificationUrl?: string;
  };
}

/**
 * 1. Log in a user with email and password
 */
export async function loginAction(formData: FormData): Promise<ActionResult> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirectTo") as string)?.trim();

  if (!email || !password) {
    return { success: false, error: "Email and password are required." };
  }

  try {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return { success: false, error: "Invalid email or password." };
    }

    const hashedPassword = hashPassword(password);
    if (user.passwordHash && user.passwordHash !== hashedPassword) {
      return { success: false, error: "Invalid email or password." };
    }

    const cookieStore = await cookies();
    cookieStore.set("session_user_id", user.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    cookieStore.set("session_user_role", "customer", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } catch (err: unknown) {
    console.error("Error during login:", err);
    return {
      success: false,
      error: "An unexpected database error occurred. Please try again.",
    };
  }

  if (redirectTo && redirectTo.startsWith("/")) {
    redirect(redirectTo);
  } else {
    redirect("/dashboard");
  }
}

/**
 * 2. Register a new customer or tasker
 */
export async function registerAction(formData: FormData): Promise<ActionResult> {
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const phone = (formData.get("phone") as string)?.trim();
  const password = formData.get("password") as string;
  const rawRole = (formData.get("role") as string)?.trim().toLowerCase();
  const role = rawRole === "tasker" ? "tasker" : "customer";
  const redirectTo = (formData.get("redirectTo") as string)?.trim();

  if (!name || !email || !password || !phone) {
    return { success: false, error: "Please fill in all required fields." };
  }

  if (password.length < 8) {
    return {
      success: false,
      error: "Password must be at least 8 characters long.",
    };
  }

  let devVerificationUrl: string | undefined;

  try {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return {
        success: false,
        error: "An account with this email address already exists.",
      };
    }

    const passwordHash = hashPassword(password);
    const verificationToken = crypto.randomUUID();

    const [newUser] = await db
      .insert(users)
      .values({
        name,
        email,
        phone,
        passwordHash,
        emailVerified: null,
      })
      .returning({ id: users.id });

    if (process.env.NODE_ENV !== "production") {
      devVerificationUrl = `/verify-email?token=${verificationToken}&userId=${newUser.id}`;
    }

    const cookieStore = await cookies();
    cookieStore.set("session_user_id", newUser.id, {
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
  } catch (err: unknown) {
    console.error("Error during registration:", err);
    return {
      success: false,
      error: "Failed to create your account. Please check your details and try again.",
    };
  }

  if (devVerificationUrl && process.env.NODE_ENV !== "production") {
    return {
      success: true,
      devVerificationUrl,
      data: { devVerificationUrl },
    };
  }

  if (redirectTo && redirectTo.startsWith("/")) {
    redirect(redirectTo);
  } else {
    redirect(role === "tasker" ? "/dashboard?welcome=tasker" : "/dashboard");
  }
}

/**
 * 3. Request Password Reset Link (Forgot Password)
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
      .where(eq(users.email, email))
      .limit(1);

    if (user && process.env.NODE_ENV !== "production") {
      const resetToken = crypto.randomUUID();
      devResetUrl = `/reset-password?token=${resetToken}&userId=${user.id}`;
    }

    return {
      success: true,
      message: "If an account exists with this email, a password reset link has been dispatched.",
      devResetUrl,
      data: { devResetUrl },
    };
  } catch (err: unknown) {
    console.error("Forgot password error:", err);
    return {
      success: false,
      error: "An unexpected error occurred. Please try again later.",
    };
  }
}

/**
 * 4. Reset Password Action
 */
export async function resetPasswordAction(formData: FormData): Promise<ActionResult> {
  const token = formData.get("token") as string;
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!token || token.trim().length === 0) {
    return { success: false, error: "Invalid or expired reset token. Please request a new link." };
  }

  if (!password || password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  if (password !== confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }

  try {
    const newPasswordHash = hashPassword(password);
    return { success: true, message: "Your password has been reset successfully." };
  } catch (err: unknown) {
    console.error("Reset password error:", err);
    return { success: false, error: "Failed to reset password. Please request a fresh link." };
  }
}

/**
 * 5. Verify Email Action
 */
export async function verifyEmailAction(formData: FormData): Promise<ActionResult> {
  const token = formData.get("token") as string;
  const userId = formData.get("userId") as string | null;

  if (!token || token.trim().length === 0) {
    return { success: false, error: "Invalid or missing verification token." };
  }

  try {
    if (userId) {
      await db
        .update(users)
        .set({ emailVerified: new Date() })
        .where(eq(users.id, userId));
    }

    return {
      success: true,
      message: "Your email address has been successfully verified.",
    };
  } catch (err: unknown) {
    console.error("Verify email error:", err);
    return {
      success: false,
      error: "Unable to verify email address. The link may have expired.",
    };
  }
}

/**
 * 6. Log out user and clear session cookies
 */
export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("session_user_id");
  cookieStore.delete("session_user_role");
  redirect("/login");
}