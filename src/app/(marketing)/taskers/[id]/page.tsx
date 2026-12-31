import * as React from "react";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { db } from "@/db";
import {
  users,
  profiles,
  taskerProfiles,
  reviews,
  bookings,
  tasks,
} from "@/db/schema";
import { eq, or, and, desc, inArray, sql } from "drizzle-orm";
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
  PhoneCall,
  Award,
} from "lucide-react";
import { TaskerShareButton } from "@/components/shared/tasker-share-button";
import { maskContactInfo as maskMessageContent } from "@/lib/security/anti-circumvention";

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

/**
 * Validates that an external proof URL is not a disguised WhatsApp, Telegram, Instagram, or social handle
 */
function isSafeExternalProofUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase().trim();
  if (
    lower.startsWith("tel:") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("whatsapp:") ||
    lower.includes("wa.me") ||
    lower.includes("whatsapp.com") ||
    lower.includes("t.me") ||
    lower.includes("telegram.me") ||
    lower.includes("instagram.com") ||
    lower.includes("snapchat.com") ||
    lower.includes("snap.com") ||
    lower.includes("facebook.com")
  ) {
    return false;
  }
  return lower.startsWith("http://") || lower.startsWith("https://");
}

async function getTaskerProfile(id: string) {
  if (!id || !UUID_REGEX.test(id)) {
    return null;
  }

  try {
    const [row] = await db
      .select({
        userId: users.id,
        taskerProfileId: taskerProfiles.id,
        name: users.name,
        image: users.image,
        createdAt: users.createdAt,
        bio: profiles.bio,
        city: profiles.city,
        state: profiles.state,
        skills: profiles.skills,
        portfolio: profiles.portfolio,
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
      .where(or(eq(users.id, id), eq(taskerProfiles.id, id)))
      .limit(1);

    return row ?? null;
  } catch (err) {
    console.error(`Error querying tasker profile [${id}]:`, err);
    return null;
  }
}

/**
 * Computes live completed tasks across funded bookings, assigned tasks, and verified reviews
 */
async function getTaskerCompletedTasksCount(
  targetIds: string[],
  fallbackProfileCount: number = 0,
): Promise<number> {
  const validIds = targetIds.filter((tid) => Boolean(tid && UUID_REGEX.test(tid)));
  if (validIds.length === 0) return Number(fallbackProfileCount) || 0;

  let liveBookingsCount = 0;
  let liveTasksCount = 0;
  let reviewCount = 0;

  // 1. Check funded & active/completed bookings
  try {
    const [bookingRow] = await db
      .select({
        count: sql<number>`COUNT(DISTINCT ${bookings.id})::int`,
      })
      .from(bookings)
      .where(
        and(
          inArray(bookings.taskerId, validIds),
          or(
            eq(bookings.status, "confirmed"),
            eq(bookings.status, "in_progress"),
            eq(bookings.status, "submitted"),
            eq(bookings.status, "completed"),
          ),
        ),
      );
    liveBookingsCount = Number(bookingRow?.count) || 0;
  } catch {
    // Graceful fallback
  }

  // 2. Check tasks table for assigned & completed tasks
  try {
    const [taskRow] = await db
      .select({
        count: sql<number>`COUNT(DISTINCT ${tasks.id})::int`,
      })
      .from(tasks)
      .where(
        and(
          inArray(tasks.assignedToId, validIds),
          or(
            eq(tasks.status, "completed"),
            eq(tasks.status, "closed"),
            eq(tasks.status, "in_progress"),
            eq(tasks.status, "assigned"),
          ),
        ),
      );
    liveTasksCount = Number(taskRow?.count) || 0;
  } catch {
    // Graceful fallback
  }

  // 3. Every verified review represents at least 1 completed task
  try {
    const [revRow] = await db
      .select({
        count: sql<number>`COUNT(DISTINCT ${reviews.id})::int`,
      })
      .from(reviews)
      .where(inArray(reviews.targetId, validIds));
    reviewCount = Number(revRow?.count) || 0;
  } catch {
    // Graceful fallback
  }

  return Math.max(
    Number(fallbackProfileCount) || 0,
    liveBookingsCount,
    liveTasksCount,
    reviewCount,
  );
}

async function getTaskerRatingStats(targetIds: string[]) {
  const validIds = targetIds.filter((tid) => Boolean(tid && UUID_REGEX.test(tid)));
  if (validIds.length === 0) return { avgRating: 0, totalReviews: 0 };

  try {
    const [stats] = await db
      .select({
        avgRating: sql<number>`COALESCE(AVG(${reviews.rating})::numeric(2,1), 0.0)::float`,
        totalReviews: sql<number>`COUNT(${reviews.id})::int`,
      })
      .from(reviews)
      .where(inArray(reviews.targetId, validIds));

    return {
      avgRating: Number(stats?.avgRating) || 0,
      totalReviews: Number(stats?.totalReviews) || 0,
    };
  } catch (err) {
    console.warn("Could not aggregate tasker reviews:", err);
    return { avgRating: 0, totalReviews: 0 };
  }
}

async function getTaskerReviews(targetIds: string[]) {
  const validIds = targetIds.filter((tid) => Boolean(tid && UUID_REGEX.test(tid)));
  if (validIds.length === 0) {
    return [];
  }

  const reviewerCol =
    (reviews as unknown as { reviewerId?: typeof reviews.id }).reviewerId ??
    (reviews as unknown as { authorId?: typeof reviews.id }).authorId ??
    reviews.id;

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
      .leftJoin(users, eq(reviewerCol, users.id))
      .where(inArray(reviews.targetId, validIds))
      .orderBy(desc(reviews.createdAt))
      .limit(10);
  } catch (err) {
    console.error(`Error querying tasker reviews [${validIds.join(",")}]:`, err);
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
      title: "Tasker Profile | Task 4 Cash Lagos",
      description:
        "Hire vetted local taskers with escrow protection on Task 4 Cash Lagos.",
    };
  }

  const targetIds = [row.userId, row.taskerProfileId].filter(
    (val): val is string => Boolean(val && UUID_REGEX.test(val)),
  );

  const [stats, completedTasksCount] = await Promise.all([
    getTaskerRatingStats(targetIds),
    getTaskerCompletedTasksCount(targetIds, row.completedTasksCount || 0),
  ]);

  const rawName = row.name?.trim() || "Tasker";
  const rawHeadline = row.headline || "Verified Lagos Tasker";
  const sanitizedHeadline = maskMessageContent(rawHeadline, false);
  const completedText =
    completedTasksCount > 0
      ? `${completedTasksCount} task${completedTasksCount === 1 ? "" : "s"} completed. `
      : "";
  const ratingText =
    stats.totalReviews > 0
      ? `Rated ${stats.avgRating.toFixed(1)}/5 (${stats.totalReviews} review${stats.totalReviews === 1 ? "" : "s"}). `
      : "";

  const locationName = row.city || row.state || "Lagos, Nigeria";

  return {
    title: `${rawName} — ${sanitizedHeadline} | Task 4 Cash`,
    description: `Hire ${rawName} in ${locationName}. ${completedText}${ratingText}100% Escrow Protected.`,
    openGraph: {
      title: `${rawName} — ${sanitizedHeadline} | Task 4 Cash`,
      description: `Hire ${rawName} in ${locationName} with secure milestone escrow protection.`,
      url: `https://task4cash.ng/taskers/${id}`,
      siteName: "Task 4 Cash",
      locale: "en_NG",
      type: "profile",
      images: row.image ? [{ url: row.image, alt: rawName }] : [],
    },
    alternates: {
      canonical: `/taskers/${id}`,
    },
  };
}

