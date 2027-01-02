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
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ChevronRight,
} from "lucide-react";
import { maskMessageContent } from "@/lib/security/anti-circumvention";
import { formatMoney } from "@/lib/payments/money";

interface ApplicantsPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ filter?: string }>;
}

export async function generateMetadata({
  params,
}: ApplicantsPageProps): Promise<Metadata> {
  await params;
  return {
    title: `Task Proposals & Quotes | TASK 4 CASH Lagos`,
    description: "Review verified Lagos tasker quotes and safely fund escrow milestones.",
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

function ApplicantsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 py-3 sm:py-6 animate-pulse space-y-4 sm:space-y-6">
      <div className="h-9 w-32 sm:w-48 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-7 w-64 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-12 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
      <div className="h-14 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-3 pt-2">
        <div className="h-6 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

async function ApplicantsContent({
  params,
  searchParams,
}: ApplicantsPageProps) {
  const [{ id: taskId }] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve({ filter: "all" }),
  ]);

  const user = await getCurrentUser();

  if (!user) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/my-tasks/${taskId}/applicants`)}`,
    );
  }

  // 1. Fetch Task
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task) {
    notFound();
  }

  if (
    String(task.customerId).trim().toLowerCase() !==
    String(user.id).trim().toLowerCase()
  ) {
    notFound();
  }

  // 2. Fetch Associated Booking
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

  // 3. Fetch Applicants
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
    // Reviews targeting these taskers (using targetId)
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

  // 5. Map applicants with accurate dynamic stats & anti-circumvention sanitization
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
  const escrowFee = agreedPrice !== null ? Math.round(agreedPrice * ESCROW_FEE_RATE) : 0;
  const netPayout = agreedPrice !== null ? Math.max(0, agreedPrice - escrowFee) : 0;
  const initialBudgetDisplay = formatTaskBudget(task.budgetMin, task.budgetMax);

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 py-3 sm:py-6">
      {/* ── 1. BREADCRUMB ── */}
      <nav aria-label="Breadcrumb" className="mb-3 sm:mb-4 flex items-center justify-between text-xs font-medium">
        <div className="sm:hidden">
          <Link
            href={`/my-tasks/${taskId}`}
            className="inline-flex min-h-11 items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Task Details</span>
          </Link>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <Link
            href="/my-tasks"
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            My Tasks
          </Link>
          <span className="text-slate-300 dark:text-slate-700">/</span>
          <Link
            href={`/my-tasks/${taskId}`}
            className="hover:text-slate-900 dark:hover:text-white transition-colors truncate max-w-44"
          >
            {task.title}
          </Link>
          <span className="text-slate-300 dark:text-slate-700">/</span>
          <span className="font-bold text-slate-900 dark:text-white">Proposals</span>
        </div>

        <Link
          href={`/my-tasks/${taskId}`}
          className="text-xs font-bold text-[#087F5B] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 min-h-11 py-2"
        >
          <span>View Task Specs</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </nav>

      {/* ── 2. TASK SUMMARY BANNER ── */}
      <header className="mb-4 sm:mb-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-3.5 md:flex-row md:items-start md:justify-between">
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
                <span>10% Escrow Protection</span>
              </span>
            </div>

            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-snug">
              {task.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                <span>
                  {task.locationType === "online"
                    ? "Remote / Online"
                    : `${task.lga ? `${task.lga}, ` : ""}${task.state || "Lagos"}`}
                </span>
              </div>
              {task.dueDate && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                  <span>
                    Due:{" "}
                    {new Date(task.dueDate).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0" />
                <span>
                  Posted:{" "}
                  {new Date(task.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0 w-full sm:w-auto border-t border-slate-100 pt-3 dark:border-slate-800 md:border-t-0 md:pt-0">
            {hasAgreedPrice && agreedPrice !== null ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/80 p-3 dark:border-emerald-800/40 dark:bg-emerald-950/30 sm:min-w-56">
                <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  <Lock className="h-3 w-3" />
                  <span>Agreed Contract Price</span>
                </div>
                <p className="mt-0.5 text-xl sm:text-2xl font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatMoney(agreedPrice, "NGN")}
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-2 border-t border-emerald-200/60 pt-1.5 text-[11px] dark:border-emerald-800/40">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Escrow (10%):</span>{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{formatMoney(escrowFee, "NGN")}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Tasker Net:</span>{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">{formatMoney(netPayout, "NGN")}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40 sm:min-w-44 sm:text-right">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Client Stated Budget
                </span>
                <p className="mt-0.5 text-lg sm:text-xl font-black tabular-nums text-slate-900 dark:text-white">
                  {initialBudgetDisplay}
                </p>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── 3. ESCROW GUARANTEE BANNER ── */}
      <div
        role="note"
        aria-label="Escrow Protection Guarantee"
        className="mb-4 sm:mb-6 flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/90 p-3 sm:p-4 text-xs text-slate-800 shadow-xs dark:bg-emerald-950/40 dark:text-slate-200"
      >
        <ShieldCheck className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#087F5B] dark:text-emerald-400" />
        <div className="leading-relaxed">
          <strong className="font-bold text-emerald-800 dark:text-emerald-300">
            Escrow Protection Active:
          </strong>{" "}
          When you accept an offer, funds are safely held in escrow. Tasker phone numbers unlock only after funding, and payout is released only when you inspect and approve the work.
        </div>
      </div>

      {/* ── 4. APPLICANTS LIST ── */}
      <section aria-labelledby="proposals-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#087F5B] dark:text-emerald-400" />
            <h2
              id="proposals-heading"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight"
            >
              Tasker Offers ({applicants.length})
            </h2>
          </div>

          {applicants.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                {pendingApplicants.length} Awaiting Review
              </span>
              {acceptedApplicant && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold">
                  1 Hired
                </span>
              )}
            </div>
          )}
        </div>

        {/* ACCEPTED / HIRED TASKER */}
        {acceptedApplicant && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#087F5B] dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Accepted Quote (Hired Tasker)</span>
            </div>
            <ApplicantCard
              applicant={acceptedApplicant}
              taskTitle={task.title}
            />
          </div>
        )}

        {/* PENDING APPLICANTS */}
        {pendingApplicants.length > 0 ? (
          <div className="space-y-3 sm:space-y-4">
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
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/50 sm:p-12">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#087F5B] dark:bg-emerald-950/60 dark:text-emerald-400">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                No active proposals yet
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Verified Lagos Taskers are reviewing your task details. Quotes and bids will appear here automatically.
              </p>
            </div>
          )
        )}

        {/* DECLINED OR INACTIVE OFFERS */}
        {otherApplicants.length > 0 && (
          <div className="border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Declined or Inactive Offers ({otherApplicants.length})
            </h3>
            <div className="space-y-2.5">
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

export default function ApplicantsPage({
  params,
  searchParams,
}: ApplicantsPageProps) {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <ApplicantsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}