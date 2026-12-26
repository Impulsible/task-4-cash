"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { users, profiles, taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";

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

    // 1. Update user record
    await db
      .update(users)
      .set({
        image: avatarUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // 2. Ensure profile record exists
    const [existingProfile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    if (existingProfile) {
      await db
        .update(profiles)
        .set({
          updatedAt: new Date(),
        })
        .where(eq(profiles.userId, user.id));
    } else {
      await db.insert(profiles).values({
        userId: user.id,
        bio: "",
        location: "Lagos, Nigeria",
      });
    }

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
 * Updates personal and trade profile details.
 */
export async function updateProfileDetailsAction(formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const name = String(formData.get("name") || "").trim();
    const phoneNumber = String(formData.get("phoneNumber") || "").trim();
    const lga = String(formData.get("lga") || "Ikeja").trim();
    const bio = String(formData.get("bio") || "").trim();
    const headline = String(formData.get("headline") || "").trim();
    const category = String(formData.get("category") || "").trim();

    if (!name) {
      return { success: false, error: "Full name is required." };
    }

    const locationString = `${lga}, Lagos`;

    // 1. Update users table (using schema column 'phone')
    await db
      .update(users)
      .set({
        name,
        phone: phoneNumber || null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // 2. Update profiles table
    const [existingProfile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    if (existingProfile) {
      await db
        .update(profiles)
        .set({
          bio,
          location: locationString,
          updatedAt: new Date(),
        })
        .where(eq(profiles.userId, user.id));
    } else {
      await db.insert(profiles).values({
        userId: user.id,
        bio,
        location: locationString,
      });
    }

    // 3. Update taskerProfiles if exists (headline and categories)
    const [existingTasker] = await db
      .select()
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1);

    if (existingTasker) {
      await db
        .update(taskerProfiles)
        .set({
          headline: headline || existingTasker.headline,
          categories: category ? [category] : existingTasker.categories,
          updatedAt: new Date(),
        })
        .where(eq(taskerProfiles.userId, user.id));
    }

    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return { success: true };
  } catch (error) {
    console.error("Failed to update profile details:", error);
    return { success: false, error: "Failed to save profile. Please try again." };
  }
}