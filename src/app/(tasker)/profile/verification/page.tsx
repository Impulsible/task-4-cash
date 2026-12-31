// src/app/(tasker)/profile/verification/page.tsx
import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect, RedirectType } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { profiles, taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NinVerificationCard } from "@/components/verification/nin-verification-card";
import {
  Home,
  ChevronRight,
  ShieldCheck,
  User,
  Wrench,
  Briefcase,
  BadgeCheck,
  Lock,
  Building2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Identity & Trust Verification (NIN) | Task4Cash Nigeria",
  description:
    "Verify your National Identity Number (NIN) and bank account details to unlock the Verified Artisan badge and boost task awards across Lagos & Nigeria.",
  alternates: {
    canonical: "/profile/verification",
  },
};

/**
 * 1:1 Zero-CLS Loading Skeleton
 */
function VerificationSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading verification status"
      className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-28 animate-pulse"
    >
      {/* Breadcrumb Skeleton */}
      <div className="flex items-center gap-2">
        <div className="h-4 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-4 rounded-md bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-28 rounded-md bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-4 rounded-md bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-32 rounded-md bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* Sub-Navigation Tabs Skeleton */}
      <div className="flex gap-4 border-b border-slate-200 pb-2 dark:border-slate-800">
        <div className="h-8 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-8 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-8 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-8 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* Header Skeleton */}
      <div className="space-y-2 border-b border-slate-200/90 pb-6 dark:border-slate-800">
        <div className="h-8 w-64 sm:w-96 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-full max-w-2xl rounded-lg bg-slate-100 dark:bg-slate-800/60" />
      </div>

      {/* Trust Perks Grid Skeleton */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
        <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
        <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
      </div>

      {/* Verification Card Skeleton */}
      <div className="h-120 w-full rounded-3xl bg-slate-100 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800" />
    </div>
  );
}

async function VerificationContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent("/profile/verification")}`,
      RedirectType.replace,
    );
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
  const isVerified = Boolean(taskerData?.isVerified);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-28">
      {/* 1. Accessible Breadcrumbs Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <li>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-1.5 py-1 text-slate-600 transition-colors hover:text-slate-900 focus:outline-hidden focus-visible:underline dark:text-slate-400 dark:hover:text-white"
            >
              <Home className="h-4 w-4 shrink-0 text-slate-400" />
              <span>Dashboard</span>
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li>
            <Link
              href="/profile"
              className="inline-flex min-h-11 items-center py-1 text-slate-600 transition-colors hover:text-slate-900 focus:outline-hidden focus-visible:underline dark:text-slate-400 dark:hover:text-white"
            >
              Tasker Profile
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li
            aria-current="page"
            className="font-semibold text-slate-900 dark:text-white"
          >
            Identity &amp; NIN Verification
          </li>
        </ol>
      </nav>

      {/* 2. Secondary Tab Navigation Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Tasker profile sub-sections"
          className="flex space-x-2 overflow-x-auto pb-px scrollbar-none"
        >
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <User className="h-4 w-4" />
            <span>Profile Overview</span>
          </Link>
          <Link
            href="/profile/skills"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <Wrench className="h-4 w-4" />
            <span>Trade Skills</span>
          </Link>
          <Link
            href="/profile/portfolio"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <Briefcase className="h-4 w-4" />
            <span>Work Portfolio</span>
          </Link>
          <Link
            href="/profile/verification"
            aria-current="page"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-emerald-600 px-3 py-2.5 text-xs font-black text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Identity &amp; Trust (NIN)</span>
          </Link>
        </nav>
      </div>

      {/* 3. Header & Trust Badge Status Banner */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/90 pb-6 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl lg:text-3xl dark:text-white">
              Identity &amp; Trust Verification
            </h1>
            {isVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Verified Tasker Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Verification Required
              </span>
            )}
          </div>
          <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Confirm your identity using your Nigerian National Identification Number (NIN) or
            Virtual NIN (vNIN). Verified taskers receive top placement in client searches and
            immediate escrow payment clearance.
          </p>
        </div>

        {/* NIMC & NDPA 2023 Trust Seal */}
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:self-start">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-0.5 text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              NDPA 2023 Compliant
            </span>
            <p className="text-slate-500 dark:text-slate-400">
              256-bit encrypted NIMC verification
            </p>
          </div>
        </div>
      </header>

      {/* 4. Verified Tasker Benefits Overview */}
      <section
        aria-label="Verified tasker benefits"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-black text-slate-900 dark:text-white">
              3x Higher Hire Rate
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Lagos &amp; Abuja clients strongly favor verified artisan badges.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-black text-slate-900 dark:text-white">
              Fast-Track Escrow Payouts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Automated milestone disbursement directly to your bank account.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-black text-slate-900 dark:text-white">
              Corporate &amp; Estate Jobs
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Unlock access to gated estates requiring verified personnel.
            </p>
          </div>
        </div>
      </section>

      {/* 5. Interactive NIN Verification Component */}
      <section aria-labelledby="nin-verification-section">
        <h2 id="nin-verification-section" className="sr-only">
          NIN Verification Form and Status
        </h2>
        <NinVerificationCard
          user={{
            id: user.id,
            name: user.name || "Tasker",
            email: user.email || "",
            avatarUrl: user.image || null,
          }}
          isVerified={isVerified}
          initialCategory={taskerData?.headline || ""}
          initialLga={profileData?.city || "Ikeja"}
        />
      </section>

      {/* 6. Regulatory Privacy Guarantee Footer */}
      <footer className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
        <p className="leading-relaxed">
          <strong className="font-semibold text-slate-800 dark:text-slate-200">
            Privacy &amp; Data Protection Notice:
          </strong>{" "}
          Task4Cash does not store your raw 11-digit NIN. Verification is conducted in real-time
          via secure API integration with the National Identity Management Commission (NIMC)
          licensed verification partners in compliance with the Nigeria Data Protection Act (NDPA
          2023). Your credentials are exclusively utilized to confirm your identity and prevent
          fraudulent marketplace activities.
        </p>
      </footer>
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