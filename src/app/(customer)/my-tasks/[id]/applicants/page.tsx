import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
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
} from "lucide-react";
import { maskMessageContent } from "@/lib/security/anti-circumvention";

interface ApplicantsPageProps {
  params: Promise<{ id: string }>;
}

function formatTaskBudget(minVal: string | null, maxVal: string | null) {
  const min = minVal ? Number(minVal) : null;
  const max = maxVal ? Number(maxVal) : null;

  if (min && max) {
    if (min === max) return `₦${min.toLocaleString()}`;
    return `₦${min.toLocaleString()} - ₦${max.toLocaleString()}`;
  }
  if (min) return `₦${min.toLocaleString()}`;
  if (max) return `₦${max.toLocaleString()}`;
  return "Negotiable";
}

function ApplicantsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 animate-pulse space-y-6">
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-40 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-12 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-4 pt-4">
        <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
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

  // 1. Fetch real applicant data with revision count and rejection reason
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

  // 2. Map dynamically and sanitize proposal texts / bios against contact leakage
  const applicants: (ApplicantData & {
    revisionCount?: number;
    rejectionReason?: string | null;
  })[] = rawApplicants.map((app) => {
    const isThisAppAccepted =
      app.status === "accepted" &&
      booking &&
      booking.taskerId === app.taskerId &&
      isEscrowFunded;

    // 🛡️ ANTI-CIRCUMVENTION: Mask contact info until Escrow is funded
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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-4">
        <Link
          href={`/my-tasks/${taskId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to task details
        </Link>
      </nav>

      {/* Task Summary Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className="capitalize text-xs font-medium"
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
                className="capitalize text-xs"
              >
                {task.status.replace(/_/g, " ")}
              </Badge>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                10% Escrow Protected
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {task.title}
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-t border-slate-100 dark:border-slate-800 pt-3 md:border-t-0 md:pt-0">
            {hasAgreedPrice && agreedPrice !== null ? (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/70 p-3 sm:text-right dark:border-emerald-800/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-1.5 sm:justify-end">
                  <Lock className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Agreed Contract Price
                  </span>
                </div>
                <p className="text-xl font-black text-emerald-700 dark:text-emerald-400">
                  ₦{agreedPrice.toLocaleString()}
                </p>
                <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 font-medium">
                  10% Escrow Fee: ₦{escrowFee.toLocaleString()} | Tasker Net: ₦
                  {netPayout.toLocaleString()}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Client Budget
                </p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {initialBudgetDisplay}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {task.locationType === "online"
                ? "Remote / Online"
                : `${task.lga ? `${task.lga}, ` : ""}${task.state || "Nigeria"}`}
            </span>
          </div>
          {task.dueDate && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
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
            <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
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
      </div>

      {/* 10% Escrow Guarantee Pill */}
      <div className="mb-6 flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-50 dark:bg-emerald-950/40 p-3.5 text-xs text-slate-800 dark:text-slate-200">
        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <div>
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            10% Escrow Protection Guarantee:
          </span>{" "}
          When you accept a quote, your payment is secured in escrow. A 10%
          platform escrow fee is deducted, and 90% net take-home payout is
          released to the tasker only after you inspect and approve the
          completed task.
        </div>
      </div>

      {/* Applicants Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Tasker Offers ({applicants.length})
            </h2>
          </div>
        </div>

        {/* Accepted / Assigned Tasker Banner */}
        {acceptedApplicant && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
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
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-12 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mb-3">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No active proposals yet
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                Verified taskers are reviewing your task. You will be notified
                as soon as proposals and quotes are submitted.
              </p>
            </div>
          )
        )}

        {/* Other / Rejected / Withdrawn Applicants */}
        {otherApplicants.length > 0 && (
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
              Declined or Inactive Offers ({otherApplicants.length})
            </h3>
            <div className="space-y-3 opacity-75">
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
      </div>
    </div>
  );
}

export default function ApplicantsPage({ params }: ApplicantsPageProps) {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <ApplicantsContent params={params} />
    </Suspense>
  );
}
