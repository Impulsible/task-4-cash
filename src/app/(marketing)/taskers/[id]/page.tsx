import * as React from "react";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { db } from "@/db";
import { users, profiles, taskerProfiles, reviews } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  ShieldCheck,
  ShieldAlert,
  Star,
  MapPin,
  CheckCircle2,
  Lock,
  Clock,
  ExternalLink,
  MessageSquare,
  PlusCircle,
  ChevronRight,
  Calendar,
} from "lucide-react";
import { TaskerShareButton } from "@/components/shared/tasker-share-button";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PortfolioItem {
  title?: string;
  description?: string;
  url?: string;
  image?: string;
}

function parseSkills(skills: unknown): string[] {
  if (Array.isArray(skills)) {
    return skills.filter(
      (s): s is string => typeof s === "string" && s.trim().length > 0,
    );
  }
  if (typeof skills === "string") {
    try {
      const parsed = JSON.parse(skills);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (s): s is string => typeof s === "string" && s.trim().length > 0,
        );
      }
    } catch {
      return skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

async function getTaskerProfile(id: string) {
  if (!id || !UUID_REGEX.test(id)) {
    return null;
  }

  try {
    const [row] = await db
      .select({
        userId: users.id,
        name: users.name,
        image: users.image,
        createdAt: users.createdAt,
        bio: profiles.bio,
        city: profiles.city,
        state: profiles.state,
        skills: profiles.skills,
        portfolio: profiles.portfolio,
        averageRating: profiles.averageRating,
        totalReviews: profiles.totalReviews,
        completedTasksCount: profiles.completedTasksCount,
        headline: taskerProfiles.headline,
        hourlyRate: taskerProfiles.hourlyRate,
        currency: taskerProfiles.currency,
        languages: taskerProfiles.languages,
        yearsExperience: taskerProfiles.yearsExperience,
        isVerified: taskerProfiles.isVerified,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .leftJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
      .where(eq(users.id, id))
      .limit(1);

    return row ?? null;
  } catch (err) {
    console.error(`Error querying tasker profile [${id}]:`, err);
    return null;
  }
}

async function getTaskerReviews(id: string) {
  if (!id || !UUID_REGEX.test(id)) {
    return [];
  }

  try {
    return await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        authorName: users.name,
        authorImage: users.image,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.authorId, users.id))
      .where(eq(reviews.targetId, id))
      .orderBy(desc(reviews.createdAt))
      .limit(10);
  } catch (err) {
    console.error(`Error querying tasker reviews [${id}]:`, err);
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const row = await getTaskerProfile(id);

  if (!row) {
    return {
      title: "Tasker Profile | Task 4 Cash",
      description:
        "Hire vetted local taskers with escrow protection on Task 4 Cash.",
    };
  }

  const displayName = row.name || "Tasker";
  const headline =
    row.headline || (row.isVerified ? "Verified Tasker on Task 4 Cash" : "Tasker on Task 4 Cash");
  const completedText = row.completedTasksCount
    ? `${row.completedTasksCount} jobs completed. `
    : "";
  const ratingText =
    row.totalReviews && Number(row.totalReviews) > 0
      ? `Rated ${Number(row.averageRating).toFixed(1)}/5 (${row.totalReviews} reviews). `
      : "";

  return {
    title: `${displayName} — ${headline} | Task 4 Cash`,
    description: `Hire ${displayName} in ${row.city || row.state || "Nigeria"}. ${completedText}${ratingText}100% Escrow Protected.`,
    openGraph: {
      title: `${displayName} — ${headline} | Task 4 Cash`,
      description: `Hire ${displayName} on Task 4 Cash with secure escrow protection.`,
      images: row.image ? [{ url: row.image, alt: displayName }] : [],
    },
  };
}

async function TaskerContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const row = await getTaskerProfile(id);
  if (!row) notFound();

  const recentReviews = await getTaskerReviews(id);

  const displayName = row.name?.trim() || "Tasker";
  const avatarUrl = row.image || null;
  const isVerified = Boolean(row.isVerified);

  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "TK";

  const totalReviewsCount = Number(row.totalReviews) || 0;
  const hasRealReviews = totalReviewsCount > 0 && recentReviews.length > 0;
  const numericRating = hasRealReviews ? Number(row.averageRating) || 0 : 0;
  const completedTasks = Number(row.completedTasksCount) || 0;

  // Real criteria for Tasker Pro: Identity verified + >= 10 tasks + >= 4.8 rating
  const isTaskerPro = isVerified && completedTasks >= 10 && numericRating >= 4.8;

  // Honest experience & tier computation
  const experienceDisplay = (() => {
    if (row.yearsExperience && Number(row.yearsExperience) > 0) {
      const yrs = Number(row.yearsExperience);
      return `${yrs} yr${yrs === 1 ? "" : "s"}`;
    }
    if (isTaskerPro) return "Tasker Pro";
    if (completedTasks >= 5) return "Experienced";
    if (completedTasks > 0) return "Active Tasker";
    return "New Tasker";
  })();

  const locationParts = [row.city?.trim(), row.state?.trim()].filter(Boolean);
  const locationLabel =
    locationParts.length > 0 ? locationParts.join(", ") : "Nigeria";

  const skillList: string[] = parseSkills(row.skills);
  const portfolioList: PortfolioItem[] = Array.isArray(row.portfolio)
    ? (row.portfolio as PortfolioItem[])
    : [];
  const languageList: string[] = Array.isArray(row.languages)
    ? (row.languages as string[])
    : [];

  const rawRateNum = Number(row.hourlyRate);
  const formattedRate =
    rawRateNum > 0 ? `From ₦${rawRateNum.toLocaleString()}` : "Custom Quote";

  const memberSince = row.createdAt
    ? new Date(row.createdAt).toLocaleDateString("en-NG", {
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left Column (8 cols): Main Profile Details */}
      <div className="space-y-6 lg:col-span-8">
        {/* Main Identity Card */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="relative">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 font-heading text-2xl font-black text-slate-700 shadow-md dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {avatarUrl ? (
                    <Image
                      src={avatarUrl}
                      alt={displayName}
                      width={80}
                      height={80}
                      className="h-full w-full object-cover"
                      priority
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                {/* Avatar Badge */}
                {isVerified ? (
                  <span
                    title="NIN & BVN Verified by Admin"
                    className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white ring-4 ring-white dark:ring-slate-900"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <span
                    title="Identity Verification Pending"
                    className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white ring-4 ring-white dark:ring-slate-900"
                  >
                    <Clock className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
                    {displayName}
                  </h1>

                  {/* Status Pill */}
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      <span>NIN &amp; BVN Verified</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                      <span>Identity Verification Pending</span>
                    </span>
                  )}
                </div>

                {row.headline && (
                  <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {row.headline}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  {locationLabel && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>{locationLabel}</span>
                    </div>
                  )}
                  {memberSince && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Member since {memberSince}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Share Profile Button */}
            <div className="self-end sm:self-start">
              <TaskerShareButton name={displayName} headline={row.headline} />
            </div>
          </div>

          {/* Quick Metrics Ribbon */}
          <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-4 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="text-center sm:text-left">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Rating
              </span>
              <div className="mt-1 flex items-center justify-center gap-1 text-base font-black text-slate-900 sm:justify-start dark:text-white">
                {hasRealReviews ? (
                  <>
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span>{numericRating.toFixed(1)}</span>
                    <span className="text-xs font-normal text-slate-400">
                      ({totalReviewsCount})
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">
                    No reviews yet
                  </span>
                )}
              </div>
            </div>

            <div className="text-center sm:text-left">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Completed Tasks
              </span>
              <p className="mt-1 text-base font-black text-slate-900 dark:text-white">
                {completedTasks}
              </p>
            </div>

            {/* Dynamically Computed Experience / Level */}
            <div className="text-center sm:text-left">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Experience
              </span>
              <p className="mt-1 text-base font-black text-slate-900 dark:text-white">
                {experienceDisplay}
              </p>
            </div>

            <div className="text-center sm:text-left">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Starting Rate
              </span>
              <p className="mt-1 text-base font-black text-emerald-700 dark:text-emerald-400">
                {formattedRate}
              </p>
            </div>
          </div>

          {/* Trust Notice for Unverified Profiles */}
          {!isVerified && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="text-xs text-amber-900 dark:text-amber-200">
                  <span className="font-bold">Identity Verification in Progress: </span>
                  This tasker&apos;s NIN/BVN documents are undergoing administrative review. Your booking is always protected under the 
                  <strong className="text-emerald-700 dark:text-emerald-400"> Task 4 Cash Escrow Guarantee</strong>—funds are only released after you inspect and approve the job.
                </div>
              </div>
            </div>
          )}

          {/* About / Bio */}
          {row.bio ? (
            <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                About Tasker
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {row.bio}
              </p>
            </div>
          ) : (
            <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                About Tasker
              </h2>
              <p className="mt-2 text-xs italic text-slate-400">
                This tasker has not added a detailed bio yet.
              </p>
            </div>
          )}

          {/* Trade Skills */}
          {skillList.length > 0 && (
            <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Skills &amp; Specialties
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {skillList.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Languages */}
          {languageList.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Languages Spoken
              </h2>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                {languageList.join(", ")}
              </div>
            </div>
          )}

          {/* Portfolio Projects */}
          {portfolioList.length > 0 && (
            <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Portfolio &amp; Completed Projects
              </h2>
              <div className="mt-3 space-y-3">
                {portfolioList.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title || "Completed Job"}
                      </h3>
                      {item.description && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {item.description}
                        </p>
                      )}
                    </div>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        <span>View Proof</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Customer Reviews Section */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Client Reviews
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {hasRealReviews
                  ? "Verified customer feedback from completed tasks"
                  : "No reviews submitted yet"}
              </p>
            </div>

            {hasRealReviews && (
              <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span>{numericRating.toFixed(1)} / 5.0</span>
              </div>
            )}
          </div>

          {hasRealReviews ? (
            <div className="mt-6 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
              {recentReviews.map((r) => (
                <div key={r.id} className="pt-4 first:pt-0 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        {(r.authorName || "C").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {r.authorName || "Verified Client"}
                        </p>
                        <div className="flex text-amber-400">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3 w-3 ${
                                idx < r.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-slate-200 dark:text-slate-700"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {r.createdAt && (
                      <span className="text-[11px] text-slate-400">
                        {new Date(r.createdAt).toLocaleDateString("en-NG", {
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    )}
                  </div>

                  {r.comment && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 italic">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
              <MessageSquare className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                No public reviews yet. Be the first to hire {displayName} and leave a review.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Column (4 cols): Sticky Hire Panel & Dynamic Credentials */}
      <aside className="space-y-6 lg:col-span-4">
        <div className="sticky top-24 space-y-6">
          {/* Booking Action Card */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Starting Price
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  {formattedRate}
                </span>
              </div>

              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Escrow Protected
              </span>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 space-y-2.5">
              <Link
                href={`/post-task?tasker=${row.userId}`}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Hire {displayName.split(" ")[0]}</span>
              </Link>

              <Link
                href={`/post-task?tasker=${row.userId}&intent=quote`}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Request Custom Quote</span>
              </Link>
            </div>

            {/* Escrow Guarantee Highlight */}
            <div className="mt-5 rounded-2xl bg-emerald-50/70 p-4 text-xs dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40">
              <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Escrow Guarantee</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
                Your funds are held securely in escrow. Payment is only released to {displayName.split(" ")[0]} after you review and approve the finished job.
              </p>
            </div>
          </div>

          {/* DYNAMIC Trust & Security Credentials Card */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Trust &amp; Credentials
              </h3>
              {isVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  {isTaskerPro ? "Tasker Pro" : "Verified Tasker"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Clock className="h-3 w-3" />
                  Unverified
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              {/* DYNAMIC: NIN / BVN check status */}
              {isVerified ? (
                <div className="flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      NIN &amp; BVN Cleared
                    </span>
                    <span className="block text-[10px] text-emerald-700 dark:text-emerald-400">
                      Vetted by Task 4 Cash compliance
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 text-xs">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      ID Verification Pending
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      Awaiting compliance clearance
                    </span>
                  </div>
                </div>
              )}

              {/* Service Territory Location */}
              <div className="flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {locationLabel}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    Active Service Territory
                  </span>
                </div>
              </div>

              {/* 100% Escrow Protection Guarantee */}
              <div className="flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    100% Escrow Payment Safety
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    Protected against unfulfilled work
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function TaskerSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 animate-pulse">
      <div className="space-y-6 lg:col-span-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 rounded-3xl bg-slate-100 dark:bg-slate-800" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-1/3 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-4 w-1/2 rounded bg-slate-50 dark:bg-slate-800/60" />
            </div>
          </div>
          <div className="mt-6 h-20 rounded-2xl bg-slate-50 dark:bg-slate-800/40" />
          <div className="mt-6 h-24 rounded-2xl bg-slate-50 dark:bg-slate-800/40" />
        </div>
      </div>
      <div className="lg:col-span-4">
        <div className="h-64 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900" />
      </div>
    </div>
  );
}

export default function TaskerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen bg-slate-50/50 py-8 sm:py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-1.5 text-xs font-semibold text-slate-500"
        >
          <Link href="/" className="hover:text-slate-900 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <Link
            href="/taskers"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Taskers
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-white" aria-current="page">
            Profile
          </span>
        </nav>

        <Suspense fallback={<TaskerSkeleton />}>
          <TaskerContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}