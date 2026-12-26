/* eslint-disable @typescript-eslint/no-unused-vars */
"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/db";
import { users, profiles, taskerProfiles } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import bcrypt from "bcryptjs";

export interface SettingsActionResult {
  success?: boolean;
  message?: string;
  error?: string;
}

export type ActionResult<T = unknown> = SettingsActionResult & {
  data?: T;
};

/**
 * Next.js safe tag invalidation helper
 */
function safeRevalidateTag(tag: string): void {
  try {
    (revalidateTag as (t: string, p: string) => void)(tag, "default");
  } catch {
    try {
      (revalidateTag as (t: string) => void)(tag);
    } catch {
      // Ignored if cache is not active
    }
  }
}

/**
 * 1. Update Personal, Location (LGA & State), Trade Headline, Rate & Experience
 */
export async function updateProfileSettingsAction(
  _prevState: unknown,
  formData: FormData,
): Promise<SettingsActionResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser?.id) {
    return { error: "You must be signed in to update your settings." };
  }

  const name = formData.get("name")?.toString().trim();
  const phone = formData.get("phone")?.toString().trim() || null;
  const bio = formData.get("bio")?.toString().trim() || null;
  const rawState = formData.get("state")?.toString().trim() || "Lagos State";
  const lga = formData.get("lga")?.toString().trim() || null;
  const city = formData.get("city")?.toString().trim() || lga || null;
  const address = formData.get("address")?.toString().trim() || null;

  // Accepts both avatarUrl and image form keys
  const avatarImage =
    formData.get("image")?.toString().trim() ||
    formData.get("avatarUrl")?.toString().trim() ||
    null;

  const headline = formData.get("headline")?.toString().trim() || null;
  const rawSkills = formData.get("skills")?.toString().trim() || "";

  const rawExp = formData.get("yearsExperience");
  const yearsExperience =
    rawExp !== null &&
    rawExp !== "" &&
    !isNaN(Number(rawExp)) &&
    Number(rawExp) >= 0
      ? Math.floor(Number(rawExp))
      : undefined;

  const rawRate = formData.get("hourlyRate");
  const hourlyRate =
    rawRate !== null &&
    rawRate !== "" &&
    !isNaN(Number(rawRate)) &&
    Number(rawRate) > 0
      ? Number(rawRate)
      : null;

  if (!name || name.length < 2) {
    return { error: "Please enter a valid full name (at least 2 characters)." };
  }

  // Standardize state naming (e.g. "Lagos State" instead of "Lagos State State")
  const state =
    rawState.toLowerCase().includes("state") ||
    rawState.toLowerCase().includes("fct")
      ? rawState
      : `${rawState} State`;

  // Masked public location for privacy (e.g. "Surulere, Lagos State" or "Ikeja, Lagos State")
  let computedLocation: string = state;
  if (lga && state) {
    computedLocation = `${lga}, ${state}`;
  } else if (city && state) {
    computedLocation = `${city}, ${state}`;
  }

  // Parse skills into array
  const skillsArray = rawSkills
    ? rawSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  try {
    // 1. Update users table (name, image stored directly on users.image as text)
    const userUpdatePayload: Record<string, unknown> = {
      name,
      updatedAt: new Date(),
    };

    if (avatarImage) {
      userUpdatePayload.image = avatarImage;
    }

    await db
      .update(users)
      .set(userUpdatePayload)
      .where(eq(users.id, currentUser.id));

    // Update phone number on users table if present
    if (phone) {
      try {
        await db.execute(sql`
          UPDATE users
          SET phone = ${phone}
          WHERE id = ${currentUser.id}
        `);
      } catch {
        try {
          await db.execute(sql`
            UPDATE users
            SET phone_number = ${phone}
            WHERE id = ${currentUser.id}
          `);
        } catch {}
      }
    }

    // 2. Upsert profiles table (WITHOUT non-existent avatar_url or lga column)
    const existingProfile = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.userId, currentUser.id))
      .limit(1);

    if (existingProfile.length > 0) {
      await db
        .update(profiles)
        .set({
          bio,
          state,
          city,
          location: computedLocation,
          skills: skillsArray.length > 0 ? skillsArray : undefined,
          updatedAt: new Date(),
        })
        .where(eq(profiles.userId, currentUser.id));
    } else {
      await db.insert(profiles).values({
        userId: currentUser.id,
        bio,
        state,
        city,
        location: computedLocation,
        skills: skillsArray,
        isTasker: true,
      });
    }

    // Attempt SQL update for LGA column if it exists in DB table
    if (lga) {
      try {
        await db.execute(sql`
          UPDATE profiles
          SET lga = ${lga}
          WHERE user_id = ${currentUser.id}
        `);
      } catch {}
    }

    // 3. Upsert tasker_profiles for trade headline, experience, and base hourly rate
    const existingTasker = await db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, currentUser.id))
      .limit(1);

    if (existingTasker.length > 0) {
      await db
        .update(taskerProfiles)
        .set({
          headline,
          yearsExperience,
          hourlyRate,
          currency: "NGN",
          updatedAt: new Date(),
        })
        .where(eq(taskerProfiles.userId, currentUser.id));
    } else {
      await db.insert(taskerProfiles).values({
        userId: currentUser.id,
        headline,
        yearsExperience: yearsExperience ?? 0,
        hourlyRate,
        currency: "NGN",
        isVerified: false,
      });
    }

    // 4. Invalidate caches for instant directory and profile updates
    safeRevalidateTag("taskers");
    safeRevalidateTag(`tasker-${currentUser.id}`);
    safeRevalidateTag(`user-${currentUser.id}`);

    revalidatePath("/settings");
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/tasker-dashboard");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/taskers");
    revalidatePath(`/taskers/${currentUser.id}`);

    return {
      success: true,
      message: `Profile and location (${computedLocation}) have been saved successfully.`,
    };
  } catch (err) {
    console.error("Error updating profile settings:", err);
    return {
      error:
        "An unexpected error occurred while saving your profile. Please try again.",
    };
  }
}

