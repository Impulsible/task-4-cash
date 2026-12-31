export const instant = false;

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
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  FileEdit,
  ExternalLink,
  ShieldCheck,
  Lock,
  ChevronRight,
} from "lucide-react";
import { maskMessageContent } from "@/lib/security/anti-circumvention";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Task Overview & Proposals | TASK 4 CASH Lagos",
    description:
      "Manage your task scope, review quotes from verified Lagos artisans, and monitor escrow milestones.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

/**
 * Currency formatter with zero-failure fallback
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
 * Zero-CLS structural skeleton matching task overview layout
 */
function TaskDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading task details"
      className="mx-auto max-w-5xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 animate-pulse space-y-6"
    >
      {/* Breadcrumb Skeleton */}
      <div className="h-6 w-36 rounded bg-slate-200 dark:bg-slate-800" />

      {/* Main Task Card Skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-8 w-64 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="flex gap-2">
            <div className="h-11 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-16 w-full rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        </div>

        {/* 3 Metric Cards Skeleton */}
        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-3">
          <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>

      {/* Escrow Guarantee Pill Skeleton */}
      <div className="h-16 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />

      {/* Proposals Section Skeleton */}
      <div className="space-y-4 pt-2">
        <div className="flex justify-between items-center">
          <div className="h-7 w-48 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-40 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

async function TaskDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id: taskId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/my-tasks/${taskId}`)}`);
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

  // Check if booking exists and determine Escrow status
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

  // Fetch proposals with actual ratings and metrics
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

  // ANTI-CIRCUMVENTION: Dynamically mask direct contact details
  const applicants: ApplicantData[] = rawApplicants.map((app) => {
    const isThisAppAccepted =
      app.status === "accepted" &&
      booking &&
      booking.taskerId === app.taskerId &&
      isEscrowFunded;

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
    <main className="mx-auto max-w-5xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-6">
      {/* ── BREADCRUMB NAVIGATION ── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
        <Link
          href="/my-tasks"
          className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-[#087F5B] active:scale-[0.98] dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>My Tasks</span>
        </Link>
        <span>/</span>
        <span className="text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
          {task.title}
        </span>
      </nav>

      {/* ── MAIN TASK CARD ── */}
      <header className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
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

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 sm:pt-0 sm:border-t-0 shrink-0">
            {task.status === "open" && (
              <Button
                asChild
                variant="outline"
                className="min-h-11 gap-2 rounded-xl text-xs sm:text-sm font-semibold active:scale-[0.98]"
              >
                <Link href={`/my-tasks/${taskId}/edit`}>
                  <FileEdit className="h-4 w-4" aria-hidden="true" />
                  <span>Edit Task</span>
                </Link>
              </Button>
            )}

            {booking && (
              <Button
                asChild
                className="min-h-11 gap-2 rounded-xl bg-[#087F5B] text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-[#066347] active:scale-[0.98]"
              >
                <Link href={`/bookings/${booking.id}`}>
                  <span>Booking Workspace</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Description */}
        <section aria-labelledby="task-desc-heading" className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <h2
            id="task-desc-heading"
            className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500"
          >
            Task Description
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {task.description}
          </p>
        </section>

        {/* Task Details Semantic Description List */}
        <dl className="mt-6 grid grid-cols-1 gap-3.5 border-t border-slate-100 pt-4 text-xs dark:border-slate-800 sm:grid-cols-3">
          {/* Financial Breakdown Card */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800/80 dark:bg-slate-800/40">
            <dt className="flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
              {hasAgreedPrice && (
                <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              )}
              <span>{hasAgreedPrice ? "Agreed Job Price" : "Client Budget"}</span>
            </dt>
            <dd className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
              {hasAgreedPrice && agreedPrice !== null
                ? formatNaira(agreedPrice)
                : initialBudgetDisplay}
            </dd>
            {hasAgreedPrice && agreedPrice !== null && (
              <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Net Payout: {formatNaira(netPayout)} | Escrow Fee (10%): {formatNaira(escrowFee)}
              </p>
            )}
          </div>

          {/* Location Card */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800/80 dark:bg-slate-800/40">
            <dt className="font-medium text-slate-500 dark:text-slate-400">Location</dt>
            <dd className="mt-1 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 text-sm">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="truncate">
                {task.locationType === "online" || task.locationType === "remote"
                  ? "Remote / Online"
                  : `${task.city ? `${task.city}, ` : ""}${task.state || "Lagos"}`}
              </span>
            </dd>
          </div>

          {/* Due Date Card */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800/80 dark:bg-slate-800/40">
            <dt className="font-medium text-slate-500 dark:text-slate-400">Due Date</dt>
            <dd className="mt-1 flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 text-sm">
              <Calendar className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Flexible"}
              </span>
            </dd>
          </div>
        </dl>
      </header>

      {/* ── ESCROW GUARANTEE BANNER ── */}
      <aside
        aria-label="Escrow Protection Guarantee"
        className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-50/90 p-4 text-xs text-slate-800 shadow-xs dark:bg-emerald-950/40 dark:text-slate-200 sm:text-sm"
      >
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="font-semibold text-emerald-800 dark:text-emerald-300">
            10% Escrow Protection:
          </strong>{" "}
          When you accept a quote, funds are locked securely in escrow. A 10%
          platform escrow fee is deducted, and 90% net take-home payout is
          released to the tasker only after you inspect and approve the
          completed job.
        </div>
      </aside>

      {/* ── PROPOSALS SECTION ── */}
      <section aria-labelledby="proposals-heading" className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h2
              id="proposals-heading"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl"
            >
              Proposals & Quotes ({applicants.length})
            </h2>
          </div>

          {applicants.length > 0 && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 text-xs sm:text-sm font-semibold self-start sm:self-auto active:scale-[0.98]"
            >
              <Link href={`/my-tasks/${taskId}/applicants`}>
                <span>Full Review Mode</span>
                <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>

        {applicants.length > 0 ? (
          <div className="space-y-4">
            {applicants.map((applicant) => (
              <ApplicantCard
                key={applicant.id}
                applicant={applicant}
                taskTitle={task.title}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900/50 sm:py-16">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
              Awaiting Tasker Proposals
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Your task is live on the marketplace. Verified taskers will submit
              their proposals and price quotes shortly.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

export default function CustomerTaskDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<TaskDetailSkeleton />}>
      <TaskDetailContent params={params} />
    </Suspense>
  );
}