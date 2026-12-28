// src/app/(tasker)/profile/verification/page.tsx
import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { profiles, taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NinVerificationCard } from "@/components/verification/nin-verification-card";

export const metadata: Metadata = {
  title: "Identity & Trust Verification | Task 4 Cash",
  description: "Verify your NIN and payout account to earn the Verified Tasker badge.",
};

function VerificationSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-28 animate-pulse">
      <div className="h-6 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="h-12 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-96 w-full rounded-3xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
    </div>
  );
}

async function VerificationContent() {
  const user = await getCurrentUser();

  if (!user?.id) {
    redirect("/login");
  }

  // Safe parallel queries with error catch to guarantee the page always renders
  const [profileResult, taskerResult] = await Promise.all([
    db
      .select({
        city: profiles.city,
      })
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1)
      .catch(() => []),
    db
      .select({
        headline: taskerProfiles.headline,
        isVerified: taskerProfiles.isVerified,
      })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1)
      .catch(() => []),
  ]);

  const profileData = profileResult?.[0];
  const taskerData = taskerResult?.[0];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-28">
      <NinVerificationCard
        user={{
          id: user.id,
          name: user.name || "Tasker",
          email: user.email || "",
          avatarUrl: user.image || null,
        }}
        isVerified={Boolean(taskerData?.isVerified)}
        initialCategory={taskerData?.headline || ""}
        initialLga={profileData?.city || "Ikeja"}
      />
    </div>
  );
}

export default function VerificationPage() {
  return (
    <Suspense fallback={<VerificationSkeleton />}>
      <VerificationContent />
    </Suspense>
  );
}