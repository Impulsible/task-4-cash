/* eslint-disable @typescript-eslint/no-unused-vars */
import { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import {
  tasks,
  applications,
  categories,
  taskerProfiles,
  userVerifications,
  users,
  bookings,
} from "@/db/schema";
import { eq, desc, and, or, ilike } from "drizzle-orm";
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
  ShieldAlert,
} from "lucide-react";
import {
  formatNaira,
  formatTaskBudget,
  normalizeNaira,
} from "@/lib/payments/money";

export const metadata: Metadata = {
  title: "Tasker Workspace | Task4Cash Lagos",
  description:
    "Manage your Lagos tasker quotes, active bookings, profile credentials, and guaranteed escrow payouts.",
};

// ── SMART NIGERIAN LOCATION PARSER ──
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

  if (normCity && normState) {
    return `${normCity}, ${normState}`;
  }

  if (normCity) {
    return `${normCity}, Lagos`;
  }

  if (normState) {
    return `${normState}, Nigeria`;
  }

  return "Lagos, Nigeria";
}

// ── DYNAMIC CATEGORY COLOR BADGE MAPPER ──
function getCategoryBadgeStyle(
  categoryName: string | null | undefined,
): string {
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

  if (
    lower.includes("cook") ||
    lower.includes("cater") ||
    lower.includes("photo") ||
    lower.includes("event")
  ) {
    return "bg-pink-50 text-pink-700 border-pink-200/80 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800/80";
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
    <div className="mx-auto max-w-7xl w-full space-y-4 sm:space-y-6 lg:space-y-8 animate-pulse">
      <div className="h-40 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="h-48 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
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
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?redirect=/tasker/dashboard");
  }

  // 1. Fetch user & tasker DB records safely with try/catch fallbacks
  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1)
    .catch(() => []);

  const [taskerProf] = await db
    .select()
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, user.id))
    .limit(1)
    .catch(() => []);

  const verifications = await db
    .select()
    .from(userVerifications)
    .where(eq(userVerifications.userId, user.id))
    .catch(() => []);

  const hasPendingDocs = verifications.some((v) => v.status === "pending");
  const isPendingVerification =
    taskerProf?.verificationLevel === "pending" || hasPendingDocs;

  const hasApprovedDocs = verifications.some((v) => v.status === "approved");

  const isTaskerVerified =
    !isPendingVerification &&
    Boolean(taskerProf?.isVerified) &&
    (verifications.length === 0 ||
      hasApprovedDocs ||
      taskerProf?.verificationLevel === "verified");

  const taskerLocationDisplay = "Lagos, Nigeria";

  // 2. Fetch Tasker Bookings to accurately determine Escrow states
  const taskerBookings = await db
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
    .orderBy(desc(bookings.updatedAt))
    .catch(() => []);

  const awaitingPaymentBookings = taskerBookings.filter(
    (b) => b.status === "awaiting_payment",
  );
  const activeFundedBookings = taskerBookings.filter(
    (b) => b.status === "confirmed" || b.status === "in_progress",
  );
  const completedBookings = taskerBookings.filter(
    (b) => b.status === "completed",
  );

  // 3. Fetch Submitted Applications (Joined with Bookings for exact status)
  const submittedOffers = await db
    .select({
      offerId: applications.id,
      taskId: applications.taskId,
      status: applications.status,
      createdAt: applications.createdAt,
      proposedPrice: applications.proposedPrice,
      taskTitle: tasks.title,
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
    .limit(8)
    .catch(() => []);

  // 4. Fetch Open Lagos Tasks
  const availableTasks = await db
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
    .limit(6)
    .catch(() => []);

  // Financial Calculations
  const activeContractsCount = activeFundedBookings.length;
  const pendingQuotesCount = submittedOffers.filter(
    (o) => o.status === "pending",
  ).length;

  const escrowBalance = activeFundedBookings.reduce((acc, job) => {
    return acc + normalizeNaira(job.agreedPrice || 0);
  }, 0);

  const completedEarnings = completedBookings.reduce((acc, job) => {
    return acc + normalizeNaira(job.agreedPrice || 0);
  }, 0);

  const userEmail = user.email || dbUser?.email || "";
  const userInitial = user.name
    ? user.name.charAt(0).toUpperCase()
    : userEmail
      ? userEmail.charAt(0).toUpperCase()
      : "T";

  const userAvatar = dbUser?.image || user.image || null;

  const taskerCategory =
    taskerProf?.headline ||
    taskerProf?.categories?.[0] ||
    "General Services & Tasker";

  const totalReviewsCount = completedBookings.length;
  const hasRealReviews = totalReviewsCount > 0;
  const numericRating = hasRealReviews ? 5.0 : 0;

  return (
    <div className="mx-auto max-w-7xl w-full space-y-4 sm:space-y-6 lg:space-y-8">
      {/* ── 1. HERO WORKSPACE HEADER ── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/10" />

        <div className="relative flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 sm:gap-5 min-w-0">
            <div className="relative shrink-0">
              {userAvatar ? (
                <div className="relative h-14 w-14 sm:h-20 sm:w-20 overflow-hidden rounded-2xl border-2 border-emerald-500/40 shadow-md ring-4 ring-emerald-500/10">
                  <Image
                    src={userAvatar}
                    alt={user.name || "Tasker"}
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
                  title={
                    isPendingVerification
                      ? "Verification Pending Admin Review"
                      : "Unverified Tasker"
                  }
                >
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
              )}
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                  {user.name || "Tasker Workspace"}
                </h1>

                {isTaskerVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-0.5 text-[10px] sm:text-xs font-bold text-emerald-700 shadow-xs dark:bg-emerald-950/60 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Verified Pro
                  </span>
                ) : isPendingVerification ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-50 px-2.5 py-0.5 text-[10px] sm:text-xs font-bold text-amber-700 shadow-xs dark:bg-amber-950/60 dark:text-amber-300">
                    <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-600 dark:text-amber-400" />
                    Pending Review
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] sm:text-xs font-bold text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">
                    <UserCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400" />
                    Unverified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-35 sm:max-w-none">
                  {taskerCategory}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 truncate">
                  <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-600 shrink-0" />
                  {taskerLocationDisplay}
                </span>
                <span>•</span>
                {hasRealReviews ? (
                  <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                    {numericRating.toFixed(1)} ({totalReviewsCount})
                  </span>
                ) : (
                  <span className="text-slate-400">New Tasker</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 shrink-0 w-full lg:w-auto">
            <Link
              href="/tasks"
              prefetch={false}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-98"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Find Tasks</span>
            </Link>

            <Link
              href="/profile"
              prefetch={false}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span>Edit Profile</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* ── 2. CRITICAL ESCROW PAYMENT WARNING BANNER (IF AWAITING CLIENT PAYMENT) ── */}
      {awaitingPaymentBookings.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-amber-400 bg-amber-50/90 text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100 shadow-sm"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div className="space-y-0.5 min-w-0">
              <h3 className="text-xs sm:text-sm font-black tracking-tight text-amber-900 dark:text-amber-200">
                Payment Notice: {awaitingPaymentBookings.length} Quote(s) Accepted — Awaiting Client Deposit
              </h3>
              <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                A client accepted your quote, but <strong>escrow funds are not deposited yet</strong>. Do not travel to the site, buy materials, or begin work until payment is confirmed.
              </p>
            </div>
          </div>

          <Link
            href={`/bookings/${awaitingPaymentBookings[0].id}`}
            prefetch={false}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-amber-800 active:scale-98 dark:bg-amber-600"
          >
            <span>View Booking Status</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* ── 3. DYNAMIC VERIFICATION NOTIFICATION BANNER ── */}
      {!isTaskerVerified && (
        <div
          role="status"
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border shadow-xs transition-all ${
            isPendingVerification
              ? "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
              : "border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100"
          }`}
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isPendingVerification
                  ? "bg-amber-200/70 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                  : "bg-emerald-200/70 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
              }`}
            >
              {isPendingVerification ? (
                <Clock className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>

            <div className="space-y-0.5 min-w-0">
              <h3 className="text-xs sm:text-sm font-black tracking-tight">
                {isPendingVerification
                  ? "NIN Verification In Progress"
                  : "Boost Client Inquiries with NIN Verification"}
              </h3>
              <p className="text-[11px] sm:text-xs opacity-90 leading-relaxed">
                {isPendingVerification
                  ? "Your credentials are currently under manual compliance review. You will receive an alert once your Pro Badge is active."
                  : "Verified Taskers in Lagos receive up to 3.5x more direct proposal acceptances and priority placement."}
              </p>
            </div>
          </div>

          <Link
            href="/profile/verification"
            prefetch={false}
            className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition-all active:scale-98 ${
              isPendingVerification
                ? "bg-amber-700 text-white hover:bg-amber-800 dark:bg-amber-600"
                : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20"
            }`}
          >
            <span>
              {isPendingVerification ? "View Status" : "Verify NIN Now"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* ── 4. METRIC GRID ── */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-linear-to-br from-white to-emerald-50/40 p-3.5 sm:p-5 shadow-xs dark:border-emerald-500/20 dark:from-slate-900 dark:to-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              In Escrow
            </span>
            <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
              <Lock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-lg sm:text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 truncate tabular-nums">
              {formatNaira(escrowBalance)}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-emerald-700 dark:text-emerald-400 truncate">
              <ShieldCheck className="h-3 w-3 shrink-0" />
              Guaranteed payment
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Earned
            </span>
            <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate tabular-nums">
              {formatNaira(completedEarnings)}
            </div>
            <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              Paid to bank
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Contracts
            </span>
            <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
              {activeContractsCount}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              <Activity className="h-3 w-3 text-blue-500 shrink-0" />
              Escrow funded
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pending Quotes
            </span>
            <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
              {pendingQuotesCount}
            </div>
            <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              Under client review
            </p>
          </div>
        </div>
      </div>

      {/* ── 5. ACTIVE CONTRACTS IN PROGRESS (FUNDED ESCROW) ── */}
      <section className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Briefcase className="h-4 w-4" />
              </div>
              <span>Active Contracts &amp; In Progress</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jobs with guaranteed funds securely locked in escrow.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 sm:self-auto">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {activeFundedBookings.length} Funded &amp; Ongoing
          </span>
        </div>

        {activeFundedBookings.length === 0 ? (
          <div className="my-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 sm:p-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs dark:bg-slate-900">
              <Briefcase className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No active funded contracts right now
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Submit competitive bids on open Lagos Client requests to get hired with escrow protection.
            </p>
            <Link
              href="/tasks"
              prefetch={false}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Explore Open Requests</span>
            </Link>
          </div>
        ) : (
          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            {activeFundedBookings.map((job) => (
              <div
                key={job.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/40 p-4 sm:p-5 transition-all hover:border-emerald-500/40 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-900"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider ${getCategoryBadgeStyle(
                        job.categoryName,
                      )}`}
                    >
                      {job.categoryName || "Tasker Service"}
                    </span>
                    <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatNaira(job.agreedPrice)}
                    </span>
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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1 truncate max-w-35 sm:max-w-none">
                      <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                      {formatTaskLocation(
                        job.taskCity,
                        job.taskState,
                        job.taskLocationType,
                      )}
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      Due {formatDate(job.taskDueDate)}
                    </span>
                  </div>

                  <Link
                    href={`/bookings/${job.id}`}
                    prefetch={false}
                    className="flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-white py-2 text-xs font-bold text-slate-900 shadow-xs border border-slate-200 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                  >
                    <span>Manage Workspace &amp; Escrow</span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 6. SUBMITTED QUOTES TRACKER (WITH EXACT ESCROW STATE) ── */}
      <section className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                <FileCheck className="h-4 w-4" />
              </div>
              <span>Submitted Quotes &amp; Applications</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track proposals and verify escrow funding before beginning work.
            </p>
          </div>

          <Link
            href="/my-applications"
            prefetch={false}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 self-start sm:self-auto"
          >
            <span>View All ({submittedOffers.length})</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {submittedOffers.length === 0 ? (
          <div className="my-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 sm:p-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs dark:bg-slate-900">
              <Send className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No quotes submitted yet
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Browse matching tasks below and send your first quotation.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile View */}
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {submittedOffers.map((offer) => {
                const isAwaitingDeposit =
                  offer.status === "accepted" &&
                  offer.bookingStatus === "awaiting_payment";
                const isFunded =
                  offer.status === "accepted" &&
                  (offer.bookingStatus === "confirmed" ||
                    offer.bookingStatus === "in_progress");
                const isCompleted =
                  offer.status === "accepted" &&
                  offer.bookingStatus === "completed";

                return (
                  <div
                    key={offer.offerId}
                    className="py-3.5 first:pt-0 last:pb-0 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1 flex-1">
                        {offer.taskTitle || "Lagos Task"}
                      </span>
                      <span className="font-black text-xs text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                        {formatNaira(offer.proposedPrice)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        Budget:{" "}
                        {formatTaskBudget(
                          offer.taskBudgetMin,
                          offer.taskBudgetMax,
                        )}
                      </span>
                      <span>{getTimeAgo(offer.createdAt)}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        {isAwaitingDeposit ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:border-amber-800/80 dark:text-amber-300">
                            <Clock className="h-3 w-3 text-amber-600" />
                            Awaiting Client Deposit
                          </span>
                        ) : isFunded ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800/80 dark:text-emerald-300">
                            <ShieldCheck className="h-3 w-3 text-emerald-600" />
                            Escrow Funded (Ready)
                          </span>
                        ) : isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:border-blue-800/80 dark:text-blue-300">
                            <CheckCircle2 className="h-3 w-3 text-blue-600" />
                            Completed &amp; Paid
                          </span>
                        ) : offer.status === "rejected" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            Not Selected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <Clock className="h-3 w-3" />
                            Under Review
                          </span>
                        )}
                      </div>

                      <Link
                        href={
                          offer.bookingId
                            ? `/bookings/${offer.bookingId}`
                            : `/tasks/${offer.taskId}`
                        }
                        prefetch={false}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Eye className="h-3 w-3 text-slate-400" />
                        <span>{offer.bookingId ? "View Booking" : "View Task"}</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-bold dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Task</th>
                    <th className="py-3 px-4">Your Proposal</th>
                    <th className="py-3 px-4">Client Budget</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4">Escrow Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700 dark:divide-slate-800 dark:text-slate-300">
                  {submittedOffers.map((offer) => {
                    const isAwaitingDeposit =
                      offer.status === "accepted" &&
                      offer.bookingStatus === "awaiting_payment";
                    const isFunded =
                      offer.status === "accepted" &&
                      (offer.bookingStatus === "confirmed" ||
                        offer.bookingStatus === "in_progress");
                    const isCompleted =
                      offer.status === "accepted" &&
                      offer.bookingStatus === "completed";

                    return (
                      <tr
                        key={offer.offerId}
                        className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white max-w-xs truncate">
                          {offer.taskTitle || "Lagos Task"}
                        </td>
                        <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatNaira(offer.proposedPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 tabular-nums">
                          {formatTaskBudget(
                            offer.taskBudgetMin,
                            offer.taskBudgetMax,
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          {getTimeAgo(offer.createdAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          {isAwaitingDeposit ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:border-amber-800/80 dark:text-amber-300">
                              <Clock className="h-3 w-3 text-amber-600" />
                              Awaiting Client Deposit
                            </span>
                          ) : isFunded ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800/80 dark:text-emerald-300">
                              <ShieldCheck className="h-3 w-3 text-emerald-600" />
                              Escrow Funded (Ready)
                            </span>
                          ) : isCompleted ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:border-blue-800/80 dark:text-blue-300">
                              <CheckCircle2 className="h-3 w-3 text-blue-600" />
                              Completed &amp; Paid
                            </span>
                          ) : offer.status === "rejected" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              Not Selected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              <Clock className="h-3 w-3" />
                              Under Review
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={
                              offer.bookingId
                                ? `/bookings/${offer.bookingId}`
                                : `/tasks/${offer.taskId}`
                            }
                            prefetch={false}
                            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            <Eye className="h-3 w-3 text-slate-400" />
                            <span>{offer.bookingId ? "View Booking" : "View"}</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* ── 7. RECENT OPEN OPPORTUNITIES IN LAGOS ── */}
      <section className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <span>Open Client Requests in Lagos</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Direct Client requests looking for verified taskers.
            </p>
          </div>

          <Link
            href="/tasks"
            prefetch={false}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 self-start sm:self-auto"
          >
            <span>Explore All Tasks</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {availableTasks.length === 0 ? (
          <div className="my-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 sm:p-10 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs dark:bg-slate-900">
              <MapPin className="h-5 w-5 text-amber-500" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              No open requests in Lagos right now
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              New Client tasks are posted regularly. Check back soon or browse all available tasks.
            </p>
            <Link
              href="/tasks"
              prefetch={false}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Browse All Nigerian Tasks</span>
            </Link>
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
                      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow-xs ${getCategoryBadgeStyle(
                        task.categoryName,
                      )}`}
                    >
                      {task.categoryName || "Tasker Service"}
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-medium text-slate-400">
                      {getTimeAgo(task.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 line-clamp-1 transition group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                    {task.title}
                  </h3>

                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {task.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Target Budget
                    </span>
                    <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatTaskBudget(task.budgetMin, task.budgetMax)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1 truncate max-w-35 sm:max-w-none">
                      <MapPin className="h-3 w-3 shrink-0 text-emerald-600" />
                      {formatTaskLocation(
                        task.city,
                        task.state,
                        task.locationType,
                      )}
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      {formatDate(task.dueDate)}
                    </span>
                  </div>

                  <Link
                    href={`/tasks/${task.id}/make-offer`}
                    prefetch={false}
                    className="inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-98"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Proposal</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 8. FINTECH ESCROW VAULT GUARANTEE BANNER ── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-linear-to-br from-emerald-950 via-slate-900 to-slate-950 p-4 sm:p-6 lg:p-8 text-white shadow-lg">
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-emerald-500/10 blur-2xl" />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 shadow-inner">
              <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm sm:text-base font-black">
                100% Escrow Guarantee for Lagos Taskers
              </h3>
              <p className="max-w-2xl text-xs leading-relaxed text-emerald-200/80">
                Client payments are locked in safe escrow before you begin work.
                Once approved, funds transfer straight to your verified Nigerian
                bank account with zero payment delays.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-2 sm:gap-3 border-t border-white/10 pt-4 sm:pt-5 sm:grid-cols-3 text-xs font-medium text-emerald-100/90">
          <div className="flex items-center gap-2 rounded-xl bg-white/5 p-2.5 sm:p-3 border border-white/10">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Submit complete quotes with material breakdown</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/5 p-2.5 sm:p-3 border border-white/10">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Chat inside Task4Cash for transparent proof of work</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/5 p-2.5 sm:p-3 border border-white/10">
            <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
            <span>Deliver quality craft to rank higher for Lagos leads</span>
          </div>
        </div>
      </div>
    </div>
  );
}