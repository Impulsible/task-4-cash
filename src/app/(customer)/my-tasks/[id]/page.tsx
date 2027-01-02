import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq, desc, inArray, and } from "drizzle-orm";
import { db } from "@/db";
import {
  tasks,
  applications,
  profiles,
  taskerProfiles,
  bookings,
  users,
  reviews,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  ApplicantCard,
  type ApplicantData,
  type ReviewData,
  type CompletedJobData,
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
import { formatMoney } from "@/lib/payments/money";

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

function formatTaskBudget(minVal: string | number | null, maxVal: string | number | null): string {
  const min = minVal ? Number(minVal) : null;
  const max = maxVal ? Number(maxVal) : null;

  if (min && max) {
    if (min === max) return formatMoney(min, "NGN");
    return `${formatMoney(min, "NGN")} – ${formatMoney(max, "NGN")}`;
  }
  if (min) return `From ${formatMoney(min, "NGN")}`;
  if (max) return `Up to ${formatMoney(max, "NGN")}`;
  return "Negotiable";
}

function TaskDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading task details"
      className="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8 animate-pulse space-y-4 sm:space-y-6"
    >
      <div className="h-8 w-32 sm:w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-7 w-64 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-16 w-full rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>
      <div className="h-14 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

async function TaskDetailContent({ params }: PageProps) {
  const { id: taskId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/my-tasks/${taskId}`)}`);
  }

  // 1. Fetch Task details
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task) {
    notFound();
  }

  // Normalized ID comparison prevents silent redirect loops
  if (
    String(task.customerId).trim().toLowerCase() !==
    String(user.id).trim().toLowerCase()
  ) {
    notFound();
  }

  // 2. Check if a booking exists and if escrow is funded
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

  // 3. Fetch proposals with verified artisan profiles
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
      taskerName: users.name,
      taskerAvatar: users.image,
      profileCity: profiles.city,
      profileState: profiles.state,
      profileBio: profiles.bio,
      profileSkills: profiles.skills,
      profileRating: profiles.averageRating,
      profileReviews: profiles.totalReviews,
      profileTasksCount: profiles.completedTasksCount,
      taskerHeadline: taskerProfiles.headline,
      taskerHourlyRate: taskerProfiles.hourlyRate,
      taskerVerified: taskerProfiles.isVerified,
    })
    .from(applications)
    .leftJoin(users, eq(applications.taskerId, users.id))
    .leftJoin(profiles, eq(applications.taskerId, profiles.userId))
    .leftJoin(taskerProfiles, eq(applications.taskerId, taskerProfiles.userId))
    .where(eq(applications.taskId, taskId))
    .orderBy(desc(applications.createdAt));

  const taskerIds = Array.from(
    new Set(rawApplicants.map((a) => a.taskerId).filter(Boolean)),
  );

  // 4. Batch fetch real customer reviews and completed tasks
  const reviewsMap = new Map<string, ReviewData[]>();
  const completedJobsMap = new Map<string, CompletedJobData[]>();

  if (taskerIds.length > 0) {
    // Reviews written for these taskers (using targetId)
    const dbReviews = await db
      .select({
        id: reviews.id,
        targetId: reviews.targetId,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        authorName: users.name,
        authorImage: users.image,
        taskTitle: tasks.title,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.authorId, users.id))
      .leftJoin(bookings, eq(reviews.bookingId, bookings.id))
      .leftJoin(tasks, eq(bookings.taskId, tasks.id))
      .where(
        and(
          inArray(reviews.targetId, taskerIds),
          eq(reviews.isVisible, "true"),
        ),
      )
      .orderBy(desc(reviews.createdAt));

    for (const rev of dbReviews) {
      if (!rev.targetId) continue;
      const existing = reviewsMap.get(rev.targetId) || [];
      existing.push({
        id: rev.id,
        rating: rev.rating,
        comment: maskMessageContent(rev.comment || "", true).cleanContent,
        authorName: rev.authorName || "Customer",
        authorImage: rev.authorImage,
        taskTitle: rev.taskTitle,
        createdAt: rev.createdAt,
      });
      reviewsMap.set(rev.targetId, existing);
    }

    // Completed tasks performed by these taskers
    const dbCompletedTasks = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        completedAt: tasks.completedAt,
        budgetMax: tasks.budgetMax,
        budgetMin: tasks.budgetMin,
        assignedToId: tasks.assignedToId,
      })
      .from(tasks)
      .where(
        and(
          inArray(tasks.assignedToId, taskerIds),
          eq(tasks.status, "completed"),
        ),
      )
      .orderBy(desc(tasks.completedAt));

    for (const ct of dbCompletedTasks) {
      if (!ct.assignedToId) continue;
      const existing = completedJobsMap.get(ct.assignedToId) || [];
      existing.push({
        id: ct.id,
        title: ct.title,
        completedAt: ct.completedAt,
        budgetMax: ct.budgetMax,
        budgetMin: ct.budgetMin,
      });
      completedJobsMap.set(ct.assignedToId, existing);
    }
  }

  // 5. Sanitize proposals and bio descriptions against contact leakage
  const applicants: ApplicantData[] = rawApplicants.map((app) => {
    const isThisAppAccepted =
      app.status === "accepted" &&
      booking &&
      booking.taskerId === app.taskerId &&
      isEscrowFunded;

    const sanitizedProposal = maskMessageContent(
      app.proposal || "",
      Boolean(isThisAppAccepted),
    ).cleanContent;

    const sanitizedBio = maskMessageContent(
      app.profileBio || "",
      Boolean(isThisAppAccepted),
    ).cleanContent;

    const sanitizedHeadline = maskMessageContent(
      app.taskerHeadline || "",
      Boolean(isThisAppAccepted),
    ).cleanContent;

    const taskerReviews = reviewsMap.get(app.taskerId) || [];
    const taskerCompleted = completedJobsMap.get(app.taskerId) || [];

    const computedAverageRating =
      taskerReviews.length > 0
        ? Math.round(
            (taskerReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              taskerReviews.length) *
              10,
          ) / 10
        : app.profileRating != null
          ? Number(app.profileRating)
          : null;

    const computedReviewsCount =
      taskerReviews.length > 0
        ? taskerReviews.length
        : app.profileReviews != null
          ? Number(app.profileReviews)
          : 0;

    const computedTasksCount =
      taskerCompleted.length > 0
        ? taskerCompleted.length
        : app.profileTasksCount != null
          ? Number(app.profileTasksCount)
          : 0;

    return {
      id: app.id,
      taskId: app.taskId,
      taskerId: app.taskerId,
      taskerName: app.taskerName || "Lagos Tasker",
      taskerImage: app.taskerAvatar,
      proposedPrice: Number(app.proposedPrice) || 0,
      currency: app.currency || "NGN",
      proposal: sanitizedProposal,
      estimatedDuration: app.estimatedDuration,
      status: app.status as ApplicantData["status"],
      createdAt: app.createdAt,
      reviews: taskerReviews,
      completedJobs: taskerCompleted,
      tasker: {
        userId: app.taskerId,
        name: app.taskerName || "Lagos Tasker",
        avatarUrl: app.taskerAvatar,
        city: app.profileCity,
        state: app.profileState || "Lagos",
        lga: app.profileCity,
        bio: sanitizedBio,
        headline: sanitizedHeadline,
        hourlyRate: app.taskerHourlyRate ? Number(app.taskerHourlyRate) : null,
        averageRating: computedAverageRating,
        totalReviews: computedReviewsCount,
        completedTasksCount: computedTasksCount,
        isVerified: Boolean(app.taskerVerified),
        skills: app.profileSkills || [],
        reviews: taskerReviews,
        completedJobs: taskerCompleted,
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
  const escrowFee = agreedPrice !== null ? Math.round(agreedPrice * ESCROW_FEE_RATE) : 0;
  const netPayout = agreedPrice !== null ? Math.max(0, agreedPrice - escrowFee) : 0;
  const initialBudgetDisplay = formatTaskBudget(task.budgetMin, task.budgetMax);

  return (
    <main className="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8 space-y-4 sm:space-y-6">
      {/* ── 1. RESPONSIVE BREADCRUMB ── */}
      <nav aria-label="Breadcrumb" className="flex items-center justify-between text-xs font-medium">
        <Link
          href="/my-tasks"
          className="inline-flex min-h-11 items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 transition-colors hover:text-[#087F5B] active:scale-95 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to My Tasks</span>
        </Link>

        {applicants.length > 0 && (
          <Link
            href={`/my-tasks/${taskId}/applicants`}
            className="inline-flex min-h-11 items-center gap-1 font-bold text-[#087F5B] dark:text-emerald-400 hover:underline"
          >
            <span>Review Offers ({applicants.length})</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </nav>

      {/* ── 2. TASK SPECIFICATION CARD ── */}
      <header className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="outline" className="capitalize font-semibold text-slate-700 dark:text-slate-300">
                {(task.categoryId || "General Task").replace(/_/g, " ")}
              </Badge>
              <Badge
                variant={isAssigned ? "default" : "secondary"}
                className={`capitalize font-bold ${
                  isAssigned ? "bg-[#087F5B] text-white" : ""
                }`}
              >
                {task.status.replace(/_/g, " ")}
              </Badge>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-bold text-[#087F5B] dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span>100% Escrow Protected</span>
              </span>
            </div>

            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-snug">
              {task.title}
            </h1>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 md:pt-0 md:border-t-0 shrink-0">
            {task.status === "open" && (
              <Button
                asChild
                variant="outline"
                className="min-h-11 flex-1 sm:flex-initial gap-1.5 rounded-xl text-xs font-bold active:scale-95"
              >
                <Link href={`/my-tasks/${taskId}/edit`}>
                  <FileEdit className="h-3.5 w-3.5" />
                  <span>Edit Task</span>
                </Link>
              </Button>
            )}

            {booking && (
              <Button
                asChild
                className="min-h-11 flex-1 sm:flex-initial gap-1.5 rounded-xl bg-[#087F5B] hover:bg-[#066347] text-xs font-bold text-white shadow-xs active:scale-95"
              >
                <Link href={`/bookings/${booking.id}`}>
                  <span>Booking Workspace</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Task Description */}
        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Task Description
          </h2>
          <p className="mt-1.5 whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {task.description}
          </p>
        </div>

        {/* Semantic Specification Cards */}
        <dl className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
              {hasAgreedPrice && <Lock className="h-3.5 w-3.5 text-[#087F5B]" />}
              <span>{hasAgreedPrice ? "Agreed Job Price" : "Client Stated Budget"}</span>
            </dt>
            <dd className="mt-0.5 text-base sm:text-lg font-black tabular-nums text-slate-900 dark:text-white">
              {hasAgreedPrice && agreedPrice !== null
                ? formatMoney(agreedPrice, "NGN")
                : initialBudgetDisplay}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Location</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
              <MapPin className="h-3.5 w-3.5 text-[#087F5B] shrink-0" />
              <span className="truncate">
                {task.locationType === "online" || task.locationType === "remote"
                  ? "Remote / Online"
                  : `${task.city ? `${task.city}, ` : ""}${task.state || "Lagos"}`}
              </span>
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <dt className="font-semibold text-slate-500 dark:text-slate-400">Due Date</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
              <Calendar className="h-3.5 w-3.5 text-[#087F5B] shrink-0" />
              <span>
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString("en-GB", {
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

      {/* ── 3. ESCROW GUARANTEE BANNER ── */}
      <div
        role="note"
        aria-label="Escrow Protection Guarantee"
        className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-50/90 p-3 sm:p-4 text-xs text-slate-800 shadow-xs dark:bg-emerald-950/40 dark:text-slate-200"
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#087F5B] dark:text-emerald-400" />
        <div className="leading-relaxed">
          <strong className="font-bold text-emerald-800 dark:text-emerald-300">
            10% Escrow Protection:
          </strong>{" "}
          When you accept a quote, funds are safely secured in escrow. Phone calls and direct off-app communication unlock only after funding, and payout is released only when you inspect and approve the completed job.
        </div>
      </div>

      {/* ── 4. PROPOSALS SECTION ── */}
      <section aria-labelledby="proposals-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#087F5B] dark:text-emerald-400" />
            <h2
              id="proposals-heading"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight"
            >
              Proposals & Quotes ({applicants.length})
            </h2>
          </div>

          {applicants.length > 0 && (
            <Button
              asChild
              variant="outline"
              className="min-h-11 self-start sm:self-auto text-xs font-bold active:scale-95"
            >
              <Link href={`/my-tasks/${taskId}/applicants`}>
                <span>Compare All Quotes</span>
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>

        {applicants.length > 0 ? (
          <div className="space-y-3 sm:space-y-4">
            {applicants.map((applicant) => (
              <ApplicantCard
                key={applicant.id}
                applicant={applicant}
                taskTitle={task.title}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/50 sm:p-12">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#087F5B] dark:bg-emerald-950/60 dark:text-emerald-400">
              <Clock className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Awaiting Tasker Proposals
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Your task is live on the marketplace. Verified Lagos artisans will submit their proposals and price quotes shortly.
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