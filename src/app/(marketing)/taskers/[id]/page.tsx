/* eslint-disable @typescript-eslint/no-unused-vars */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { users, profiles, taskerProfiles, reviews } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import {
  ShieldCheck,
  Star,
  MapPin,
  CheckCircle2,
  Lock,
  Clock,
  Briefcase,
  Share2,
  ExternalLink,
  MessageSquare,
  ArrowRight,
  PlusCircle,
  Award,
  Wallet,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getTaskerProfile(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("taskers", `tasker-${id}`);

  if (!UUID_REGEX.test(id)) {
    return null;
  }

  try {
    const [row] = await db
      .select({
        userId: users.id,
        name: users.name,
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
      .innerJoin(profiles, eq(users.id, profiles.userId))
      .innerJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
      .where(eq(users.id, id))
      .limit(1);

    return row ?? null;
  } catch (err) {
    console.error(`Error querying tasker profile [${id}]:`, err);
    return null;
  }
}

async function getTaskerReviews(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("reviews", `tasker-reviews-${id}`);

  if (!UUID_REGEX.test(id)) {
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
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.authorId, users.id))
      .where(and(eq(reviews.targetId, id), eq(reviews.isVisible, "true")))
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
      title: "Tasker Profile | Task 4 Cash Lagos",
    };
  }

  const displayName = row.name || "Verified Tasker";
  const headline = row.headline || "Professional Tasker on Task 4 Cash";

  return {
    title: `${displayName} — ${headline} | Task 4 Cash`,
    description: `Hire ${displayName} in Lagos. ${row.completedTasksCount} tasks completed with ${Number(row.averageRating).toFixed(1)} star rating. Escrow protected.`,
    openGraph: {
      title: `${displayName} — ${headline} | Task 4 Cash`,
      description: `Hire verified artisan ${displayName} in Lagos. 100% Escrow Protected.`,
    },
  };
}

