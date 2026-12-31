// src/app/(customer)/profile/page.tsx

import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  profiles,
  taskerProfiles,
  userVerifications,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { NinVerificationCard } from "@/components/tasker/nin-verification-modal";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile & Verification | Solis Escrow",
  description:
    "Manage your profile details, profile picture, NIN verification, and verified tasker trade skills.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Zero-CLS structural skeleton mirroring ProfileEditor and NinVerificationCard 1:1
 */
function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-4 sm:space-y-6 animate-pulse"
    >
      <span className="sr-only">Loading profile and verification details...</span>

      {/* Header Profile Card Skeleton */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
          <div className="h-24 w-24 shrink-0 rounded-2xl bg-slate-200 dark:bg-slate-800 sm:h-28 sm:w-28 sm:rounded-3xl" />
          <div className="w-full space-y-3 text-center sm:text-left">
            <div className="mx-auto h-6 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 sm:mx-0" />
            <div className="mx-auto h-4 w-full max-w-md rounded bg-slate-100 dark:bg-slate-800/60 sm:mx-0" />
            <div className="mx-auto h-11 w-36 rounded-xl bg-slate-200 dark:bg-slate-800 sm:mx-0" />
          </div>
        </div>
      </div>

      {/* Profile Form Card Skeleton */}
      <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
        <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800/60 sm:col-span-2" />
        </div>
        <div className="h-11 w-full max-w-xs rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* NIN Verification Card Skeleton */}
      <div className="h-48 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6" />
    </div>
  );
}

async function ProfileContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
  }

  // Concurrently fetch all profile facets to eliminate waterfall latency
  const [
    [dbUser],
    [profile],
    [taskerProf],
    verifications,
  ] = await Promise.all([
    db.select().from(users).where(eq(users.id, user.id)).limit(1),
    db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1),
    db.select().from(taskerProfiles).where(eq(taskerProfiles.userId, user.id)).limit(1),
    db.select().from(userVerifications).where(eq(userVerifications.userId, user.id)),
  ]);

  const isNinVerified = verifications.some(
    (v) => v.documentType === "NIN" && v.status === "approved",
  );
  const isTaskerVerified = Boolean(
    taskerProf?.isVerified || isNinVerified,
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* ── PROFILE EDITOR (PHOTO UPLOAD & GENERAL PREFERENCES) ── */}
      <ProfileEditor
        user={{
          id: user.id,
          name: dbUser?.name || user.name || "",
          email: dbUser?.email || user.email || "",
          image: dbUser?.image || user.image || null,
          phoneNumber: dbUser?.phone || null,
        }}
        profile={{
          bio: profile?.bio ?? null,
          location: profile?.location ?? null,
          avatarUrl: dbUser?.image || user.image || null,
        }}
        taskerProfile={taskerProf || null}
        isNinVerified={isNinVerified}
      />

      {/* ── NIN IDENTITY VERIFICATION SECTION ANCHOR ── */}
      <section
        id="verification"
        aria-labelledby="verification-heading"
        className="scroll-mt-20 pt-2 sm:pt-4"
      >
        <h2 id="verification-heading" className="sr-only">
          National Identity (NIN) Verification
        </h2>
        <NinVerificationCard
          user={{
            id: user.id,
            name: dbUser?.name || user.name || "User",
            email: dbUser?.email || user.email || "",
            avatarUrl: dbUser?.image || user.image || null,
          }}
          isVerified={isTaskerVerified}
          initialCategory={taskerProf?.categories?.[0] || ""}
          initialLga={profile?.location?.replace(", Lagos", "") || ""}
        />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6">
      {/* ── TOP BREADCRUMB & HEADER ── */}
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 transition-colors hover:text-emerald-600 active:scale-[0.98] dark:text-slate-400 dark:hover:text-emerald-400"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </nav>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl lg:text-3xl">
              Profile &amp; Account Verification
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>NIN Secured</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
            Manage your personal avatar, contact details, trade credentials, and
            government National Identification Number (NIN) verification.
          </p>
        </div>
      </header>

      {/* ── ASYNC PROFILE WORKSPACE STREAM ── */}
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}