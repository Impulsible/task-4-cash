import { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { profiles, users, taskerProfiles } from "@/db/schema";
import { eq, desc, or, sql } from "drizzle-orm";
import { TaskersDirectoryView } from "@/components/marketing/taskers-directory-view";
import { TaskerCardProps } from "@/components/shared/tasker-card";

export const instant = false;

export const metadata: Metadata = {
  title: "Find Verified Taskers in Lagos | Task 4 Cash",
  description:
    "Discover NIN & BVN screened artisans, electricians, plumbers, AC technicians, and cleaners across Lagos. Protected by 100% Escrow Vault.",
  openGraph: {
    title: "Find Verified Taskers in Lagos | Task 4 Cash",
    description:
      "Browse top-rated Nigerian trade professionals with verified reviews, clear rates, and instant escrow booking.",
  },
};

// Safe helper to parse skills stored as an array, JSON string, or comma-separated list
function parseSkills(skillsData: unknown): string[] {
  if (!skillsData) return ["Handyman", "General Maintenance"];

  if (Array.isArray(skillsData)) {
    const list = skillsData.map((s) => String(s).trim()).filter(Boolean);
    return list.length > 0 ? list : ["Handyman", "General Maintenance"];
  }

  if (typeof skillsData === "string") {
    try {
      const parsed = JSON.parse(skillsData);
      if (Array.isArray(parsed)) {
        const list = parsed.map((s) => String(s).trim()).filter(Boolean);
        if (list.length > 0) return list;
      }
    } catch {
      // Not a JSON string, fallback to comma separation
    }

    const list = skillsData
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);

    if (list.length > 0) return list;
  }

  return ["Handyman", "General Maintenance"];
}

async function getTaskers(): Promise<TaskerCardProps[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("taskers");

  try {
    const rows = await db
      .select({
        userId: users.id,
        name: users.name,
        userImage: users.image,
        headline: taskerProfiles.headline,
        bio: profiles.bio,
        city: profiles.city,
        lga: sql<string | null>`profiles.lga`,
        state: profiles.state,
        location: profiles.location,
        averageRating: profiles.averageRating,
        totalReviews: profiles.totalReviews,
        completedTasksCount: profiles.completedTasksCount,
        skills: profiles.skills,
        isTaskerVerified: taskerProfiles.isVerified,
        ninVerified: sql<boolean | null>`profiles.nin_verified`,
        verificationStatus: sql<string | null>`profiles.verification_status`,
        hourlyRate: taskerProfiles.hourlyRate,
        currency: taskerProfiles.currency,
        yearsExperience: taskerProfiles.yearsExperience,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .leftJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
      .where(
        or(
          eq(profiles.isTasker, true),
          sql`${taskerProfiles.userId} IS NOT NULL`
        )
      )
      .orderBy(
        desc(profiles.averageRating),
        desc(profiles.completedTasksCount)
      )
      .limit(60);

    if (!rows || rows.length === 0) {
      return [];
    }

    return rows.map((row) => {
      // Gated verification: strictly requires BOTH tasker verification & NIMC NIN approval
      const isFullyVerified = Boolean(row.isTaskerVerified && row.ninVerified);

      const totalReviews =
        typeof row.totalReviews === "number" ? row.totalReviews : 0;

      // Strictly dynamic rating: 0 when no reviews have been awarded yet
      const parsedRating = row.averageRating
        ? parseFloat(String(row.averageRating))
        : 0;
      const rating =
        isNaN(parsedRating) || totalReviews === 0 ? 0 : parsedRating;

      // Exact 1:1 whole Naira rate without division or multiplication
      const rawRate = row.hourlyRate ? Number(row.hourlyRate) : null;
      const hourlyRate = rawRate && !isNaN(rawRate) ? rawRate : null;

      // Resolved dynamic avatar directly from users.image
      const avatarUrl = row.userImage || null;

      // Resolved dynamic years of experience
      const yearsExp =
        typeof row.yearsExperience === "number"
          ? row.yearsExperience
          : row.yearsExperience
            ? Number(row.yearsExperience)
            : null;

      return {
        userId: row.userId,
        id: row.userId,
        name:
          row.name?.trim() || (isFullyVerified ? "Verified Tasker" : "Lagos Tasker"),
        headline:
          row.headline ||
          (isFullyVerified
            ? "Verified Lagos Artisan & Tasker"
            : "Lagos Artisan & Trade Specialist"),
        avatarUrl: avatarUrl,
        avatar: avatarUrl,
        bio: row.bio || null,
        city: row.city || null,
        lga: row.lga || null,
        state: row.state || "Lagos",
        location:
          row.location ||
          (row.lga ? `${row.lga}, ${row.state || "Lagos"}` : null),
        skills: parseSkills(row.skills),
        isVerified: isFullyVerified,
        rating: rating,
        reviewCount: totalReviews,
        completedTasksCount:
          typeof row.completedTasksCount === "number"
            ? row.completedTasksCount
            : 0,
        startingRate: hourlyRate,
        hourlyRate: hourlyRate,
        yearsExperience: yearsExp,
        yearsOfExperience: yearsExp,
      };
    });
  } catch (err) {
    console.error("Failed to load taskers list from database:", err);
    return [];
  }
}

export default async function TaskersPage() {
  const taskers = await getTaskers();

  return <TaskersDirectoryView initialTaskers={taskers} />;
}