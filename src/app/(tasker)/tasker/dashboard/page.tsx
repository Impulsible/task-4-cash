// src/app/(tasker)/tasker/dashboard/page.tsx
export const instant = false;

import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect, RedirectType } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import {
  tasks,
  applications,
  categories,
  taskerProfiles,
  bookings,
  reviews,
  users,
} from "@/db/schema";
import { eq, desc, and, or, ilike, inArray, sql } from "drizzle-orm";
import {
  Briefcase,
  Clock,
  CheckCircle2,
  MapPin,
  Calendar,
  Eye,
  Send,
  Star,
  Sparkles,
  FileCheck,
  Search,
  ArrowUpRight,
  ShieldCheck,
  UserCheck,
  Lock,
  ChevronRight,
  Wallet,
  Activity,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  XCircle,
  RotateCcw,
} from "lucide-react";
import {
  formatNaira,
  formatTaskBudget,
  normalizeNaira,
} from "@/lib/payments/money";
import { maskAntiCircumventionContact } from "@/lib/security/anti-circumvention";

export const metadata: Metadata = {
  title: "Tasker Workspace | Task4Cash Lagos",
  description:
    "Manage your Lagos tasker quotes, active bookings, profile credentials, and guaranteed 90% net escrow payouts.",
  alternates: {
    canonical: "/tasker/dashboard",
  },
};

const TASKER_PAYOUT_RATE = 0.9;
const MAX_REVISIONS = 2;

/**
 * Timeout safeguard: Prevents queries from hanging indefinitely and freezing Next.js
 */
async function withTimeout<T>(promise: Promise<T>, timeoutMs = 6000, fallback: T): Promise<T> {
  let timeoutHandle: NodeJS.Timeout;
  const timeoutPromise = new Promise<T>((resolve) => {
    timeoutHandle = setTimeout(() => {
      console.warn(`[Dashboard DB Warning] A query timed out after ${timeoutMs}ms.`);
      resolve(fallback);
    }, timeoutMs);
  });

  return Promise.race([
    promise.then((res) => {
      clearTimeout(timeoutHandle);
      return res;
    }),
    timeoutPromise,
  ]).catch((err) => {
    clearTimeout(timeoutHandle);
    console.error("[Dashboard DB Error]:", err);
    return fallback;
  });
}

interface QuoteStatusConfig {
  label: string;
  badgeClass: string;
  dotClass: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
}

function getQuoteStatusConfig(offer: {
  status: string | null;
  taskStatus: string | null;
  bookingStatus: string | null;
}): QuoteStatusConfig {
  const isAwaitingDeposit =
    offer.status === "accepted" &&
    offer.bookingStatus === "awaiting_payment";

  const isFunded =
    offer.status === "accepted" &&
    (offer.bookingStatus === "confirmed" ||
      offer.bookingStatus === "in_progress" ||
      offer.bookingStatus === "submitted");

  const isCompleted =
    offer.status === "accepted" &&
    offer.bookingStatus === "completed";

  const isCompetitorHired =
    offer.status !== "accepted" &&
    (offer.taskStatus === "assigned" ||
      offer.taskStatus === "in_progress" ||
      offer.taskStatus === "completed");

  const isRevisionEligible =
    offer.status === "rejected" &&
    offer.taskStatus === "open";

  if (isFunded) {
    return {
      label: "Escrow Funded (Work Ready)",
      badgeClass:
        "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
      dotClass: "bg-emerald-500",
      icon: ShieldCheck,
      iconClass: "text-emerald-600 dark:text-emerald-400",
    };
  }

  if (isAwaitingDeposit) {
    return {
      label: "Awaiting Client Escrow Deposit",
      badgeClass:
        "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700",
      dotClass: "bg-amber-500 animate-pulse",
      icon: Clock,
      iconClass: "text-amber-600 dark:text-amber-400",
    };
  }

  if (isCompleted) {
    return {
      label: "Completed & Paid Out",
      badgeClass:
        "bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
      dotClass: "bg-sky-500",
      icon: CheckCircle2,
      iconClass: "text-sky-600 dark:text-sky-400",
    };
  }

  if (isRevisionEligible) {
    return {
      label: "Counter-Offer Permitted",
      badgeClass:
        "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700",
      dotClass: "bg-amber-500",
      icon: RefreshCw,
      iconClass: "text-amber-600 dark:text-amber-400",
    };
  }

  if (offer.status === "rejected") {
    return {
      label: "Quote Declined",
      badgeClass:
        "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800",
      dotClass: "bg-rose-500",
      icon: XCircle,
      iconClass: "text-rose-600 dark:text-rose-400",
    };
  }

  if (isCompetitorHired) {
    return {
      label: "Competitor Selected",
      badgeClass:
        "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      dotClass: "bg-slate-400",
      icon: XCircle,
      iconClass: "text-slate-400 dark:text-slate-500",
    };
  }

  if (offer.status === "withdrawn") {
    return {
      label: "Quote Withdrawn",
      badgeClass:
        "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
      dotClass: "bg-zinc-400",
      icon: RotateCcw,
      iconClass: "text-zinc-400 dark:text-zinc-500",
    };
  }

  return {
    label: "Under Client Review",
    badgeClass:
      "bg-indigo-50 text-indigo-800 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800",
    dotClass: "bg-indigo-500 animate-pulse",
    icon: Clock,
    iconClass: "text-indigo-600 dark:text-indigo-400",
  };
}

