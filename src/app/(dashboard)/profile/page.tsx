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
import { ArrowLeft } from "lucide-react";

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
    <>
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
      <div id="verification" className="pt-4">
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
      </div>
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 rounded-full bg-slate-200 dark:bg-navy-800" />
          <div className="space-y-2">
            <div className="h-5 w-48 rounded bg-slate-200 dark:bg-navy-800" />
            <div className="h-3.5 w-32 rounded bg-slate-100 dark:bg-navy-800/60" />
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="h-10 rounded-xl bg-slate-100 dark:bg-navy-800/60" />
          <div className="h-10 rounded-xl bg-slate-100 dark:bg-navy-800/60" />
          <div className="h-10 rounded-xl bg-slate-100 dark:bg-navy-800/60 sm:col-span-2" />
        </div>
      </div>
      <div className="h-44 rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900" />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-20">
      {/* Top Breadcrumb & Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-600 mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white">
            Profile & Account Verification
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your personal profile photo, trade info, and bank-grade
            NIN identity verification.
          </p>
        </div>
      </div>

      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}