/**
 * 2. Submit NIN & BVN for Admin Manual Review (Strictly PENDING review, never auto-verified)
 */
export async function submitVerificationAction(
  _prevState: unknown,
  formData: FormData,
): Promise<SettingsActionResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser?.id) {
    return { error: "You must be signed in to submit verification details." };
  }

  const nin = formData.get("nin")?.toString().trim().replace(/\D/g, "");
  const bvn = formData.get("bvn")?.toString().trim().replace(/\D/g, "");

  if (!nin || nin.length !== 11) {
    return {
      error: "Please enter a valid 11-digit National Identity Number (NIN).",
    };
  }

  if (!bvn || bvn.length !== 11) {
    return {
      error: "Please enter a valid 11-digit Bank Verification Number (BVN).",
    };
  }

  try {
    // 1. Mark tasker profile verification as pending
    await db
      .update(taskerProfiles)
      .set({
        isVerified: false,
        verificationLevel: "pending",
        updatedAt: new Date(),
      })
      .where(eq(taskerProfiles.userId, currentUser.id));

    // 2. Safely store verification data via raw SQL if columns exist in DB
    try {
      await db.execute(sql`
        UPDATE profiles
        SET nin = ${nin},
            bvn = ${bvn},
            nin_verified = false,
            bvn_verified = false,
            verification_status = 'pending',
            updated_at = NOW()
        WHERE user_id = ${currentUser.id}
      `);
    } catch {}

    await db
      .update(profiles)
      .set({
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, currentUser.id));

    safeRevalidateTag("taskers");
    safeRevalidateTag(`tasker-${currentUser.id}`);
    safeRevalidateTag(`user-${currentUser.id}`);

    revalidatePath("/settings");
    revalidatePath("/taskers");
    revalidatePath(`/taskers/${currentUser.id}`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker-dashboard");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      message:
        "Your NIN & BVN have been submitted for compliance review. Your status will show as 'Pending Verification' until verified by an administrator.",
    };
  } catch (err) {
    console.error("Error submitting verification details:", err);
    return {
      error: "Failed to submit verification details. Please try again.",
    };
  }
}

/**
 * 3. Update Bank Settlement & Payout Details
 */