async function TaskerContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const row = await getTaskerProfile(id);
  if (!row) notFound();

  const targetIds = [row.userId, row.taskerProfileId].filter(
    (val): val is string => Boolean(val && UUID_REGEX.test(val)),
  );

  const [recentReviews, stats, completedTasks] = await Promise.all([
    getTaskerReviews(targetIds),
    getTaskerRatingStats(targetIds),
    getTaskerCompletedTasksCount(targetIds, row.completedTasksCount || 0),
  ]);

  const displayName = row.name?.trim() || "Tasker";
  const avatarUrl = row.image || null;
  const isVerified = Boolean(row.isVerified);

  // ANTI-CIRCUMVENTION: Mask any direct contact details in bio and headline
  const sanitizedBio = row.bio ? maskMessageContent(row.bio, false) : "";
  const sanitizedHeadline = row.headline
    ? maskMessageContent(row.headline, false)
    : "";

  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "TK";

  const totalReviewsCount = stats.totalReviews;
  const hasRealReviews = totalReviewsCount > 0 && stats.avgRating > 0;
  const numericRating = hasRealReviews ? stats.avgRating : 0;

  const isTaskerPro =
    isVerified && completedTasks >= 10 && numericRating >= 4.8;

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
    locationParts.length > 0 ? locationParts.join(", ") : "Lagos, Nigeria";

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

  // JSON-LD Structured Data for search engines
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: displayName,
      image: avatarUrl ?? undefined,
      description: sanitizedHeadline || sanitizedBio || undefined,
      jobTitle: sanitizedHeadline || "Service Provider",
      address: {
        "@type": "PostalAddress",
        addressLocality: row.city ?? "Lagos",
        addressRegion: row.state ?? "Lagos State",
        addressCountry: "NG",
      },
      ...(hasRealReviews
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: numericRating.toFixed(1),
              reviewCount: totalReviewsCount,
              bestRating: "5",
              worstRating: "1",
            },
          }
        : {}),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column (8 cols): Main Profile Details */}
        <div className="space-y-6 lg:col-span-8">
          {/* Main Identity Card */}
          <section
            aria-labelledby="tasker-identity-heading"
            className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="relative shrink-0">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 font-heading text-2xl font-black text-slate-700 shadow-md dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200">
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

                  {isVerified ? (
                    <span
                      title="NIN & BVN Verified by Admin"
                      className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white ring-4 ring-white dark:ring-slate-900"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span className="sr-only">NIN & BVN Verified</span>
                    </span>
                  ) : (
                    <span
                      title="Identity Verification Pending"
                      className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white ring-4 ring-white dark:ring-slate-900"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span className="sr-only">Verification Pending</span>
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1
                      id="tasker-identity-heading"
                      className="font-heading text-2xl font-black text-slate-900 sm:text-3xl dark:text-white"
                    >
                      {displayName}
                    </h1>

                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        <span>NIN &amp; BVN Verified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                        <span>Identity Verification Pending</span>
                      </span>
                    )}
                  </div>

                  {sanitizedHeadline && (
                    <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                      {sanitizedHeadline}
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

              <div className="self-end sm:self-start">
                <TaskerShareButton
                  name={displayName}
                  headline={sanitizedHeadline}
                />
              </div>
            </div>

            {/* Quick Metrics Ribbon */}
            <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-center sm:text-left">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
                    <span className="text-xs font-medium text-slate-400">
                      No reviews yet
                    </span>
                  )}
                </div>
              </div>

              <div className="text-center sm:text-left">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Completed
                </span>
                <p className="mt-1 text-base font-black text-slate-900 dark:text-white">
                  {completedTasks}
                </p>
              </div>

              <div className="text-center sm:text-left">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Experience
                </span>
                <p className="mt-1 text-base font-black text-slate-900 dark:text-white">
                  {experienceDisplay}
                </p>
              </div>

              <div className="text-center sm:text-left">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Starting Rate
                </span>
                <p className="mt-1 text-base font-black text-emerald-700 dark:text-emerald-400">
                  {formattedRate}
                </p>
              </div>
            </div>

            {!isVerified && (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="text-xs text-amber-900 dark:text-amber-200">
                    <strong className="font-bold">
                      Identity Verification in Progress:{" "}
                    </strong>
                    This tasker&apos;s NIN documents are undergoing
                    administrative review. Your booking is always protected
                    under the{" "}
                    <strong className="text-emerald-800 dark:text-emerald-400">
                      Task 4 Cash 10% Escrow Guarantee
                    </strong>{" "}
                    — funds are held securely and released only after you inspect
                    and approve the job.
                  </div>
                </div>
              </div>
            )}

            {sanitizedBio ? (
              <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  About Tasker
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {sanitizedBio}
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

            {skillList.length > 0 && (
              <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Skills &amp; Specialties
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skillList.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200/80 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{skill}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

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

            {portfolioList.length > 0 && (
              <div className="mt-8 border-t border-slate-100 pt-6 dark:border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Portfolio &amp; Completed Projects
                </h2>
                <div className="mt-3 space-y-3">
                  {portfolioList.map((item, i) => {
                    const safeProofLink = isSafeExternalProofUrl(item.url)
                      ? item.url
                      : null;
                    const itemTitle = maskMessageContent(
                      item.title || "Completed Job",
                      false,
                    );
                    const itemDesc = item.description
                      ? maskMessageContent(item.description, false)
                      : null;

                    return (
                      <div
                        key={i}
                        className="flex items-start justify-between rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {itemTitle}
                          </h3>
                          {itemDesc && (
                            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              {itemDesc}
                            </p>
                          )}
                        </div>
                        {safeProofLink && (
                          <a
                            href={safeProofLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-bold text-emerald-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-emerald-400"
                          >
                            <span>View Proof</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Client Reviews Section */}
          <section
            aria-labelledby="client-reviews-heading"
            className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="client-reviews-heading"
                  className="font-heading text-lg font-black text-slate-900 dark:text-white"
                >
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

            {hasRealReviews && recentReviews.length > 0 ? (
              <div className="mt-6 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
                {recentReviews.map((r) => {
                  const sanitizedComment = r.comment
                    ? maskMessageContent(r.comment, false)
                    : "";
                  const clientInitial = (r.authorName || "C")
                    .charAt(0)
                    .toUpperCase();

                  return (
                    <div key={r.id} className="space-y-2 pt-4 first:pt-0">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-800 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {r.authorImage ? (
                              <Image
                                src={r.authorImage}
                                alt={r.authorName || "Client"}
                                width={32}
                                height={32}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span>{clientInitial}</span>
                            )}
                          </div>

                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {r.authorName || "Verified Client"}
                            </p>
                            <div
                              className="flex text-amber-400"
                              aria-label={`${r.rating} out of 5 stars`}
                            >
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
                          <span className="text-xs text-slate-400">
                            {new Date(r.createdAt).toLocaleDateString(
                              "en-NG",
                              {
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </span>
                        )}
                      </div>

                      {sanitizedComment && (
                        <p className="text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">
                          &ldquo;{sanitizedComment}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
                <MessageSquare className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  No public reviews yet. Be the first to hire {displayName} and
                  leave a review.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column (4 cols): Sticky Hire Panel & Credentials */}
        <aside
          aria-label="Booking and Safety Panel"
          className="space-y-6 lg:col-span-4"
        >
          <div className="lg:sticky lg:top-24 space-y-6">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    Starting Price
                  </span>
                  <span className="font-heading text-xl font-black text-slate-900 dark:text-white">
                    {formattedRate}
                  </span>
                </div>

                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold uppercase text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  10% Escrow Protected
                </span>
              </div>

              <div className="mt-5 space-y-2.5">
                <Link
                  href={`/tasks/create?tasker=${row.userId}`}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Hire {displayName.split(" ")[0]}</span>
                </Link>

                <Link
                  href={`/tasks/create?tasker=${row.userId}&intent=quote`}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Request Custom Quote</span>
                </Link>
              </div>

              <div className="mt-5 space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs dark:border-slate-700/60 dark:bg-slate-800/40">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <PhoneCall className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Direct Contact Policy</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Tasker telephone numbers and direct call options unlock
                  automatically inside your workspace once escrow is funded.
                </p>
              </div>

              <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-xs dark:border-emerald-900/40 dark:bg-emerald-950/40">
                <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                  <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>10% Escrow Protection</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
                  Your payment is held safely in escrow under our standard 10%
                  platform fee / 90% net tasker payout model. Funds are only
                  released to {displayName.split(" ")[0]} after you review and
                  approve the completed job.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Trust &amp; Credentials
                </h3>
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    <span>{isTaskerPro ? "Tasker Pro" : "Verified Tasker"}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    <Clock className="h-3 w-3" />
                    <span>Unverified</span>
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-3.5">
                {isVerified ? (
                  <div className="flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        NIN &amp; BVN Cleared
                      </span>
                      <span className="block text-xs text-emerald-700 dark:text-emerald-400">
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
                      <span className="block text-xs text-slate-400">
                        Awaiting compliance clearance
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {locationLabel}
                    </span>
                    <span className="block text-xs text-slate-400">
                      Active Service Territory
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      100% Escrow Payment Safety
                    </span>
                    <span className="block text-xs text-slate-400">
                      Protected against unfulfilled work
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

function TaskerSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 animate-pulse">
      <div className="space-y-6 lg:col-span-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 shrink-0 rounded-3xl bg-slate-100 dark:bg-slate-800" />
            <div className="flex-1 space-y-2.5">
              <div className="h-6 w-1/3 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800/60" />
              <div className="h-3.5 w-1/4 rounded bg-slate-100 dark:bg-slate-800/60" />
            </div>
          </div>
          <div className="mt-6 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/40" />
          <div className="mt-6 space-y-2">
            <div className="h-4 w-1/4 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/40" />
          </div>
        </div>
      </div>
      <div className="lg:col-span-4">
        <div className="h-80 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900" />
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
    <div className="min-h-dvh bg-slate-50/50 py-6 sm:py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-1.5 text-xs font-semibold text-slate-500"
        >
          <Link
            href="/"
            className="rounded p-1 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:text-white"
          >
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <Link
            href="/taskers"
            className="rounded p-1 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:text-white"
          >
            Taskers
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span
            className="font-bold text-slate-900 dark:text-white"
            aria-current="page"
          >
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