/* eslint-disable @typescript-eslint/no-unused-vars */
import { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import {
  users,
  profiles,
  taskerProfiles,
  userVerifications,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { NinVerificationCard } from "@/components/tasker/nin-verification-modal";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "My Profile & Verification | Task4Cash Lagos",
  description:
    "Manage your Lagos profile details, compulsory profile picture, NIN verification, and artisan trade skills.",
};

async function ProfileContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?redirect=/profile");
  }

  // 1. Fetch user data
  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1);

  const [taskerProf] = await db
    .select()
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, user.id))
    .limit(1);

  const verifications = await db
    .select()
    .from(userVerifications)
    .where(eq(userVerifications.userId, user.id));

  const isNinVerified = verifications.some(
    (v) => v.documentType === "NIN" && v.status === "approved",
  );
  const isBvnVerified = verifications.some(
    (v) => v.documentType === "BVN" && v.status === "approved",
  );
  const isTaskerVerified = Boolean(
    taskerProf?.isVerified || (isNinVerified && isBvnVerified),
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Profile Editor (Compulsory Photo Upload + Form) */}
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
        isBvnVerified={isBvnVerified}
      />

      {/* NIN & BVN Verification Section Anchor */}
      <section id="verification" className="pt-2 sm:pt-4 scroll-mt-20">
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

function ProfileSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6 animate-pulse" aria-hidden="true">
      {/* Header Card Skeleton */}
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
          <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="space-y-3 w-full text-center sm:text-left">
            <div className="h-6 w-48 mx-auto sm:mx-0 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full max-w-md mx-auto sm:mx-0 rounded bg-slate-100 dark:bg-slate-800/60" />
            <div className="h-9 w-36 mx-auto sm:mx-0 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>

      {/* Form Card Skeleton */}
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/60 sm:col-span-2" />
        </div>
      </div>

      {/* Verification Card Skeleton */}
      <div className="h-48 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900" />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <main className="w-full min-h-screen bg-slate-50/60 dark:bg-slate-950 py-4 sm:py-6 lg:py-8">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
        {/* Top Breadcrumb & Heading */}
        <div className="flex flex-col gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors w-fit py-1 -ml-1 pr-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Profile & Account Verification
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Manage your personal headshot, Lagos trade credentials, and official government NIN verification.
            </p>
          </div>
        </div>

        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}