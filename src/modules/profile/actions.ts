"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { users, profiles, taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { validatePreEscrowContent } from "@/lib/security/anti-circumvention";

export type PortfolioMediaType = "image" | "video" | "document";

export interface UpdateBasicProfileInput {
  name: string;
  headline: string;
  bio: string;
  city: string;
  state: string;
  hourlyRate: number;
  yearsExperience?: number;
  languages?: string[];
}

export interface PortfolioInputItem {
  title: string;
  url?: string;
  description?: string;
  image?: string;
  mediaType?: PortfolioMediaType;
  attachmentUrl?: string;
  dateCompleted?: string;
}

/**
 * Helper to infer media category if not explicitly provided
 */
function inferMediaType(
  url?: string,
  explicitType?: PortfolioMediaType,
): PortfolioMediaType {
  if (explicitType && ["image", "video", "document"].includes(explicitType)) {
    return explicitType;
  }
  if (!url) return "image";

  const lower = url.toLowerCase();
  if (
    lower.includes("youtube.com") ||
    lower.includes("youtu.be") ||
    lower.includes("vimeo.com") ||
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".mov")
  ) {
    return "video";
  }

  if (
    lower.endsWith(".pdf") ||
    lower.endsWith(".doc") ||
    lower.endsWith(".docx") ||
    lower.endsWith(".txt")
  ) {
    return "document";
  }

  return "image";
}

/**
 * Updates basic profile and tasker profile details with anti-circumvention gating.
 * Preserves verification status (does not reset isVerified to false on edit).
 */
export async function updateBasicProfileAction(
  formData: UpdateBasicProfileInput,
) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Session expired. Please log in again." };
  }

  const userId = user.id;

  // ANTI-CIRCUMVENTION VALIDATION
  const contentValidation = validatePreEscrowContent(
    formData.name,
    formData.headline,
    formData.bio,
  );
  if (!contentValidation.isValid) {
    return {
      success: false,
      error:
        contentValidation.errorMessage ||
        "Direct contact details (phone, email, social handles) are not permitted on public profiles.",
    };
  }

  const numericRate =
    typeof formData.hourlyRate === "number"
      ? formData.hourlyRate
      : Number(formData.hourlyRate) || 0;

  const numericYears =
    formData.yearsExperience != null
      ? Number(formData.yearsExperience)
      : undefined;

  try {
    await db.transaction(async (tx) => {
      // 1. Update user display name
      if (formData.name?.trim()) {
        await tx
          .update(users)
          .set({ name: formData.name.trim() })
          .where(eq(users.id, userId));
      }

      // 2. Upsert base profile (bio, city, state)
      const [existingProfile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.userId, userId))
        .limit(1);

      if (existingProfile) {
        await tx
          .update(profiles)
          .set({
            bio: formData.bio?.trim() || null,
            city: formData.city?.trim() || null,
            state: formData.state?.trim() || null,
            updatedAt: new Date(),
          })
          .where(eq(profiles.userId, userId));
      } else {
        await tx.insert(profiles).values({
          userId,
          bio: formData.bio?.trim() || null,
          city: formData.city?.trim() || null,
          state: formData.state?.trim() || null,
          updatedAt: new Date(),
        });
      }

      // 3. Upsert tasker profile (headline, hourlyRate, yearsExperience, languages)
      const [existingTasker] = await tx
        .select({ id: taskerProfiles.id })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, userId))
        .limit(1);

      if (existingTasker) {
        await tx
          .update(taskerProfiles)
          .set({
            headline: formData.headline?.trim() || null,
            hourlyRate: numericRate,
            yearsExperience: numericYears,
            languages: formData.languages?.length ? formData.languages : ["English"],
            updatedAt: new Date(),
          })
          .where(eq(taskerProfiles.userId, userId));
      } else {
        await tx.insert(taskerProfiles).values({
          userId,
          headline: formData.headline?.trim() || null,
          hourlyRate: numericRate,
          yearsExperience: numericYears,
          languages: formData.languages?.length ? formData.languages : ["English"],
          isVerified: false,
          updatedAt: new Date(),
        });
      }
    });

    // Revalidate public & private paths
    revalidatePath(`/taskers/${userId}`);
    revalidatePath("/taskers");
    revalidatePath("/profile");
    revalidatePath("/profile/portfolio");
    revalidatePath("/profile/verification");
    revalidatePath("/tasker/profile");
    revalidatePath("/tasker/dashboard");

    return { success: true };
  } catch (err: unknown) {
    console.error("Error updating basic profile:", err);
    return {
      success: false,
      error: "Failed to update profile. Please try again.",
    };
  }
}