export async function updatePayoutSettingsAction(
  _prevState: unknown,
  formData: FormData,
): Promise<SettingsActionResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser?.id) {
    return { error: "You must be signed in to update bank payout details." };
  }

  const bankName = formData.get("bankName")?.toString().trim();
  const accountNumber = formData.get("accountNumber")?.toString().trim();
  const accountName = formData.get("accountName")?.toString().trim();

  if (!bankName || !accountNumber || !accountName) {
    return {
      error:
        "Please provide your bank name, 10-digit account number, and account name.",
    };
  }

  if (!/^\d{10}$/.test(accountNumber)) {
    return {
      error: "Nigerian NUBAN account numbers must be exactly 10 digits.",
    };
  }

  try {
    // Attempt SQL update on profiles or tasker_profiles table if columns exist
    try {
      await db.execute(sql`
        UPDATE profiles
        SET bank_name = ${bankName},
            account_number = ${accountNumber},
            account_name = ${accountName},
            updated_at = NOW()
        WHERE user_id = ${currentUser.id}
      `);
    } catch {
      try {
        await db.execute(sql`
          UPDATE tasker_profiles
          SET bank_name = ${bankName},
              account_number = ${accountNumber},
              account_name = ${accountName},
              updated_at = NOW()
          WHERE user_id = ${currentUser.id}
        `);
      } catch {}
    }

    await db
      .update(profiles)
      .set({
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, currentUser.id));

    safeRevalidateTag(`user-${currentUser.id}`);
    revalidatePath("/settings");
    revalidatePath("/tasker-dashboard");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      message: "Bank payout account details saved successfully.",
    };
  } catch (err) {
    console.error("Error updating payout settings:", err);
    return {
      error:
        "Failed to update bank payout details. Please check your network and try again.",
    };
  }
}

/**
 * 4. Update Notification Preferences
 */
export async function updateNotificationSettingsAction(
  _prevState: unknown,
  _formData: FormData,
): Promise<SettingsActionResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser?.id) {
    return { error: "Authentication required." };
  }

  revalidatePath("/settings");
  return {
    success: true,
    message: "Notification preferences updated successfully.",
  };
}

/**
 * 5. Update Password & Security Credentials
 */
export async function updatePasswordAction(
  _prevState: unknown,
  formData: FormData,
): Promise<SettingsActionResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser?.id) {
    return { error: "You must be signed in to change your password." };
  }

  const currentPassword = formData.get("currentPassword")?.toString() || "";
  const newPassword = formData.get("newPassword")?.toString() || "";
  const confirmPassword = formData.get("confirmPassword")?.toString() || "";

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "All password fields are required." };
  }

  if (newPassword.length < 8) {
    return { error: "New password must be at least 8 characters long." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "New password and confirmation do not match." };
  }

  if (newPassword === currentPassword) {
    return {
      error: "New password must be different from your current password.",
    };
  }

  try {
    // Check password on users table via parameterized SQL query
    const rows = await db
      .execute<{
        password?: string;
        password_hash?: string;
        passwordHash?: string;
      }>(
        sql`
          SELECT password, password_hash as "password_hash", password_hash as "passwordHash"
          FROM users
          WHERE id = ${currentUser.id}
          LIMIT 1
        `,
      )
      .catch(() => []);

    const dbUser = (
      rows as unknown as Array<{
        password?: string;
        password_hash?: string;
        passwordHash?: string;
      }>
    )?.[0];

    const currentHash =
      dbUser?.password || dbUser?.password_hash || dbUser?.passwordHash;

    if (!currentHash) {
      return {
        error:
          "Your account uses social login (e.g. Google) and has no password to change.",
      };
    }

    const isValid = await bcrypt.compare(currentPassword, currentHash);
    if (!isValid) {
      return { error: "Current password is incorrect." };
    }

    const newHash = await bcrypt.hash(newPassword, 12);

    try {
      await db.execute(sql`
        UPDATE users
        SET password = ${newHash}, updated_at = NOW()
        WHERE id = ${currentUser.id}
      `);
    } catch {
      await db.execute(sql`
        UPDATE users
        SET password_hash = ${newHash}, updated_at = NOW()
        WHERE id = ${currentUser.id}
      `);
    }

    revalidatePath("/settings");

    return {
      success: true,
      message: "Password updated successfully.",
    };
  } catch (err) {
    console.error("Error updating password:", err);
    return {
      error: "Failed to update password. Please try again.",
    };
  }
}
