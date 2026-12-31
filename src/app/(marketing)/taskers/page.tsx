import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/db";
import { profiles, users, taskerProfiles, reviews } from "@/db/schema";
import { eq, isNotNull, inArray, sql } from "drizzle-orm";
import { TaskersDirectoryView } from "@/components/marketing/taskers-directory-view";
import type { TaskerCardProps } from "@/components/shared/tasker-card";

export const metadata: Metadata = {
  title: "Find Verified Taskers in Lagos & Nigeria | Task 4 Cash",
  description:
    "Discover NIN & BVN screened taskers, electricians, plumbers, AC technicians, and cleaners across Lagos, Nigeria. Protected by 100% Escrow Guarantee.",
  openGraph: {
    title: "Find Verified Taskers in Lagos & Nigeria | Task 4 Cash",
    description:
      "Browse top-rated Nigerian trade professionals with verified reviews, transparent rates, and instant escrow booking.",
    url: "https://task4cash.com/taskers",
    type: "website",
    locale: "en_NG",
  },
  alternates: {
    canonical: "/taskers",
  },
};

/**
 * Safely parses skills from diverse database representations.
 */
function parseSkills(skillsData: unknown): string[] {
  if (!skillsData) return [];

  if (Array.isArray(skillsData)) {
    return skillsData
      .map((s) => (typeof s === "string" ? s.trim() : ""))
      .filter((s): s is string => s.length > 0);
  }

  if (typeof skillsData === "string") {
    try {
      const parsed = JSON.parse(skillsData);
      if (Array.isArray(parsed)) {
        return parsed
          .map((s) => (typeof s === "string" ? s.trim() : ""))
          .filter((s): s is string => s.length > 0);
      }
    } catch {
      // Fallback to comma separation
    }

    return skillsData
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return [];
}

async function getTaskers(): Promise<TaskerCardProps[]> {
  try {
    // 1. Fetch Tasker profiles with joined user and profile records
    const rows = await db
      .select({
        userId: users.id,
        taskerProfileId: taskerProfiles.id,
        name: users.name,
        userImage: users.image,
        headline: taskerProfiles.headline,
        bio: profiles.bio,
        city: profiles.city,
        state: profiles.state,
        completedTasksCount: profiles.completedTasksCount,
        skills: profiles.skills,
        isTaskerVerified: taskerProfiles.isVerified,
        hourlyRate: taskerProfiles.hourlyRate,
        currency: taskerProfiles.currency,
        yearsExperience: taskerProfiles.yearsExperience,
      })
      .from(users)
      .innerJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .where(isNotNull(users.name))
      .limit(60);

    if (!rows || rows.length === 0) {
      return [];
    }

    // 2. Collect user IDs & profile IDs to query live reviews
    const targetIds = Array.from(
      new Set(
        rows
          .flatMap((r) => [r.userId, r.taskerProfileId])
          .filter((id): id is string => Boolean(id)),
      ),
    );

    // 3. Aggregate live reviews directly from database
    const reviewStatsMap = new Map<string, { avgRating: number; count: number }>();

    if (targetIds.length > 0) {
      try {
        const reviewRows = await db
          .select({
            targetId: reviews.targetId,
            avgRating: sql<number>`COALESCE(AVG(${reviews.rating})::numeric(2,1), 0.0)::float`,
            reviewCount: sql<number>`COUNT(${reviews.id})::int`,
          })
          .from(reviews)
          .where(inArray(reviews.targetId, targetIds))
          .groupBy(reviews.targetId);

        reviewRows.forEach((r) => {
          if (r.targetId) {
            reviewStatsMap.set(r.targetId, {
              avgRating: Number(r.avgRating) || 0,
              count: Number(r.reviewCount) || 0,
            });
          }
        });
      } catch (err) {
        console.warn("Non-fatal reviews aggregation warning:", err);
      }
    }

    // 4. Map taskers with verified ratings & rates
    const taskers: TaskerCardProps[] = rows.map((row) => {
      const isVerified = Boolean(row.isTaskerVerified);

      const stats =
        reviewStatsMap.get(row.userId) ??
        (row.taskerProfileId ? reviewStatsMap.get(row.taskerProfileId) : undefined);

      const totalReviews = stats?.count ?? 0;
      const rating = totalReviews > 0 ? (stats?.avgRating ?? 0) : 0;

      const rawRate = row.hourlyRate ? Number(row.hourlyRate) : null;
      const hourlyRate = rawRate && !isNaN(rawRate) && rawRate > 0 ? rawRate : null;

      const yearsExp =
        row.yearsExperience !== null && row.yearsExperience !== undefined
          ? Number(row.yearsExperience)
          : null;

      const locationParts = [row.city?.trim(), row.state?.trim()].filter(Boolean);
      const locationString = locationParts.length > 0 ? locationParts.join(", ") : "Lagos, Nigeria";

      return {
        id: row.userId,
        userId: row.userId,
        name: row.name?.trim() || "Tasker",
        headline:
          row.headline?.trim() ||
          (isVerified ? "Verified Trade Professional" : "Professional Tasker"),
        avatarUrl: row.userImage || null,
        avatar: row.userImage || null,
        bio: row.bio || null,
        city: row.city || null,
        state: row.state || "Lagos",
        location: locationString,
        skills: parseSkills(row.skills),
        isVerified,
        rating,
        reviewCount: totalReviews,
        reviewsCount: totalReviews,
        completedTasksCount: Number(row.completedTasksCount) || 0,
        hourlyRate,
        startingRate: hourlyRate,
        yearsExperience: !isNaN(Number(yearsExp)) ? yearsExp : null,
        yearsOfExperience: !isNaN(Number(yearsExp)) ? yearsExp : null,
      };
    });

    // 5. Rank top-rated and verified profiles first (TS18048 safe)
    return taskers.sort((a, b) => {
      const ratingB = b.rating ?? 0;
      const ratingA = a.rating ?? 0;
      if (ratingB !== ratingA) return ratingB - ratingA;

      const reviewsB = b.reviewCount ?? b.reviewsCount ?? 0;
      const reviewsA = a.reviewCount ?? a.reviewsCount ?? 0;
      if (reviewsB !== reviewsA) return reviewsB - reviewsA;

      const tasksB = b.completedTasksCount ?? 0;
      const tasksA = a.completedTasksCount ?? 0;
      return tasksB - tasksA;
    });
  } catch (err) {
    console.error("Failed to load taskers list from database:", err);
    return [];
  }
}

/**
 * Async content component wrapped in Suspense boundary
 */
async function TaskersContent() {
  await connection();
  const taskers = await getTaskers();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Verified Trade Taskers in Lagos & Nigeria",
    description:
      "Directory of verified electricians, plumbers, generator mechanics, and trade technicians in Nigeria.",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: taskers.slice(0, 20).map((t, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Person",
          name: t.name,
          jobTitle: t.headline,
          description: t.bio || t.headline,
          address: {
            "@type": "PostalAddress",
            addressLocality: t.city || "Lagos",
            addressRegion: t.state || "Lagos",
            addressCountry: "NG",
          },
        },
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TaskersDirectoryView initialTaskers={taskers} />
    </>
  );
}

/**
 * 1:1 Skeleton fallback matching layout dimensions
 */
function TaskersSkeleton() {
  return (
    <div className="min-h-dvh bg-slate-50 animate-pulse dark:bg-navy-950">
      {/* Hero Skeleton */}
      <div className="bg-navy-900 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <div className="mx-auto h-7 w-64 rounded-full bg-navy-800" />
          <div className="mx-auto mt-5 h-10 w-96 max-w-full rounded-2xl bg-navy-800" />
          <div className="mx-auto mt-4 h-5 w-80 max-w-full rounded-lg bg-navy-800/60" />
          <div className="mx-auto mt-8 h-12 max-w-2xl rounded-2xl bg-navy-800" />
        </div>
      </div>

      {/* Grid Skeleton */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 h-12 rounded-2xl bg-slate-200 dark:bg-navy-900" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900"
            >
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-navy-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-navy-800" />
                  <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-navy-800" />
                </div>
              </div>
              <div className="mt-6 space-y-2">
                <div className="h-3 w-full rounded bg-slate-100 dark:bg-navy-800" />
                <div className="h-3 w-4/5 rounded bg-slate-100 dark:bg-navy-800" />
              </div>
              <div className="mt-8 flex gap-2">
                <div className="h-7 w-16 rounded-lg bg-slate-100 dark:bg-navy-800" />
                <div className="h-7 w-20 rounded-lg bg-slate-100 dark:bg-navy-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TaskersPage() {
  return (
    <Suspense fallback={<TaskersSkeleton />}>
      <TaskersContent />
    </Suspense>
  );
}