/**
 * Updates tasker skills list with deduplication, sanitization, and contact validation.
 */
export async function updateSkillsAction(skills: string[]) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Session expired. Please log in again." };
  }

  const userId = user.id;

  try {
    const cleanedSkills = Array.from(
      new Set(
        skills
          .map((s) => (typeof s === "string" ? s.trim() : ""))
          .filter(Boolean),
      ),
    );

    // Validate that skills do not contain disguised contact numbers
    for (const skill of cleanedSkills) {
      const check = validatePreEscrowContent(skill);
      if (!check.isValid) {
        return {
          success: false,
          error: "Skills cannot contain contact details or external links.",
        };
      }
    }

    // 1. Upsert skills in profiles
    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);

    if (existing) {
      await db
        .update(profiles)
        .set({ skills: cleanedSkills, updatedAt: new Date() })
        .where(eq(profiles.userId, userId));
    } else {
      await db.insert(profiles).values({
        userId,
        skills: cleanedSkills,
        updatedAt: new Date(),
      });
    }

    // 2. Ensure tasker profile row exists without overwriting verification
    const [existingTasker] = await db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, userId))
      .limit(1);

    if (!existingTasker) {
      await db.insert(taskerProfiles).values({
        userId,
        isVerified: false,
        updatedAt: new Date(),
      });
    }

    // 3. Revalidate paths
    revalidatePath(`/taskers/${userId}`);
    revalidatePath("/taskers");
    revalidatePath("/profile");
    revalidatePath("/profile/skills");
    revalidatePath("/tasker/skills");
    revalidatePath("/tasker/dashboard");

    return { success: true, skills: cleanedSkills };
  } catch (err) {
    console.error("Error updating skills:", err);
    return {
      success: false,
      error: "Failed to save trade skills. Please try again.",
    };
  }
}

/**
 * Saves multi-media portfolio items (photos, videos, project docs) with anti-circumvention protection.
 */
export async function updatePortfolioAction(portfolio: PortfolioInputItem[]) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Session expired. Please log in again." };
  }

  const userId = user.id;

  // Sanitize and validate each portfolio item against circumvention
  for (const item of portfolio) {
    const check = validatePreEscrowContent(
      item.title || "",
      item.description || "",
      item.url || "",
      item.attachmentUrl || "",
    );
    if (!check.isValid) {
      return {
        success: false,
        error:
          check.errorMessage ||
          "Portfolio items cannot contain direct phone numbers, email addresses, or off-platform payment links.",
      };
    }
  }

  const formattedPortfolio = portfolio
    .filter(
      (item) =>
        Boolean(item.title?.trim()) ||
        Boolean(item.url?.trim()) ||
        Boolean(item.image?.trim()) ||
        Boolean(item.attachmentUrl?.trim()),
    )
    .map((item) => {
      const targetUrl =
        item.url?.trim() ||
        item.attachmentUrl?.trim() ||
        item.image?.trim() ||
        "";
      const mediaType = inferMediaType(targetUrl, item.mediaType);

      return {
        title: item.title?.trim() || "Completed Job",
        url: targetUrl,
        description: item.description?.trim() || "",
        image: item.image?.trim() || (mediaType === "image" ? targetUrl : ""),
        mediaType,
        attachmentUrl: item.attachmentUrl?.trim() || (mediaType === "document" ? targetUrl : undefined),
        dateCompleted: item.dateCompleted?.trim() || undefined,
      };
    });

  try {
    // 1. Upsert portfolio in base profile
    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);

    if (existing) {
      await db
        .update(profiles)
        .set({ portfolio: formattedPortfolio, updatedAt: new Date() })
        .where(eq(profiles.userId, userId));
    } else {
      await db.insert(profiles).values({
        userId,
        portfolio: formattedPortfolio,
        updatedAt: new Date(),
      });
    }

    // 2. Ensure tasker profile exists
    const [existingTasker] = await db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, userId))
      .limit(1);

    if (!existingTasker) {
      await db.insert(taskerProfiles).values({
        userId,
        isVerified: false,
        updatedAt: new Date(),
      });
    }

    // 3. Revalidate affected pages
    revalidatePath(`/taskers/${userId}`);
    revalidatePath("/taskers");
    revalidatePath("/profile");
    revalidatePath("/profile/portfolio");
    revalidatePath("/tasker/portfolio");
    revalidatePath("/tasker/profile");

    return { success: true };
  } catch (err) {
    console.error("Error updating portfolio:", err);
    return {
      success: false,
      error: "Failed to save portfolio. Please try again.",
    };
  }
}