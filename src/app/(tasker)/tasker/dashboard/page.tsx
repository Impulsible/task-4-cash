import { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import {
  tasks,
  applications,
  categories,
  taskerProfiles,
  profiles,
  userVerifications,
  users,
} from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import {
  Briefcase,
  Clock,
  Shield,
  CheckCircle2,
  TrendingUp,
  MapPin,
  Calendar,
  AlertCircle,
  Eye,
  ArrowRight,
  Send,
  Star,
  Sparkles,
  FileCheck,
  Zap,
  ArrowUpRight,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { NinVerificationCard } from "@/components/tasker/nin-verification-modal";

export const metadata: Metadata = {
  title: "Artisan & Tasker Workspace | TASK 4 CASH Lagos",
  description:
    "Manage your Lagos artisan quotes, active bookings, NIN/BVN verification, and guaranteed escrow earnings.",
};

function formatNaira(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined) return "₦0";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatTaskBudget(
  min: string | number | null | undefined,
  max: string | number | null | undefined,
): string {
  if (max && Number(max) > 0) {
    if (min && Number(min) > 0 && Number(min) !== Number(max)) {
      return `${formatNaira(min)} - ${formatNaira(max)}`;
    }
    return formatNaira(max);
  }
  if (min && Number(min) > 0) return formatNaira(min);
  return "Negotiable";
}

function formatTaskLocation(
  city: string | null | undefined,
  state: string | null | undefined,
  address: string | null | undefined,
): string {
  if (city && state) return `${city}, ${state}`;
  if (city) return `${city}, Lagos`;
  if (address) return address;
  return "Lagos, Nigeria";
}

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "Flexible";
  const d = new Date(date);
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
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

export default async function TaskerDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?redirect=/tasker/dashboard");
  }

  // 1. Fetch user DB records
  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1);

  const [taskerProf] = await db
    .select()
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, user.id))
    .limit(1);

  const verifications = await db
    .select()
    .from(userVerifications)
    .where(eq(userVerifications.userId, user.id));

  const isNinVerified = verifications.some(
    (v) => v.documentType === "NIN" && v.status === "approved",
  );
  const isBvnVerified = verifications.some(
    (v) => v.documentType === "BVN" && v.status === "approved",
  );
  const isTaskerVerified = Boolean(
    taskerProf?.isVerified || (isNinVerified && isBvnVerified),
  );

  // 2. Fetch Active Jobs (Assigned to this tasker)
  const activeJobs = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      budgetMin: tasks.budgetMin,
      budgetMax: tasks.budgetMax,
      budgetType: tasks.budgetType,
      city: tasks.city,
      state: tasks.state,
      address: tasks.address,
      dueDate: tasks.dueDate,
      updatedAt: tasks.updatedAt,
      categoryName: categories.name,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(
      and(eq(tasks.assignedToId, user.id), eq(tasks.status, "in_progress")),
    )
    .orderBy(desc(tasks.updatedAt))
    .limit(5);

  // 3. Fetch Completed Jobs to calculate total earnings
  const completedJobs = await db
    .select({
      budgetMin: tasks.budgetMin,
      budgetMax: tasks.budgetMax,
    })
    .from(tasks)
    .where(and(eq(tasks.assignedToId, user.id), eq(tasks.status, "completed")));

  // 4. Fetch Submitted Applications by this tasker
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
      taskAddress: tasks.address,
      categoryName: categories.name,
    })
    .from(applications)
    .leftJoin(tasks, eq(applications.taskId, tasks.id))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(applications.taskerId, user.id))
    .orderBy(desc(applications.createdAt))
    .limit(6);

  // 5. Fetch Available Tasks in Lagos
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
      address: tasks.address,
      locationType: tasks.locationType,
      dueDate: tasks.dueDate,
      createdAt: tasks.createdAt,
      categoryName: categories.name,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(tasks.status, "open"))
    .orderBy(desc(tasks.createdAt))
    .limit(6);

  // Aggregate Metrics
  const activeJobsCount = activeJobs.length;
  const pendingQuotesCount = submittedOffers.filter(
    (o) => o.status === "pending",
  ).length;

  const escrowBalance = activeJobs.reduce((acc, job) => {
    const budget = Number(job.budgetMax) || Number(job.budgetMin) || 0;
    return acc + budget;
  }, 0);

  const completedEarnings = completedJobs.reduce((acc, job) => {
    const budget = Number(job.budgetMax) || Number(job.budgetMin) || 0;
    return acc + budget;
  }, 0);

  const userEmail = user.email || dbUser?.email || "";
  const userInitial = user.name
    ? user.name.charAt(0).toUpperCase()
    : userEmail
      ? userEmail.charAt(0).toUpperCase()
      : "A";

  const userAvatar = dbUser?.image || user.image || null;

  return (
    <div className="space-y-8 pb-16">
      {/* 1. HERO ARTISAN WELCOME BAR */}
      <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="relative shrink-0">
              {userAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={userAvatar}
                  alt={user.name || "Artisan"}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-emerald-500/20 border border-emerald-500/30"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-linear-to-br from-emerald-600 to-teal-800 text-white font-black text-2xl flex items-center justify-center ring-4 ring-emerald-500/20 shadow-md">
                  {userInitial}
                </div>
              )}
              {isTaskerVerified ? (
                <div
                  className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full ring-2 ring-white dark:ring-navy-900 shadow-sm"
                  title="NIN & BVN Verified Artisan"
                >
                  <CheckCircle2 className="w-4 h-4 fill-emerald-500 text-white" />
                </div>
              ) : (
                <div
                  className="absolute -bottom-1 -right-1 bg-amber-500 text-white p-1 rounded-full ring-2 ring-white dark:ring-navy-900 shadow-sm animate-pulse"
                  title="Verification Required"
                >
                  <AlertCircle className="w-4 h-4" />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black font-heading text-navy-900 dark:text-white tracking-tight">
                  Welcome, {user.name?.split(" ")[0] || "Artisan"}
                </h1>
                {isTaskerVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Verified Pro
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">
                    <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                    Pending Verification
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                {taskerProf?.headline ||
                  profile?.bio?.slice(0, 60) ||
                  "Lagos Verified Artisan & Tasker"}
                {" • "}
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  {profile?.location || "Lagos, Nigeria"}
                </span>
              </p>
            </div>
          </div>

          {/* Quick CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/tasks"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Zap className="w-4 h-4" />
              Browse Open Lagos Tasks
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
            >
              Customer Mode
              <ArrowUpRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. STATS KPI GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Active Jobs */}
        <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Active Jobs
            </span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black font-heading text-navy-900 dark:text-white">
              {activeJobsCount}
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
              Assigned Lagos tasks in progress
            </p>
          </div>
        </div>

        {/* Pending Quotes */}
        <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pending Quotes
            </span>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black font-heading text-navy-900 dark:text-white">
              {pendingQuotesCount}
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
              Quotes awaiting customer review
            </p>
          </div>
        </div>

        {/* In Escrow */}
        <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              In Escrow Protection
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black font-heading text-emerald-600 dark:text-emerald-400 truncate">
              {formatNaira(escrowBalance)}
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
              Locked securely for active jobs
            </p>
          </div>
        </div>

        {/* Total Earned */}
        <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Earned
            </span>
            <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black font-heading text-navy-900 dark:text-white truncate">
              {formatNaira(completedEarnings)}
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
              Direct payout to bank account
            </p>
          </div>
        </div>
      </div>

      {/* 3. COMPULSORY VERIFICATION CARD / PROMPT */}
      <NinVerificationCard
        user={{
          id: user.id,
          name: user.name || dbUser?.name || "Artisan",
          email: userEmail,
          avatarUrl: userAvatar,
        }}
        isVerified={isTaskerVerified}
        initialCategory={taskerProf?.categories?.[0] || ""}
        initialLga={profile?.location?.replace(", Lagos", "") || ""}
      />

      {/* 4. ACTIVE JOBS IN PROGRESS */}
      <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black font-heading text-navy-900 dark:text-white flex items-center gap-2.5">
              <Briefcase className="w-5 h-5 text-emerald-600" />
              Active Bookings & Tasks in Progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Tasks assigned to you with customer funds held safely in Escrow.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-xs">
            {activeJobs.length} Active
          </span>
        </div>

        {activeJobs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200/60 dark:border-navy-800 space-y-3">
            <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-navy-900 dark:text-white">
              No active tasks right now
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Submit competitive quotes on available Lagos tasks below to win
              jobs and get paid directly to your bank account.
            </p>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
            >
              Explore Lagos Marketplace
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeJobs.map((job) => (
              <div
                key={job.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-navy-800 bg-slate-50/50 dark:bg-navy-950/30 hover:border-emerald-300 transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                    {job.categoryName || "General Service"}
                  </span>
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                    {formatTaskBudget(job.budgetMin, job.budgetMax)}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-navy-900 dark:text-white line-clamp-1">
                    {job.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                    {job.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-200/80 dark:border-navy-800 pt-3">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {formatTaskLocation(job.city, job.state, job.address)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatDate(job.dueDate)}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Link
                    href={`/tasks/${job.id}`}
                    className="w-full text-center py-2.5 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-white text-xs font-bold hover:bg-slate-100 transition-colors"
                  >
                    View Task Details & Chat
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. SUBMITTED QUOTES TRACKER */}
      <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black font-heading text-navy-900 dark:text-white flex items-center gap-2.5">
              <FileCheck className="w-5 h-5 text-emerald-600" />
              My Submitted Quotes & Bids
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Track customer reviews and acceptance on your task applications.
            </p>
          </div>
          <Link
            href="/my-applications"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
          >
            View All ({submittedOffers.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {submittedOffers.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200/60 dark:border-navy-800 space-y-2">
            <Send className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-navy-900 dark:text-white">
              No quotes submitted yet
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Find open Lagos tasks matching your trade below and send your
              first price quote.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 sm:mx-0">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-navy-950/60 text-slate-500 uppercase font-bold tracking-wider border-y border-slate-200 dark:border-navy-800">
                <tr>
                  <th className="py-3 px-4 sm:px-6">Task Title</th>
                  <th className="py-3 px-4">Your Quote</th>
                  <th className="py-3 px-4">Customer Budget</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800 font-medium text-slate-700 dark:text-slate-300">
                {submittedOffers.map((offer) => (
                  <tr
                    key={offer.offerId}
                    className="hover:bg-slate-50/80 dark:hover:bg-navy-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 sm:px-6 font-bold text-navy-900 dark:text-white max-w-xs truncate">
                      {offer.taskTitle || "Lagos Task"}
                    </td>
                    <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400">
                      {formatNaira(offer.proposedPrice)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {formatTaskBudget(
                        offer.taskBudgetMin,
                        offer.taskBudgetMax,
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {getTimeAgo(offer.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      {offer.status === "accepted" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Accepted
                        </span>
                      ) : offer.status === "rejected" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold text-[10px]">
                          Declined
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                          <Clock className="w-3 h-3 text-amber-600" />
                          Under Review
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/tasks/${offer.taskId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 text-navy-900 dark:text-white font-bold transition-colors"
                      >
                        <Eye className="w-3 h-3 text-slate-400" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. RECENT OPEN TASKS IN LAGOS */}
      <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black font-heading text-navy-900 dark:text-white flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              Open Tasks in Lagos (Ready for Bids)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Verified customer requests looking for skilled artisans and
              taskers right now.
            </p>
          </div>
          <Link
            href="/tasks"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 self-start sm:self-auto"
          >
            Explore All Tasks
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {availableTasks.map((task) => (
            <div
              key={task.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-950/40 hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 font-bold text-[10px] uppercase tracking-wider">
                    {task.categoryName || "Service"}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {getTimeAgo(task.createdAt)}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-navy-900 dark:text-white line-clamp-1">
                  {task.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {task.description}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-navy-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">
                    Budget
                  </span>
                  <span className="text-base font-black font-heading text-emerald-600 dark:text-emerald-400">
                    {formatTaskBudget(task.budgetMin, task.budgetMax)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="flex items-center gap-1 truncate max-w-36">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    {formatTaskLocation(task.city, task.state, task.address)}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {formatDate(task.dueDate)}
                  </span>
                </div>

                <Link
                  href={`/tasks/${task.id}/make-offer`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Quote
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7. ARTISAN TIPS & TRUST COMMITMENT */}
      <div className="bg-linear-to-br from-emerald-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 space-y-4 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black font-heading">
              100% Escrow Payment Guarantee for Lagos Artisans
            </h3>
            <p className="text-xs text-emerald-200/80">
              Customer payments are deposited in secure escrow before you start
              work. Once marked complete, funds disburse straight to your
              verified Nigerian bank account.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-medium text-emerald-100/90">
          <div className="flex items-center gap-2 bg-white/5 rounded-2xl p-3 border border-white/10">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Submit clear quotes with all material costs included</span>
          </div>
          <div className="flex items-center gap-2 bg-white/5 rounded-2xl p-3 border border-white/10">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Always confirm customer requirements in task chat</span>
          </div>
          <div className="flex items-center gap-2 bg-white/5 rounded-2xl p-3 border border-white/10">
            <Star className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Deliver quality work to build 5-star customer ratings</span>
          </div>
        </div>
      </div>
    </div>
  );
}
