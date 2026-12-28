/* eslint-disable @typescript-eslint/no-unused-vars */
"use server";

import { randomBytes, createHash } from "crypto";
import { eq, and, isNull, gt } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  roles,
  userRoles,
  profiles,
  emailVerificationTokens,
  passwordResetTokens,
} from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./schemas";
import { sendEmail } from "@/lib/email/client";

type ActionResult<T = void> =
  { success: true; data?: T } | { success: false; error: string };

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
    termsAccepted: formData.get("termsAccepted") === "on",
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { success: false, error: firstError?.message ?? "Invalid input" };
  }

  const { name, email, phone, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existing) {
    return {
      success: false,
      error: "An account with this email already exists",
    };
  }

  if (phone) {
    const [phoneExisting] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);
    if (phoneExisting) {
      return {
        success: false,
        error: "An account with this phone number already exists",
      };
    }
  }

  const passwordHash = await hashPassword(password);

  const result = await db.transaction(async (tx) => {
    const [newUser] = await tx
      .insert(users)
      .values({
        email: normalizedEmail,
        phone: phone || null,
        name,
        passwordHash,
      })
      .returning();

    await tx.insert(profiles).values({
      userId: newUser.id,
      isCustomer: true,
      isTasker: false,
    });

    const [CustomerRole] = await tx
      .select()
      .from(roles)
      .where(eq(roles.name, "Customer"))
      .limit(1);

    if (CustomerRole) {
      await tx.insert(userRoles).values({
        userId: newUser.id,
        roleId: CustomerRole.id,
      });
    }

    return newUser;
  });

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db.insert(emailVerificationTokens).values({
    userId: result.id,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt,
  });

  const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verify-email?token=${token}`;

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: "Verify your Task 4 Cash account",
      html: `
        <p>Hi ${name},</p>
        <p>Welcome to Task 4 Cash! Please verify your email to activate your account.</p>
        <p><a href="${verifyUrl}">Verify Email</a></p>
        <p>This link expires in 24 hours.</p>
      `,
    });
  } catch (err) {
    console.error("Email send failed:", err);
  }

  // In dev (no RESEND_API_KEY), return the link so the UI can show it
  const isDev = !process.env.RESEND_API_KEY;
  return {
    success: true,
    data: {
      userId: result.id,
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
    return { success: false, error: "Invalid verification link" };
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
      error: "Verification link is invalid or has expired",
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ emailVerified: new Date() })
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
    return { success: false, error: "Enter a valid email address" };
  }

  const email = parsed.data.email.toLowerCase().trim();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let devResetUrl: string | undefined;

  if (user) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${token}`;
    const isDev = !process.env.RESEND_API_KEY;
    if (isDev) devResetUrl = resetUrl;

    try {
      await sendEmail({
        to: email,
        subject: "Reset your Task 4 Cash password",
        html: `
          <p>Hi ${user.name ?? "there"},</p>
          <p><a href="${resetUrl}">Reset Password</a></p>
          <p>This link expires in 1 hour.</p>
        `,
      });
    } catch (err) {
      console.error("Password reset email failed:", err);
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
      error: parsed.error.issues[0]?.message ?? "Invalid input",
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
    return { success: false, error: "Reset link is invalid or has expired" };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, tokenRow.userId));
    await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, tokenRow.id));
  });

  return { success: true };
}
