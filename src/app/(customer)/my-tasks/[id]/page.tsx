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
} from "lucide-react";
interface PageProps {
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

function TaskDetailSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 animate-pulse space-y-6">
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-56 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-4 pt-4">
        <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

async function TaskDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: taskId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?callbackUrl=/my-tasks/${taskId}`);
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

  // 🛡️ ANTI-CIRCUMVENTION: Dynamically mask phone numbers and WhatsApp in proposal pitches & bios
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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </nav>

      {/* Main Task Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2">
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {task.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {task.status === "open" && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 min-h-11 sm:min-h-9"
              >
                <Link href={`/tasks/${taskId}/edit`}>
                  <FileEdit className="h-3.5 w-3.5" />
                  Edit Task
                </Link>
              </Button>
            )}
            {booking && (
              <Button
                asChild
                size="sm"
                className="gap-1.5 min-h-11 sm:min-h-9 bg-[#087F5B] hover:bg-[#066347]"
              >
                <Link href={`/bookings/${booking.id}`}>
                  View Booking Workspace
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Task Description
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
            {task.description}
          </p>
        </div>

        {/* Task Details Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
              {hasAgreedPrice && (
                <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span>
                {hasAgreedPrice ? "Agreed Job Price" : "Client Budget"}
              </span>
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100">
              {hasAgreedPrice && agreedPrice !== null
                ? `₦${agreedPrice.toLocaleString()}`
                : initialBudgetDisplay}
            </span>
            {hasAgreedPrice && agreedPrice !== null && (
              <span className="block mt-0.5 text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                Net Payout: ₦{netPayout.toLocaleString()} (10% fee: ₦
                {escrowFee.toLocaleString()})
              </span>
            )}
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3">
            <span className="text-slate-500 dark:text-slate-400 block font-medium">
              Location
            </span>
            <div className="mt-0.5 flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
              <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                {task.locationType === "online"
                  ? "Remote / Online"
                  : `${task.lga ? `${task.lga}, ` : ""}${task.state || "Nigeria"}`}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3">
            <span className="text-slate-500 dark:text-slate-400 block font-medium">
              Due Date
            </span>
            <div className="mt-0.5 flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
              <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Flexible"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Escrow Guarantee Pill */}
      <div className="mt-6 flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-50 dark:bg-emerald-950/40 p-3.5 text-xs text-slate-800 dark:text-slate-200">
        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <div>
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            10% Escrow Protection:
          </span>{" "}
          When you accept a quote, funds are locked securely in escrow. A 10%
          platform escrow fee is deducted, and 90% net take-home payout is
          released to the tasker only after you inspect and approve the
          completed job.
        </div>
      </div>

      {/* Proposals Section */}
      <div className="mt-8 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Proposals & Quotes ({applicants.length})
            </h2>
          </div>
          {applicants.length > 0 && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="text-xs min-h-11 sm:min-h-9"
            >
              <Link href={`/my-tasks/${taskId}/applicants`}>
                Full Review Mode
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
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-12 px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mb-3">
              <Clock className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Awaiting Tasker Proposals
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              Your task is live on the marketplace. Verified taskers will submit
              their proposals shortly.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CustomerTaskDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<TaskDetailSkeleton />}>
      <TaskDetailContent params={params} />
    </Suspense>
  );
}

function maskMessageContent(
  content: string,
  isThisAppAccepted: boolean,
): { cleanContent: string } {
  if (isThisAppAccepted || !content) {
    return { cleanContent: content };
  }

  let cleanContent = content;

  // Hide direct URLs, including WhatsApp and social-media links.
  cleanContent = cleanContent.replace(
    /\b(?:https?:\/\/|www\.)[^\s<]+/gi,
    "[Link Hidden]",
  );

  // Hide email addresses.
  cleanContent = cleanContent.replace(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    "[Email Hidden]",
  );

  // Hide Nigerian phone numbers, with or without country code and separators.
  cleanContent = cleanContent.replace(
    /(?:\+?234[-.\s]?[789]\d(?:[-.\s]?\d){7,9}|0[789]\d(?:[-.\s]?\d){7,9}|\+?[1-9]\d(?:[-.\s]?\d){8,12})\b/g,
    "[Phone Number Hidden]",
  );

  // Mask WhatsApp-specific text when written without a link or phone number.
  cleanContent = cleanContent.replace(
    /\b(?:wa\.me|whatsapp(?:\.com)?|whats app)\b/gi,
    "[Messaging App Hidden]",
  );

  // Social handles are also a common way to move a conversation off-platform.
  cleanContent = cleanContent.replace(
    /(?<!\w)@[A-Z0-9_]{2,}(?!\w)/gi,
    "[Social Handle Hidden]",
  );

  return { cleanContent };
}
