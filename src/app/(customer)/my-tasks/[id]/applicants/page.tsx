// src/app/(customer)/my-tasks/[id]/applicants/page.tsx

import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  tasks,
  applications,
  profiles,
  taskerProfiles,
  bookings,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  ApplicantCard,
  type ApplicantData,
} from "@/components/shared/applicant-card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  ShieldCheck,
  CheckCircle2,
  Lock,
  AlertCircle,
} from "lucide-react";
import { maskMessageContent } from "@/lib/security/anti-circumvention";

interface ApplicantsPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ApplicantsPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Task Proposals & Quotes | Solis Escrow`,
    description: "Review verified tasker quotes and safely fund escrow milestones.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

/**
 * Currency formatter with safety fallback
 */
function formatNaira(amount: number | string | null | undefined): string {
  if (amount == null || isNaN(Number(amount))) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function formatTaskBudget(minVal: string | null, maxVal: string | null): string {
  const min = minVal ? Number(minVal) : null;
  const max = maxVal ? Number(maxVal) : null;

  if (min && max) {
    if (min === max) return formatNaira(min);
    return `${formatNaira(min)} - ${formatNaira(max)}`;
  }
  if (min) return formatNaira(min);
  if (max) return formatNaira(max);
  return "Negotiable";
}

/**
 * Zero-CLS matching skeleton loader
 */
function ApplicantsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 animate-pulse space-y-6">
      {/* Breadcrumb Skeleton */}
      <div className="h-10 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />

      {/* Task Summary Banner Skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-8 w-64 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-14 w-40 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="flex gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      {/* Escrow Guarantee Pill Skeleton */}
      <div className="h-16 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />

      {/* Applicants List Skeleton */}
      <div className="space-y-4 pt-2">
        <div className="h-7 w-44 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

async function ApplicantsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: taskId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/my-tasks/${taskId}/applicants`)}`,
    );
  }

  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task) {
    notFound();
  }

  if (task.customerId !== user.id) {
    redirect("/dashboard");
  }

  // Check if booking exists and determine if escrow has been securely funded
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.taskId, taskId))
    .limit(1);

  const isEscrowFunded = Boolean(
    booking &&
      ["confirmed", "in_progress", "completed"].includes(
        String(booking.status).toLowerCase(),
      ),
  );

  // Fetch real applicant data with revision count and rejection reason
  const rawApplicants = await db
    .select({
      id: applications.id,
      taskId: applications.taskId,
      taskerId: applications.taskerId,
      proposedPrice: applications.proposedPrice,
      currency: applications.currency,
      proposal: applications.proposal,
      estimatedDuration: applications.estimatedDuration,
      status: applications.status,
      revisionCount: sql<number>`coalesce(applications.revision_count, 0)`,
      rejectionReason: sql<string | null>`applications.rejection_reason`,
      createdAt: applications.createdAt,
      taskerName: sql<string>`coalesce(${users.name}, 'Tasker')`,
      taskerAvatar: users.image,
      taskerCity: profiles.city,
      taskerState: profiles.state,
      taskerBio: profiles.bio,
      skills: profiles.skills,
      averageRating: profiles.averageRating,
      totalReviews: profiles.totalReviews,
      completedTasksCount: profiles.completedTasksCount,
      headline: taskerProfiles.headline,
      hourlyRate: taskerProfiles.hourlyRate,
      isVerified: taskerProfiles.isVerified,
    })
    .from(applications)
    .leftJoin(users, eq(applications.taskerId, users.id))
    .leftJoin(profiles, eq(applications.taskerId, profiles.userId))
    .leftJoin(taskerProfiles, eq(applications.taskerId, taskerProfiles.userId))
    .where(eq(applications.taskId, taskId))
    .orderBy(desc(applications.createdAt));

  // Map and sanitize proposal texts / bios against contact leakage
  const applicants: (ApplicantData & {
    revisionCount?: number;
    rejectionReason?: string | null;
  })[] = rawApplicants.map((app) => {
    const isThisAppAccepted =
      app.status === "accepted" &&
      booking &&
      booking.taskerId === app.taskerId &&
      isEscrowFunded;

    // ANTI-CIRCUMVENTION: Mask contact info until Escrow is funded
    const sanitizedProposal = maskMessageContent(
      app.proposal || "",
      isThisAppAccepted,
    ).cleanContent;

    const sanitizedBio = maskMessageContent(
      app.taskerBio || "",
      isThisAppAccepted,
    ).cleanContent;

    const sanitizedHeadline = maskMessageContent(
      app.headline || "",
      isThisAppAccepted,
    ).cleanContent;

    return {
      id: app.id,
      taskId: app.taskId,
      taskerId: app.taskerId,
      taskerName: app.taskerName || "Tasker",
      taskerImage: app.taskerAvatar,
      proposedPrice: Number(app.proposedPrice) || 0,
      currency: app.currency || "NGN",
      proposal: sanitizedProposal,
      estimatedDuration: app.estimatedDuration,
      status: app.status as ApplicantData["status"],
      revisionCount: Number(app.revisionCount || 0),
      rejectionReason: app.rejectionReason,
      createdAt: app.createdAt,
      tasker: {
        userId: app.taskerId,
        name: app.taskerName || "Tasker",
        avatarUrl: app.taskerAvatar,
        city: app.taskerCity,
        state: app.taskerState || "Lagos",
        lga: app.taskerCity,
        bio: sanitizedBio,
        headline: sanitizedHeadline,
        hourlyRate: app.hourlyRate ? Number(app.hourlyRate) : null,
        averageRating:
          app.averageRating != null ? Number(app.averageRating) : null,
        totalReviews: app.totalReviews != null ? Number(app.totalReviews) : 0,
        completedTasksCount:
          app.completedTasksCount != null ? Number(app.completedTasksCount) : 0,
        isVerified: Boolean(app.isVerified),
        skills: app.skills || [],
      },
    };
  });

  const acceptedApplicant = applicants.find((a) => {
    const st = a.status?.toLowerCase();
    return st === "accepted" || st === "hired" || st === "assigned";
  });

  const pendingApplicants = applicants.filter(
    (a) => a.status?.toLowerCase() === "pending",
  );
  const otherApplicants = applicants.filter(
    (a) =>
      a.status?.toLowerCase() !== "pending" &&
      a.status?.toLowerCase() !== "accepted" &&
      a.status?.toLowerCase() !== "hired" &&
      a.status?.toLowerCase() !== "assigned",
  );

  const isAssigned = [
    "assigned",
    "in_progress",
    "submitted_for_completion",
    "completed",
  ].includes(task.status?.toLowerCase() || "");

  const rawAgreedPrice =
    booking?.agreedPrice ?? acceptedApplicant?.proposedPrice ?? null;
  const agreedPrice: number | null =
    rawAgreedPrice != null && !isNaN(Number(rawAgreedPrice))
      ? Number(rawAgreedPrice)
      : null;

  const hasAgreedPrice = Boolean(
    agreedPrice !== null &&
      agreedPrice > 0 &&
      (isAssigned || acceptedApplicant || booking),
  );

  const ESCROW_FEE_RATE = 0.1;
  const escrowFee: number =
    agreedPrice !== null ? Math.round(agreedPrice * ESCROW_FEE_RATE) : 0;
  const netPayout: number =
    agreedPrice !== null ? Math.max(0, agreedPrice - escrowFee) : 0;

  const initialBudgetDisplay = formatTaskBudget(task.budgetMin, task.budgetMax);

  return (
    <main className="mx-auto max-w-5xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      {/* Mobile-Friendly Accessible Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-3 sm:mb-4">
        <Link
          href={`/my-tasks/${taskId}`}
          className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 active:scale-[0.98] dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to task details</span>
        </Link>
      </nav>

      {/* Task Summary Banner */}
      <header className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="capitalize text-xs font-semibold"
              >
                {(task.categoryId || "General Task").replace(/_/g, " ")}
              </Badge>
              <Badge
                variant={
                  isAssigned
                    ? "default"
                    : task.status === "open"
                      ? "secondary"
                      : "outline"
                }
                className="capitalize text-xs font-semibold"
              >
                {task.status.replace(/_/g, " ")}
              </Badge>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                10% Escrow Protected
              </span>
            </div>

            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl md:text-3xl">
              {task.title}
            </h1>
          </div>

          {/* Pricing Box - Structured definition list for mobile readability */}
          <div className="border-t border-slate-100 pt-3 dark:border-slate-800 md:border-t-0 md:pt-0">
            {hasAgreedPrice && agreedPrice !== null ? (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/80 p-3.5 dark:border-emerald-800/40 dark:bg-emerald-950/30 sm:min-w-60 md:text-right">
                <div className="flex items-center gap-1.5 md:justify-end">
                  <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Agreed Contract Price
                  </span>
                </div>
                <p className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-400 sm:text-3xl">
                  {formatNaira(agreedPrice)}
                </p>

                <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-emerald-200/60 pt-2 text-xs dark:border-emerald-800/40 md:text-right">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400 font-medium">Escrow Fee (10%):</dt>
                    <dd className="font-semibold text-slate-700 dark:text-slate-200">{formatNaira(escrowFee)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400 font-medium">Tasker Net (90%):</dt>
                    <dd className="font-semibold text-slate-700 dark:text-slate-200">{formatNaira(netPayout)}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 sm:min-w-45 md:text-right">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Client Budget
                </p>
                <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {initialBudgetDisplay}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Task Metadata Tags */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              {task.locationType === "online"
                ? "Remote / Online"
                : `${task.lga ? `${task.lga}, ` : ""}${task.state || "Nigeria"}`}
            </span>
          </div>

          {task.dueDate && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>
                Due:{" "}
                {new Date(task.dueDate).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              Posted:{" "}
              {new Date(task.createdAt).toLocaleDateString("en-NG", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>
      </header>

      {/* 10% Escrow Guarantee Alert Banner */}
      <aside
        aria-label="Escrow Protection Guarantee"
        className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/90 p-4 text-xs text-slate-800 shadow-xs dark:bg-emerald-950/40 dark:text-slate-200 sm:text-sm"
      >
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="font-semibold text-emerald-800 dark:text-emerald-300">
            10% Escrow Protection Guarantee:
          </strong>{" "}
          When you accept a quote, your payment is secured in escrow. A 10%
          platform escrow fee is deducted, and 90% net take-home payout is
          released to the tasker only after you inspect and approve the
          completed task.
        </div>
      </aside>

      {/* Applicants Section */}
      <section aria-labelledby="proposals-heading" className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h2
              id="proposals-heading"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl"
            >
              Tasker Offers ({applicants.length})
            </h2>
          </div>
        </div>

        {/* Accepted / Assigned Tasker Banner */}
        {acceptedApplicant && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 sm:text-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Accepted Quote (Hired Tasker)</span>
            </div>
            <ApplicantCard
              applicant={acceptedApplicant}
              taskTitle={task.title}
            />
          </div>
        )}

        {/* Pending Applicants */}
        {pendingApplicants.length > 0 ? (
          <div className="space-y-4">
            {pendingApplicants.map((applicant) => (
              <ApplicantCard
                key={applicant.id}
                applicant={applicant}
                taskTitle={task.title}
              />
            ))}
          </div>
        ) : (
          !acceptedApplicant && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900/50 sm:py-16">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Users className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                No active proposals yet
              </h3>
              <p className="mt-1.5 max-w-sm text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                Verified taskers are currently reviewing your task specifications. You
                will be notified as soon as proposals and quotes arrive.
              </p>
            </div>
          )
        )}

        {/* Other / Rejected / Withdrawn Applicants */}
        {otherApplicants.length > 0 && (
          <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Declined or Inactive Offers ({otherApplicants.length})
            </h3>
            <div className="space-y-3 opacity-80">
              {otherApplicants.map((applicant) => (
                <ApplicantCard
                  key={applicant.id}
                  applicant={applicant}
                  taskTitle={task.title}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default function ApplicantsPage({ params }: ApplicantsPageProps) {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <ApplicantsContent params={params} />
    </Suspense>
  );
}