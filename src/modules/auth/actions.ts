/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { randomBytes, createHash } from "crypto";
import { eq, and, isNull, gt, or, ilike } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  roles,
  userRoles,
  profiles,
  emailVerificationTokens,
  passwordResetTokens,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import {
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./schemas";
import { sendEmail } from "@/lib/email/client";

type ActionResult<T = void> =
  { success: true; data?: T } | { success: false; error: string };

const ADMIN_EMAIL = "admin@task4cash.com.ng";

// ============ REGISTER ============
export async function registerAction(formData: FormData): Promise<
  ActionResult<{
    userId: string;
    requiresVerification: boolean;
    devVerifyUrl?: string;
  }>
> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") || "",
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    termsAccepted:
      formData.get("termsAccepted") === "on" ||
      formData.get("termsAccepted") === "true",
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return {
      success: false,
      error: firstError?.message ?? "Invalid registration details",
    };
  }

  const { name, email, phone, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  // Prevent registration using reserved admin email
  if (normalizedEmail === ADMIN_EMAIL.toLowerCase()) {
    return {
      success: false,
      error: "This email address is reserved. Please sign in instead.",
    };
  }

  // Check if email already exists
  const [existingEmail] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingEmail) {
    return {
      success: false,
      error:
        "An account with this email address already exists. Please log in.",
    };
  }

  // Check if phone number already exists
  if (phone) {
    const [existingPhone] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    if (existingPhone) {
      return {
        success: false,
        error:
          "An account with this phone number already exists. Please log in.",
      };
    }
  }

  const passwordHash = await hashPassword(password);

  const newUser = await db.transaction(async (tx) => {
    // 1. Create User
    const [createdUser] = await tx
      .insert(users)
      .values({
        email: normalizedEmail,
        phone: phone || null,
        name,
        passwordHash,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .returning();

    // 2. Create User Profile
    await tx.insert(profiles).values({
      userId: createdUser.id,
      isTasker: false,
      city: "Lagos",
      state: "Lagos",
      averageRating: "0.0",
      totalReviews: 0,
      completedTasksCount: 0,
    } as any);

    // 3. Find or Create 'customer' role
    let [customerRole] = await tx
      .select()
      .from(roles)
      .where(or(ilike(roles.name, "customer"), eq(roles.name, "Customer")))
      .limit(1);

    if (!customerRole) {
      [customerRole] = await tx
        .insert(roles)
        .values({
          name: "customer",
          description: "Standard marketplace customer/client",
          createdAt: new Date(),
        })
        .returning();
    }

    if (customerRole) {
      await tx.insert(userRoles).values({
        userId: createdUser.id,
        roleId: customerRole.id,
        assignedAt: new Date(),
      });
    }

    return createdUser;
  });

  // 4. Create Email Verification Token
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await db.insert(emailVerificationTokens).values({
    userId: newUser.id,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt,
    createdAt: new Date(),
  } as any);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://task4cash.com.ng";
  const verifyUrl = `${baseUrl}/verify-email?token=${token}`;

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: "Verify your Task 4 Cash account",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #087F5B;">Welcome to TASK 4 CASH, ${name}!</h2>
          <p>Please verify your email address to activate all escrow and task booking features.</p>
          <div style="margin: 25px 0;">
            <a href="${verifyUrl}" style="background-color: #087F5B; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Verify My Email
            </a>
          </div>
          <p style="color: #64748b; font-size: 12px;">This verification link expires in 24 hours.</p>
        </div>
      `,
    });
  } catch (err) {
    console.warn("[Register Email Send Warning]:", err);
  }

  const isDev =
    !process.env.RESEND_API_KEY || process.env.NODE_ENV !== "production";

  return {
    success: true,
    data: {
      userId: newUser.id,
      requiresVerification: true,
      devVerifyUrl: isDev ? verifyUrl : undefined,
    },
  };
}

// ============ VERIFY EMAIL ============
export async function verifyEmailAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = verifyEmailSchema.safeParse({ token: formData.get("token") });
  if (!parsed.success) {
    return { success: false, error: "Invalid or missing verification link." };
  }

  const tokenHash = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");

  const [tokenRow] = await db
    .select()
    .from(emailVerificationTokens)
    .where(
      and(
        eq(emailVerificationTokens.tokenHash, tokenHash),
        isNull(emailVerificationTokens.usedAt),
        gt(emailVerificationTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!tokenRow) {
    return {
      success: false,
      error:
        "This verification link is invalid or has expired. Please request a new one.",
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ emailVerified: new Date(), updatedAt: new Date() } as any)
      .where(eq(users.id, tokenRow.userId));

    await tx
      .update(emailVerificationTokens)
      .set({ usedAt: new Date() })
      .where(eq(emailVerificationTokens.id, tokenRow.id));
  });

  return { success: true };
}

// ============ FORGOT PASSWORD ============
export async function forgotPasswordAction(
  formData: FormData,
): Promise<ActionResult<{ devResetUrl?: string }>> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { success: false, error: "Please enter a valid email address." };
  }

  const email = parsed.data.email.toLowerCase().trim();

  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let devResetUrl: string | undefined;

  if (user) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
      createdAt: new Date(),
    } as any);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://task4cash.com.ng";
    const resetUrl = `${baseUrl}/reset-password?token=${token}`;

    const isDev =
      !process.env.RESEND_API_KEY || process.env.NODE_ENV !== "production";
    if (isDev) devResetUrl = resetUrl;

    try {
      await sendEmail({
        to: email,
        subject: "Reset your Task 4 Cash password",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #087F5B;">Password Reset Request</h2>
            <p>Hi ${user.name ?? "there"},</p>
            <p>We received a request to reset your Task 4 Cash password. Click below to choose a new password:</p>
            <div style="margin: 25px 0;">
              <a href="${resetUrl}" style="background-color: #087F5B; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p style="color: #64748b; font-size: 12px;">This link expires in 1 hour. If you did not make this request, please ignore this email.</p>
          </div>
        `,
      });
    } catch (err) {
      console.warn("[Password Reset Email Send Warning]:", err);
    }
  }

  return { success: true, data: { devResetUrl } };
}

// ============ RESET PASSWORD ============
export async function resetPasswordAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password data.",
    };
  }

  const tokenHash = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");

  const [tokenRow] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!tokenRow) {
    return {
      success: false,
      error:
        "This password reset link is invalid or has expired. Please request a new one.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, updatedAt: new Date() } as any)
      .where(eq(users.id, tokenRow.userId));

    await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, tokenRow.id));
  });

  return { success: true };
}
