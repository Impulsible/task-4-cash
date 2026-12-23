import { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { profiles, users, taskerProfiles } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { TaskersDirectoryView } from "@/components/marketing/taskers-directory-view";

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

async function getTaskers() {
  "use cache";
  cacheLife("minutes");
  cacheTag("taskers");

  try {
    const rows = await db
      .select({
        userId: users.id,
        name: users.name,
        headline: taskerProfiles.headline,
        bio: profiles.bio,
        city: profiles.city,
        state: profiles.state,
        averageRating: profiles.averageRating,
        totalReviews: profiles.totalReviews,
        completedTasksCount: profiles.completedTasksCount,
        skills: profiles.skills,
        isVerified: taskerProfiles.isVerified,
        hourlyRate: taskerProfiles.hourlyRate,
        currency: taskerProfiles.currency,
        yearsExperience: taskerProfiles.yearsExperience,
      })
      .from(users)
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .innerJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
      .where(and(eq(profiles.isTasker, true)))
      .orderBy(desc(profiles.averageRating), desc(profiles.completedTasksCount))
      .limit(60);

    return rows;
  } catch (err) {
    console.error("Failed to load taskers list from database:", err);
    return [];
  }
}

export default async function TaskersPage() {
  const taskers = await getTaskers();

  return <TaskersDirectoryView initialTaskers={taskers} />;
}