function formatTaskLocation(
  lgaOrCity: string | null | undefined,
  state: string | null | undefined,
  locationType?: string | null | undefined,
): string {
  if (locationType === "remote" || locationType === "online") {
    return "Remote / Online";
  }

  const cleanCity = lgaOrCity?.trim().replace(/\s+/g, " ") || "";
  const cleanState = state?.trim().replace(/\s+/g, " ") || "";
  const stripState = (val: string) => val.replace(/\bstate\b/gi, "").trim();

  const normCity = stripState(cleanCity);
  const normState = stripState(cleanState);

  if (
    (!normCity || normCity.toLowerCase() === "lagos") &&
    (!normState || normState.toLowerCase() === "lagos")
  ) {
    return "Lagos, Nigeria";
  }

  if (normCity.toLowerCase() === normState.toLowerCase()) {
    return normCity ? `${normCity}, Lagos` : "Lagos, Nigeria";
  }

  if (normCity && normState) return `${normCity}, ${normState}`;
  if (normCity) return `${normCity}, Lagos`;
  if (normState) return `${normState}, Nigeria`;

  return "Lagos, Nigeria";
}

function getCategoryBadgeStyle(categoryName: string | null | undefined): string {
  if (!categoryName) {
    return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  }
  const lower = categoryName.toLowerCase();
  if (
    lower.includes("web") ||
    lower.includes("tech") ||
    lower.includes("software") ||
    lower.includes("design") ||
    lower.includes("it")
  ) {
    return "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80";
  }
  if (
    lower.includes("paint") ||
    lower.includes("decor") ||
    lower.includes("art")
  ) {
    return "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80";
  }
  if (
    lower.includes("garden") ||
    lower.includes("grass") ||
    lower.includes("farm") ||
    lower.includes("lawn")
  ) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80";
  }
  if (
    lower.includes("grocery") ||
    lower.includes("shop") ||
    lower.includes("errand") ||
    lower.includes("delivery") ||
    lower.includes("food")
  ) {
    return "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/80";
  }
  if (
    lower.includes("laundry") ||
    lower.includes("iron") ||
    lower.includes("clean") ||
    lower.includes("wash")
  ) {
    return "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80";
  }
  if (
    lower.includes("electric") ||
    lower.includes("plumb") ||
    lower.includes("mechanic") ||
    lower.includes("carpenter") ||
    lower.includes("generator") ||
    lower.includes("ac")
  ) {
    return "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80";
  }
  return "bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/80";
}

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "Flexible";
  const d = new Date(date);
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
  });
}

