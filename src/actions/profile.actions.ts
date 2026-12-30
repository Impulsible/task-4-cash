"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { users, profiles, taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { validatePreEscrowContent } from "@/lib/security/anti-circumvention";

/**
 * Updates the user's profile photo in users table and ensures a profile record exists.
 */
export async function updateProfilePhotoAction(avatarUrl: string) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Please sign in to update your photo." };
    }

    if (!avatarUrl || typeof avatarUrl !== "string") {
      return { success: false, error: "Invalid image provided." };
    }

    await db.transaction(async (tx) => {
      // 1. Update user record
      await tx
        .update(users)
        .set({
          image: avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // 2. Ensure profile record exists
      const [existingProfile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.userId, user.id))
        .limit(1);

      if (existingProfile) {
        await tx
          .update(profiles)
          .set({ updatedAt: new Date() })
          .where(eq(profiles.userId, user.id));
      } else {
        await tx.insert(profiles).values({
          userId: user.id,
          bio: "",
          city: "Ikeja",
          state: "Lagos",
        });
      }
    });

    revalidatePath(`/taskers/${user.id}`);
    revalidatePath(`/tasker/${user.id}`);
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return { success: true };
  } catch (error) {
    console.error("Failed to update profile photo:", error);
    return { success: false, error: "Failed to upload photo. Please try again." };
  }
}

/**
 * Updates personal and tasker trade profile details with anti-circumvention protection.
 */
export async function updateProfileDetailsAction(formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Unauthorized. Please sign in." };
    }

    const name = String(formData.get("name") || "").trim();
    const phoneNumber = String(formData.get("phoneNumber") || "").trim();
    const lga = String(formData.get("lga") || "Ikeja").trim();
    const bio = String(formData.get("bio") || "").trim();
    const headline = String(formData.get("headline") || "").trim();
    const hourlyRate = Number(formData.get("hourlyRate")) || 0;
    const yearsExperience = Number(formData.get("yearsExperience")) || 1;

    if (!name) {
      return { success: false, error: "Full name is required." };
    }

    // ANTI-CIRCUMVENTION VALIDATION: Block phone numbers, emails, and off-platform keywords in public bio & headline
    const contentCheck = validatePreEscrowContent(bio, headline, name);
    if (!contentCheck.isValid) {
      return {
        success: false,
        error: contentCheck.errorMessage || "Profile details cannot include direct phone numbers, email addresses, or off-platform payment terms.",
      };
    }

    await db.transaction(async (tx) => {
      // 1. Update users table (Private telephone stored securely for platform verification)
      await tx
        .update(users)
        .set({
          name,
          phone: phoneNumber || null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // 2. Upsert profiles table
      const [existingProfile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.userId, user.id))
        .limit(1);

      if (existingProfile) {
        await tx
          .update(profiles)
          .set({
            bio: bio || null,
            city: lga,
            state: "Lagos",
            updatedAt: new Date(),
          })
          .where(eq(profiles.userId, user.id));
      } else {
        await tx.insert(profiles).values({
          userId: user.id,
          bio: bio || null,
          city: lga,
          state: "Lagos",
        });
      }

      // 3. Upsert taskerProfiles table
      const [existingTasker] = await tx
        .select({ id: taskerProfiles.id })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, user.id))
        .limit(1);

      if (existingTasker) {
        await tx
          .update(taskerProfiles)
          .set({
            headline: headline || null,
            hourlyRate,
            yearsExperience,
            updatedAt: new Date(),
          })
          .where(eq(taskerProfiles.userId, user.id));
      } else {
        await tx.insert(taskerProfiles).values({
          userId: user.id,
          headline: headline || null,
          hourlyRate,
          yearsExperience,
        });
      }
    });

    revalidatePath(`/taskers/${user.id}`);
    revalidatePath(`/tasker/${user.id}`);
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return { success: true };
  } catch (error) {
    console.error("Failed to update profile details:", error);
    return { success: false, error: "Failed to save profile. Please try again." };
  }
}