async function TaskerContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await getTaskerProfile(id);
  if (!row) notFound();

  const recentReviews = await getTaskerReviews(id);

  const displayName = row.name || "Verified Tasker";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const numericRating = Number(row.averageRating) || 0;
  const locationLabel = [row.city, row.state || "Lagos"].filter(Boolean).join(", ");
  const skillList = Array.isArray(row.skills) ? row.skills : [];
  const portfolioList = Array.isArray(row.portfolio) ? row.portfolio : [];
  const languageList = Array.isArray(row.languages) ? row.languages : [];

  const formattedRate = row.hourlyRate
    ? Number(row.hourlyRate) > 100000
      ? `₦${(Number(row.hourlyRate) / 100).toLocaleString()}/hr`
      : `₦${Number(row.hourlyRate).toLocaleString()}/hr`
    : "Custom Quote";

  // Schema.org Person Schema
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: displayName,
    jobTitle: row.headline || "Service Professional",
    address: {
      "@type": "PostalAddress",
      addressLocality: row.city || "Lagos",
      addressRegion: row.state || "Lagos State",
      addressCountry: "NG",
    },
    aggregateRating:
      row.totalReviews > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: numericRating.toFixed(1),
            reviewCount: row.totalReviews,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />

      {/* Main Grid: Left Profile Body / Right Sticky Hire Card */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 8-col: Comprehensive Profile */}
        <div className="space-y-6 lg:col-span-8">
          {/* Main Card */}
          <div className="rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs sm:p-8 dark:border-navy-800 dark:bg-navy-900">
            {/* Top Identity Block */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="relative">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-linear-to-br from-navy-900 to-navy-800 font-heading text-2xl font-bold text-white shadow-md dark:from-brand-600 dark:to-brand-800">
                    {initials}
                  </div>
                  {row.isVerified && (
                    <span
                      title="NIN & BVN Screened"
                      className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-white ring-4 ring-white dark:ring-navy-900"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
                      {displayName}
                    </h1>
                    {row.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-extrabold uppercase text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>NIN Verified</span>
                      </span>
                    )}
                  </div>

                  {row.headline && (
                    <p className="mt-1 text-sm font-semibold text-navy-700 dark:text-navy-300">
                      {row.headline}
                    </p>
                  )}

                  {locationLabel && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-navy-500 dark:text-navy-400">
                      <MapPin className="h-3.5 w-3.5 text-navy-400" />
                      <span>{locationLabel}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-cream/70 p-4 sm:grid-cols-4 dark:bg-navy-950/60">
              <div className="text-center sm:text-left">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-navy-400">
                  Rating
                </span>
                <div className="mt-1 flex items-center justify-center gap-1 font-heading text-base font-extrabold text-navy-950 sm:justify-start dark:text-white">
                  <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
                  <span>{numericRating > 0 ? numericRating.toFixed(1) : "New"}</span>
                  <span className="text-xs font-normal text-navy-400">
                    ({row.totalReviews})
                  </span>
                </div>
              </div>

              <div className="text-center sm:text-left">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-navy-400">
                  Completed
                </span>
                <p className="mt-1 font-heading text-base font-extrabold text-navy-950 dark:text-white">
                  {row.completedTasksCount} tasks
                </p>
              </div>

              <div className="text-center sm:text-left">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-navy-400">
                  Experience
                </span>
                <p className="mt-1 font-heading text-base font-extrabold text-navy-950 dark:text-white">
                  {row.yearsExperience ? `${row.yearsExperience} yrs` : "Verified Pro"}
                </p>
              </div>

              <div className="text-center sm:text-left">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-navy-400">
                  Base Rate
                </span>
                <p className="mt-1 font-heading text-base font-extrabold text-brand-700 dark:text-brand-400">
                  {formattedRate}
                </p>
              </div>
            </div>

            {/* About / Bio Section */}
            {row.bio && (
              <div className="mt-8 border-t border-navy-800/10 pt-6 dark:border-navy-800">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-navy-400">
                  About Tasker
                </h3>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-navy-800 dark:text-navy-200">
                  {row.bio}
                </p>
              </div>
            )}

            {/* Skills & Specialties */}
            {skillList.length > 0 && (
              <div className="mt-8 border-t border-navy-800/10 pt-6 dark:border-navy-800">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-navy-400">
                  Trade Skills & Specialties
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skillList.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-xl border border-navy-800/10 bg-cream px-3 py-1.5 text-xs font-semibold text-navy-800 dark:border-navy-700 dark:bg-navy-800 dark:text-navy-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Languages */}
            {languageList.length > 0 && (
              <div className="mt-6 border-t border-navy-800/10 pt-6 dark:border-navy-800">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-navy-400">
                  Languages Spoken
                </h3>
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-medium text-navy-700 dark:text-navy-300">
                  {languageList.join(", ")}
                </div>
              </div>
            )}

            {/* Portfolio Projects */}
            {portfolioList.length > 0 && (
              <div className="mt-8 border-t border-navy-800/10 pt-6 dark:border-navy-800">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-navy-400">
                  Portfolio & Past Jobs
                </h3>
                <div className="mt-3 space-y-3">
                  {portfolioList.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between rounded-2xl border border-navy-800/8 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-950/40"
                    >
                      <div>
                        <h4 className="font-heading text-sm font-bold text-navy-950 dark:text-white">
                          {item.title || "Completed Task"}
                        </h4>
                        {item.description && (
                          <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                            {item.description}
                          </p>
                        )}
                      </div>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                        >
                          <span>View</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reviews Block */}
          <div className="rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs sm:p-8 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-heading text-xl font-extrabold text-navy-950 dark:text-white">
                  Client Reviews
                </h2>
                <p className="text-xs text-navy-500 dark:text-navy-400">
                  Verified customer feedback from completed Lagos tasks
                </p>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl bg-gold-400/15 px-3 py-1 text-xs font-bold text-gold-700 dark:text-gold-300">
                <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
                <span>{numericRating.toFixed(1)} / 5.0</span>
              </div>
            </div>

            {recentReviews.length > 0 ? (
              <div className="mt-6 space-y-4">
                {recentReviews.map((r) => (
                  <div
                    key={r.id}
                    className="border-b border-navy-800/5 pb-4 last:border-b-0 last:pb-0 dark:border-navy-800/50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-800 dark:bg-navy-800 dark:text-navy-200">
                          {(r.authorName || "C").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                            {r.authorName || "Verified Client"}
                          </p>
                          <div className="flex text-amber-500">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={cn(
                                  "h-3 w-3",
                                  idx < r.rating
                                    ? "fill-gold-400 text-gold-400"
                                    : "text-navy-200 dark:text-navy-700"
                                )}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {r.createdAt && (
                        <span className="text-[11px] text-navy-400">
                          {new Date(r.createdAt).toLocaleDateString("en-NG", {
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>

                    {r.comment && (
                      <p className="mt-2 text-xs leading-relaxed text-navy-700 dark:text-navy-300">
                        {r.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-navy-200 p-8 text-center dark:border-navy-800">
                <MessageSquare className="mx-auto h-8 w-8 text-navy-300" />
                <p className="mt-2 text-xs font-semibold text-navy-600 dark:text-navy-400">
                  No public reviews yet. Be the first to hire {displayName} and leave a review.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right 4-col: Sticky Hire Card & Safety Panel */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            {/* Booking Card */}
            <div className="rounded-3xl border border-navy-800/10 bg-white p-6 shadow-sm dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-baseline justify-between border-b border-navy-800/10 pb-4 dark:border-navy-800">
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-navy-400">
                    Pricing
                  </span>
                  <span className="font-heading text-xl font-extrabold text-navy-950 dark:text-white">
                    {formattedRate}
                  </span>
                </div>

                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-extrabold uppercase text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  Escrow Protected
                </span>
              </div>

              {/* Actions */}
              <div className="mt-5 space-y-2.5">
                <Link
                  href={`/tasks/create?tasker=${row.userId}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-brand-500 hover:shadow-md active:scale-[0.98]"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Hire {displayName.split(" ")[0]}</span>
                </Link>

                <Link
                  href={`/tasks/create?tasker=${row.userId}&intent=quote`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-navy-200 py-3 text-xs font-bold text-navy-900 transition-colors hover:bg-navy-50 dark:border-navy-700 dark:text-navy-100 dark:hover:bg-navy-800"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Request Custom Quote</span>
                </Link>
              </div>

              {/* Escrow Guarantee Highlight */}
              <div className="mt-5 rounded-2xl bg-cream p-4 text-xs dark:bg-navy-950/60">
                <div className="flex items-center gap-2 font-bold text-navy-950 dark:text-white">
                  <Lock className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  <span>Escrow Vault Guarantee</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-navy-600 dark:text-navy-400">
                  Your payment is safely held in our vault. Funds are only transferred to {displayName.split(" ")[0]} after you verify and approve the completed job.
                </p>
              </div>
            </div>

            {/* Verification Checklist */}
            <div className="rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-navy-400">
                Tasker Trust Badges
              </h3>

              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  <span className="font-medium text-navy-800 dark:text-navy-200">
                    National ID (NIN) Verified
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  <span className="font-medium text-navy-800 dark:text-navy-200">
                    BVN Name-Match Confirmed
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  <span className="font-medium text-navy-800 dark:text-navy-200">
                    Nigerian Commercial Bank Verified
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  <span className="font-medium text-navy-800 dark:text-navy-200">
                    Lagos District Check-in Active
                  </span>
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
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="animate-pulse rounded-3xl border border-navy-200 bg-white p-8 dark:border-navy-800 dark:bg-navy-900">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 rounded-3xl bg-navy-100 dark:bg-navy-800" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-1/3 rounded bg-navy-100 dark:bg-navy-800" />
              <div className="h-4 w-1/2 rounded bg-navy-50 dark:bg-navy-800/60" />
            </div>
          </div>
          <div className="mt-6 h-20 rounded-2xl bg-navy-50 dark:bg-navy-800/40" />
          <div className="mt-6 h-24 rounded-2xl bg-navy-50 dark:bg-navy-800/40" />
        </div>
      </div>
      <div className="lg:col-span-4">
        <div className="h-64 animate-pulse rounded-3xl border border-navy-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900" />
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
    <div className="min-h-screen bg-cream py-10 dark:bg-navy-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav className="mb-6 flex items-center gap-2 text-xs font-semibold text-navy-500">
          <Link href="/" className="hover:text-navy-900 dark:hover:text-white">
            Home
          </Link>
          <span>/</span>
          <Link href="/taskers" className="hover:text-navy-900 dark:hover:text-white">
            Taskers
          </Link>
          <span>/</span>
          <span className="text-navy-900 dark:text-white">Profile</span>
        </nav>

        <Suspense fallback={<TaskerSkeleton />}>
          <TaskerContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}