function getTimeAgo(date: Date | string | null | undefined): string {
  if (!date) return "Recently";
  const now = new Date();
  const past = new Date(date);
  const diffInMinutes = Math.floor(
    (now.getTime() - past.getTime()) / (1000 * 60),
  );

  if (diffInMinutes < 1) return "Just now";
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
}

function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading tasker workspace"
      className="mx-auto max-w-7xl w-full space-y-4 sm:space-y-6 lg:space-y-8 animate-pulse p-4"
    >
      <div className="h-44 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-72 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-80 rounded-3xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

export default function TaskerDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <TaskerDashboardContent />
    </Suspense>
  );
}

async function TaskerDashboardContent() {
  const user = await getCurrentUser();
  if (!user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent("/tasker/dashboard")}`,
      RedirectType.replace,
    );
  }

  // 1. Parallelized database calls with SAFE explicit column selection
  const [
    taskerProfsResult,
    userRecordResult,
    taskerBookingsResult,
    submittedOffersResult,
    availableTasksResult,
  ] = await Promise.all([
    withTimeout(
      db
        .select({
          id: taskerProfiles.id,
          userId: taskerProfiles.userId,
          headline: taskerProfiles.headline,
          hourlyRate: taskerProfiles.hourlyRate,
          isVerified: taskerProfiles.isVerified,
          verificationLevel: taskerProfiles.verificationLevel,
          categories: taskerProfiles.categories,
        })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, user.id))
        .limit(1),
      6000,
      [],
    ),
    withTimeout(
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1),
      6000,
      [],
    ),
    withTimeout(
      db
        .select({
          id: bookings.id,
          taskId: bookings.taskId,
          status: bookings.status,
          agreedPrice: bookings.agreedPrice,
          createdAt: bookings.createdAt,
          updatedAt: bookings.updatedAt,
          taskTitle: tasks.title,
          taskDescription: tasks.description,
          taskCity: tasks.city,
          taskState: tasks.state,
          taskLocationType: tasks.locationType,
          taskDueDate: tasks.dueDate,
          categoryName: categories.name,
        })
        .from(bookings)
        .leftJoin(tasks, eq(bookings.taskId, tasks.id))
        .leftJoin(categories, eq(tasks.categoryId, categories.id))
        .where(eq(bookings.taskerId, user.id))
        .orderBy(desc(bookings.updatedAt)),
      6000,
      [],
    ),
    withTimeout(
      db
        .select({
          offerId: applications.id,
          taskId: applications.taskId,
          status: applications.status,
          createdAt: applications.createdAt,
          proposedPrice: applications.proposedPrice,
          taskTitle: tasks.title,
          taskStatus: tasks.status,
          taskBudgetMin: tasks.budgetMin,
          taskBudgetMax: tasks.budgetMax,
          taskCity: tasks.city,
          taskState: tasks.state,
          taskLocationType: tasks.locationType,
          categoryName: categories.name,
          bookingId: bookings.id,
          bookingStatus: bookings.status,
          bookingAgreedPrice: bookings.agreedPrice,
        })
        .from(applications)
        .leftJoin(tasks, eq(applications.taskId, tasks.id))
        .leftJoin(categories, eq(tasks.categoryId, categories.id))
        .leftJoin(
          bookings,
          and(
            eq(bookings.taskId, applications.taskId),
            eq(bookings.taskerId, applications.taskerId),
          ),
        )
        .where(eq(applications.taskerId, user.id))
        .orderBy(desc(applications.createdAt))
        .limit(10),
      6000,
      [],
    ),
    withTimeout(
      db
        .select({
          id: tasks.id,
          title: tasks.title,
          description: tasks.description,
          budgetMin: tasks.budgetMin,
          budgetMax: tasks.budgetMax,
          budgetType: tasks.budgetType,
          city: tasks.city,
          state: tasks.state,
          locationType: tasks.locationType,
          dueDate: tasks.dueDate,
          createdAt: tasks.createdAt,
          categoryName: categories.name,
        })
        .from(tasks)
        .leftJoin(categories, eq(tasks.categoryId, categories.id))
        .where(
          and(
            eq(tasks.status, "open"),
            or(
              ilike(tasks.state, "%lagos%"),
              ilike(tasks.city, "%lagos%"),
              eq(tasks.locationType, "remote"),
              eq(tasks.locationType, "online"),
            ),
          ),
        )
        .orderBy(desc(tasks.createdAt))
        .limit(6),
      6000,
      [],
    ),
  ]);

  const taskerProf = taskerProfsResult[0] || null;
  const userRecord = userRecordResult[0] || null;
  const taskerBookings = taskerBookingsResult;
  const submittedOffers = submittedOffersResult;
  const availableTasks = availableTasksResult;

  // Verification state logic
  const isTaskerVerified = Boolean(
    taskerProf?.isVerified || taskerProf?.verificationLevel === "verified",
  );

  const taskerLocationDisplay = "Lagos, Nigeria";

  // Bookings breakdown
  const awaitingPaymentBookings = taskerBookings.filter(
    (b) => b.status === "awaiting_payment",
  );
  const activeFundedBookings = taskerBookings.filter(
    (b) =>
      b.status === "confirmed" ||
      b.status === "in_progress" ||
      b.status === "submitted",
  );
  const completedBookings = taskerBookings.filter(
    (b) => b.status === "completed",
  );

  // Review & Rating Aggregation
  const targetIds = [user.id, taskerProf?.id].filter((id): id is string =>
    Boolean(id),
  );
  const reviewStats =
    targetIds.length > 0
      ? await withTimeout(
          db
            .select({
              avgRating: sql<number>`COALESCE(AVG(${reviews.rating})::numeric(2,1), 0.0)::float`,
              totalReviews: sql<number>`COUNT(${reviews.id})::int`,
            })
            .from(reviews)
            .where(inArray(reviews.targetId, targetIds)),
          4000,
          [{ avgRating: 0, totalReviews: 0 }],
        ).then((res) => res[0])
      : { avgRating: 0, totalReviews: 0 };

  const totalReviewsCount = Number(reviewStats?.totalReviews) || 0;
  const avgRatingVal = Number(reviewStats?.avgRating) || 0;
  const hasRealReviews = totalReviewsCount > 0 && avgRatingVal > 0;
  const numericRating = hasRealReviews ? avgRatingVal : 5.0;

  // Financial Calculations (90% Net Tasker Payout, 10% Platform Fee)
  const activeContractsCount = activeFundedBookings.length;
  const pendingQuotesCount = submittedOffers.filter(
    (o) => o.status === "pending",
  ).length;

  const grossEscrowBalance = activeFundedBookings.reduce((acc, job) => {
    return acc + normalizeNaira(job.agreedPrice || 0);
  }, 0);
  const netEscrowPayout = Math.round(grossEscrowBalance * TASKER_PAYOUT_RATE);

  const grossCompletedEarnings = completedBookings.reduce((acc, job) => {
    return acc + normalizeNaira(job.agreedPrice || 0);
  }, 0);
  const netCompletedEarnings = Math.round(
    grossCompletedEarnings * TASKER_PAYOUT_RATE,
  );

  const userEmail = userRecord?.email || user.email || "";
  const userInitial = userRecord?.name
    ? userRecord.name.charAt(0).toUpperCase()
    : user.name
      ? user.name.charAt(0).toUpperCase()
      : userEmail
        ? userEmail.charAt(0).toUpperCase()
        : "T";

  const userAvatar = userRecord?.image || user.image || null;
  const taskerCategory =
    taskerProf?.headline || "General Trades & Artisan Services";

  return (
    <div className="mx-auto max-w-7xl w-full space-y-4 sm:space-y-6 lg:space-y-8 p-4 sm:p-6 lg:p-8">
      {/* ── 1. HERO WORKSPACE HEADER ── */}
      <header className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/10" />

        <div className="relative flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 sm:gap-5 min-w-0">
            <div className="relative shrink-0">
              {userAvatar ? (
                <div className="relative h-14 w-14 sm:h-20 sm:w-20 overflow-hidden rounded-2xl border-2 border-emerald-500/40 shadow-md ring-4 ring-emerald-500/10">
                  <Image
                    src={userAvatar}
                    alt={userRecord?.name || user.name || "Tasker"}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </div>
              ) : (
                <div className="flex h-14 w-14 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-600 to-teal-800 text-xl sm:text-2xl font-black text-white shadow-md ring-4 ring-emerald-500/15">
                  {userInitial}
                </div>
              )}

              {isTaskerVerified ? (
                <div
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md ring-2 ring-white dark:ring-slate-900"
                  title="NIN Verified Lagos Pro"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-white text-emerald-600" />
                </div>
              ) : (
                <div
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-amber-500 text-white shadow-md ring-2 ring-white dark:ring-slate-900"
                  title="Unverified Tasker"
                >
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              )}
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                  {userRecord?.name || user.name || "Tasker Workspace"}
                </h1>

                {isTaskerVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 shadow-xs dark:bg-emerald-950/60 dark:text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Verified Pro
                  </span>
                ) : (
                  <Link
                    href="/profile"
                    prefetch={false}
                    className="inline-flex min-h-11 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 shadow-xs hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-amber-500" />
                    <span>Verify NIN</span>
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-40 sm:max-w-none">
                  {taskerCategory}
                </span>
                <span aria-hidden="true">•</span>
                <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 truncate">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  {taskerLocationDisplay}
                </span>
                <span aria-hidden="true">•</span>
                <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  {numericRating.toFixed(1)} ({totalReviewsCount})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 shrink-0 w-full lg:w-auto">
            <Link
              href="/tasks"
              prefetch={false}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-98"
            >
              <Search className="h-4 w-4" />
              <span>Find Tasks</span>
            </Link>

            <Link
              href="/profile"
              prefetch={false}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span>Edit Profile</span>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── 2. ESCROW AWAITING DEPOSIT ALERT ── */}
      {awaitingPaymentBookings.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-amber-400 bg-amber-50 text-amber-950 shadow-xs dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div className="space-y-0.5 min-w-0">
              <h2 className="text-xs sm:text-sm font-black tracking-tight text-amber-900 dark:text-amber-200">
                Payment Notice: {awaitingPaymentBookings.length} Quote(s) Accepted — Awaiting Client Escrow Deposit
              </h2>
              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                A client accepted your proposal, but <strong>escrow funds have not been deposited yet</strong>. Do not begin work or buy materials until escrow funding is confirmed.
              </p>
            </div>
          </div>

          <Link
            href={`/bookings/${awaitingPaymentBookings[0].id}`}
            prefetch={false}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-amber-800 active:scale-98 dark:bg-amber-600"
          >
            <span>View Booking Status</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* ── 3. METRIC GRID ── */}
      <dl className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-linear-to-br from-white to-emerald-50/40 p-3.5 sm:p-5 shadow-xs dark:border-emerald-500/20 dark:from-slate-900 dark:to-emerald-950/20">
          <div className="flex items-center justify-between">
            <dt className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Net in Escrow (90%)
            </dt>
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
              <Lock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <dd className="text-lg sm:text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 truncate tabular-nums">
              {formatNaira(netEscrowPayout)}
            </dd>
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 truncate">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              Locked &amp; protected
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <dt className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Net Earnings Paid
            </dt>
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <dd className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate tabular-nums">
              {formatNaira(netCompletedEarnings)}
            </dd>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Sent to Nigerian bank
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <dt className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Active Contracts
            </dt>
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <dd className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
              {activeContractsCount}
            </dd>
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              <Activity className="h-3.5 w-3.5 text-blue-500 shrink-0" />
              Escrow funded
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <dt className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Pending Quotes
            </dt>
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <dd className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
              {pendingQuotesCount}
            </dd>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Under client review
            </p>
          </div>
        </div>
      </dl>

      {/* ── 4. ACTIVE CONTRACTS IN PROGRESS ── */}
      <section
        aria-labelledby="active-contracts-heading"
        className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2
              id="active-contracts-heading"
              className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Briefcase className="h-4 w-4" />
              </div>
              <span>Active Contracts &amp; In Progress</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jobs with guaranteed funds securely locked in escrow.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 sm:self-auto">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {activeFundedBookings.length} Funded &amp; Ongoing
          </span>
        </div>

        {activeFundedBookings.length === 0 ? (
          <div className="my-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 sm:p-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs dark:bg-slate-900">
              <Briefcase className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No active funded contracts right now
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Submit competitive quotes on open Lagos tasks to get hired with escrow protection.
            </p>
            <Link
              href="/tasks"
              prefetch={false}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
            >
              <Search className="h-4 w-4" />
              <span>Explore Open Requests</span>
            </Link>
          </div>
        ) : (
          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            {activeFundedBookings.map((job) => {
              const gross = normalizeNaira(job.agreedPrice || 0);
              const netTakeHome = Math.round(gross * TASKER_PAYOUT_RATE);

              return (
                <div
                  key={job.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4 sm:p-5 transition-all hover:border-emerald-500/40 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-900"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${getCategoryBadgeStyle(
                          job.categoryName,
                        )}`}
                      >
                        {job.categoryName || "Tasker Service"}
                      </span>
                      <div className="text-right">
                        <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums block">
                          {formatNaira(netTakeHome)}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          Net Take-home (90%)
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900 line-clamp-1 transition group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400 text-sm sm:text-base">
                        {job.taskTitle}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {job.taskDescription}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1 truncate max-w-40 sm:max-w-none">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        {formatTaskLocation(
                          job.taskCity,
                          job.taskState,
                          job.taskLocationType,
                        )}
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Due {formatDate(job.taskDueDate)}
                      </span>
                    </div>

                    <Link
                      href={`/bookings/${job.id}`}
                      prefetch={false}
                      className="flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-xs font-bold text-slate-900 shadow-xs border border-slate-300 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                    >
                      <span>Manage Workspace &amp; Deliver Work</span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 5. SUBMITTED QUOTES TRACKER ── */}
      <section
        aria-labelledby="submitted-quotes-heading"
        className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2
              id="submitted-quotes-heading"
              className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                <FileCheck className="h-4 w-4" />
              </div>
              <span>Submitted Quotes &amp; Proposals</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track proposals, submit counter-offers (max {MAX_REVISIONS}), and inspect escrow statuses.
            </p>
          </div>

          <Link
            href="/my-applications"
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 self-start sm:self-auto"
          >
            <span>View All ({submittedOffers.length})</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {submittedOffers.length === 0 ? (
          <div className="my-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 sm:p-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs dark:bg-slate-900">
              <Send className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No quotes submitted yet
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Browse matching tasks below and send your first quotation.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {submittedOffers.map((offer) => {
              const proposedAmount = normalizeNaira(offer.proposedPrice || 0);
              const netTakeHome = Math.round(proposedAmount * TASKER_PAYOUT_RATE);
              const statusCfg = getQuoteStatusConfig(offer);
              const StatusIcon = statusCfg.icon;

              const isRevisionEligible =
                offer.status === "rejected" &&
                offer.taskStatus === "open";

              return (
                <div
                  key={offer.offerId}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {offer.taskTitle || "Lagos Task"}
                      </span>
                      {offer.categoryName && (
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeStyle(
                            offer.categoryName,
                          )}`}
                        >
                          {offer.categoryName}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Quote:{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {formatNaira(proposedAmount)}
                        </strong>{" "}
                        (Net: {formatNaira(netTakeHome)})
                      </span>
                      <span aria-hidden="true">•</span>
                      <span>
                        Client Budget:{" "}
                        {formatTaskBudget(
                          offer.taskBudgetMin,
                          offer.taskBudgetMax,
                        )}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span>{getTimeAgo(offer.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold shadow-2xs ${statusCfg.badgeClass}`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${statusCfg.dotClass}`}
                      />
                      <StatusIcon className={`h-3.5 w-3.5 shrink-0 ${statusCfg.iconClass}`} />
                      <span>{statusCfg.label}</span>
                    </span>

                    {isRevisionEligible ? (
                      <Link
                        href={`/tasks/${offer.taskId}/make-offer`}
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 transition"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Revise Quote</span>
                      </Link>
                    ) : (
                      <Link
                        href={
                          offer.bookingId
                            ? `/bookings/${offer.bookingId}`
                            : `/tasks/${offer.taskId}`
                        }
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Eye className="h-4 w-4 text-slate-400" />
                        <span>
                          {offer.bookingId ? "View Workspace" : "View Task"}
                        </span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 6. OPEN CLIENT REQUESTS IN LAGOS ── */}
      <section
        aria-labelledby="open-requests-heading"
        className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2
              id="open-requests-heading"
              className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <span>Open Client Requests in Lagos</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Direct client requests ready for competitive quotes.
            </p>
          </div>

          <Link
            href="/tasks"
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 self-start sm:self-auto"
          >
            <span>Explore All Tasks</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {availableTasks.length === 0 ? (
          <div className="my-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 sm:p-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs dark:bg-slate-900">
              <MapPin className="h-6 w-6 text-amber-500" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No open requests in Lagos right now
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              New client tasks are posted regularly. Check back soon.
            </p>
          </div>
        ) : (
          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {availableTasks.map((task) => (
              <div
                key={task.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs transition-all hover:border-emerald-500/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider shadow-xs ${getCategoryBadgeStyle(
                        task.categoryName,
                      )}`}
                    >
                      {task.categoryName || "Tasker Service"}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {getTimeAgo(task.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 line-clamp-1 transition group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                    {task.title}
                  </h3>

                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {maskAntiCircumventionContact(task.description || "")}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Target Budget
                    </span>
                    <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatTaskBudget(task.budgetMin, task.budgetMax)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1 truncate max-w-40 sm:max-w-none">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      {formatTaskLocation(
                        task.city,
                        task.state,
                        task.locationType,
                      )}
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(task.dueDate)}
                    </span>
                  </div>

                  <Link
                    href={`/tasks/${task.id}/make-offer`}
                    prefetch={false}
                    className="inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-98"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Proposal</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 7. FINTECH ESCROW VAULT GUARANTEE BANNER ── */}
      <footer className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-linear-to-br from-emerald-950 via-slate-900 to-slate-950 p-4 sm:p-6 lg:p-8 text-white shadow-lg">
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-emerald-500/10 blur-2xl" />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 shadow-inner">
              <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm sm:text-base font-black">
                100% Escrow Protection with 90% Net Take-Home Payout
              </h3>
              <p className="max-w-2xl text-xs leading-relaxed text-emerald-200/80">
                Client funds are locked securely in escrow before you begin work.
                Upon dual milestone completion, exactly 90% of the agreed quote is deposited
                directly into your verified Nigerian bank account (10% platform escrow fee).
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-2 sm:gap-3 border-t border-white/10 pt-4 sm:pt-5 sm:grid-cols-3 text-xs font-medium text-emerald-100/90">
          <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 border border-white/10">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Guaranteed payouts upon dual completion approval</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 border border-white/10">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Structured counter-offers (up to 2 revisions on open tasks)</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 border border-white/10">
            <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
            <span>Deliver quality craft to rank higher for Lagos leads</span>
          </div>
        </div>
      </footer>
    </div>
  );
}