import { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { applications, tasks, categories } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Send,
  Briefcase,
  ArrowUpRight,
  Globe,
  Pencil,
  MessageSquare,
  Lock,
} from "lucide-react";
import {
  formatNaira,
  formatTaskBudget,
  normalizeNaira,
} from "@/lib/payments/money";

export const metadata: Metadata = {
  title: "My Submitted Quotes & Bids | Task 4 Cash Lagos",
  description:
    "Track client reviews, negotiation approvals, agreed escrow prices, and net take-home payouts in Lagos.",
};

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

function calculateEscrowPayout(rawAmount: number | string | null | undefined) {
  const num = normalizeNaira(rawAmount || 0);
  if (num <= 0) {
    return {
      total: 0,
      fee: 0,
      net: 0,
      formattedTotal: "₦0",
      formattedFee: "₦0",
      formattedNet: "₦0",
    };
  }

  const escrowFeeRate = 0.10; // 10% platform escrow fee
  const fee = Math.round(num * escrowFeeRate);
  const net = Math.max(0, num - fee);

  return {
    total: num,
    fee,
    net,
    formattedTotal: formatNaira(num),
    formattedFee: formatNaira(fee),
    formattedNet: formatNaira(net),
  };
}

function formatLocationDisplay(
  locationType?: string | null,
  city?: string | null,
  lga?: string | null,
  state?: string | null,
): string {
  if (locationType === "remote" || locationType === "online") {
    return "Remote / Online";
  }

  const rawParts = [city, lga, state]
    .filter(Boolean)
    .map((s) => String(s).trim());

  if (rawParts.length === 0) return "In Person (Nigeria)";

  const uniqueParts: string[] = [];
  for (const part of rawParts) {
    const isDuplicate = uniqueParts.some(
      (existing) =>
        existing.toLowerCase() === part.toLowerCase() ||
        (part.toLowerCase().includes(existing.toLowerCase()) &&
          part.toLowerCase().replace("state", "").trim() ===
            existing.toLowerCase()),
    );
    if (!isDuplicate) uniqueParts.push(part);
  }

  return uniqueParts.join(", ") || "In Person (Nigeria)";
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

function isAcceptedStatus(st?: string | null): boolean {
  const s = (st || "").toLowerCase();
  return (
    s === "accepted" ||
    s === "hired" ||
    s === "assigned" ||
    s === "approved" ||
    s === "completed"
  );
}

function isRejectedStatus(st?: string | null): boolean {
  const s = (st || "").toLowerCase();
  return (
    s === "rejected" ||
    s === "declined" ||
    s === "cancelled" ||
    s === "withdrawn"
  );
}

function isPendingStatus(st?: string | null): boolean {
  return !isAcceptedStatus(st) && !isRejectedStatus(st);
}

function MyApplicationsSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-24 sm:h-28 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
      {/* Tab Filter Skeleton */}
      <div className="h-12 w-full max-w-md rounded-2xl bg-slate-200 dark:bg-slate-800" />
      {/* Proposals Feed Skeleton */}
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-56 sm:h-44 rounded-3xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}

export default function MyApplicationsPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<MyApplicationsSkeleton />}>
      <MyApplicationsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function MyApplicationsContent({ searchParams }: PageProps) {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?redirect=/my-applications");
  }

  const resolvedSearchParams = await searchParams;
  const currentTab = (resolvedSearchParams.status || "all").toLowerCase();

  const allOffers = await db
    .select({
      id: applications.id,
      taskId: applications.taskId,
      status: applications.status,
      proposedPrice: applications.proposedPrice,
      estimatedDuration: applications.estimatedDuration,
      proposal: applications.proposal,
      createdAt: applications.createdAt,
      taskTitle: tasks.title,
      taskDescription: tasks.description,
      taskBudgetMin: tasks.budgetMin,
      taskBudgetMax: tasks.budgetMax,
      taskLocationType: tasks.locationType,
      taskCity: tasks.city,
      taskLga: tasks.lga,
      taskState: tasks.state,
      taskStatus: tasks.status,
      categoryName: categories.name,
    })
    .from(applications)
    .leftJoin(tasks, eq(applications.taskId, tasks.id))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(applications.taskerId, user.id))
    .orderBy(desc(applications.createdAt));

  // Analytics & Pipeline Metrics
  const totalSubmitted = allOffers.length;
  const pendingOffers = allOffers.filter((o) => isPendingStatus(o.status));
  const acceptedOffers = allOffers.filter((o) => isAcceptedStatus(o.status));
  const rejectedOffers = allOffers.filter((o) => isRejectedStatus(o.status));

  const pendingPipelineValue = pendingOffers.reduce((sum, offer) => {
    return sum + normalizeNaira(offer.proposedPrice || 0);
  }, 0);

  const wonEscrowGross = acceptedOffers.reduce((sum, offer) => {
    return sum + normalizeNaira(offer.proposedPrice || 0);
  }, 0);

  const wonEscrowFee = Math.round(wonEscrowGross * 0.10);
  const wonEscrowNet = Math.max(0, wonEscrowGross - wonEscrowFee);

  // Tab Filtering
  const displayedOffers = allOffers.filter((offer) => {
    if (currentTab === "pending") return isPendingStatus(offer.status);
    if (currentTab === "accepted" || currentTab === "hired")
      return isAcceptedStatus(offer.status);
    if (currentTab === "rejected" || currentTab === "declined")
      return isRejectedStatus(offer.status);
    return true; // 'all'
  });

  return (
    <main className="min-h-screen bg-slate-50/50 dark:bg-slate-950 py-5 sm:py-8 px-3 sm:px-6 lg:px-8 pb-20 sm:pb-12">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* 1. TOP HEADER & BREADCRUMB */}
        <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/10 blur-2xl" />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <Link
                href="/tasker/dashboard"
                prefetch={false}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Tasker Workspace</span>
              </Link>
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                My Submitted Quotes & Bids
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-xl">
                Track client reviews, negotiation approvals, agreed escrow milestones, 
                and your 90% net take-home earnings across Lagos.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1 sm:pt-0">
              <Link
                href="/tasks"
                prefetch={false}
                className="w-full sm:w-auto inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-xl sm:rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-500 active:scale-[0.98]"
              >
                <Search className="h-4 w-4" />
                <span>Explore Lagos Tasks</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. PIPELINE METRIC STRIP */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {/* Total Submitted */}
          <Link
            href="/my-applications?status=all"
            prefetch={false}
            className={`group rounded-2xl sm:rounded-3xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md ${
              currentTab === "all"
                ? "border-emerald-500/40 bg-emerald-50/20 dark:border-emerald-500/40 dark:bg-emerald-950/20 ring-1 ring-emerald-500/20"
                : "border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                All Proposals
              </span>
              <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {totalSubmitted}
              </div>
              <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-slate-500">
                All-time submissions
              </p>
            </div>
          </Link>

          {/* Under Review */}
          <Link
            href="/my-applications?status=pending"
            prefetch={false}
            className={`group rounded-2xl sm:rounded-3xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md ${
              currentTab === "pending"
                ? "border-amber-500/50 bg-amber-50/40 dark:border-amber-500/40 dark:bg-amber-950/40 ring-1 ring-amber-500/20"
                : "border-amber-500/20 bg-amber-50/20 dark:border-amber-500/20 dark:bg-amber-950/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                In Review
              </span>
              <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-2.5">
              <div className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 truncate">
                {pendingOffers.length}
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 ml-1 font-sans">
                  ({formatNaira(pendingPipelineValue)})
                </span>
              </div>
              <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-amber-700/80 dark:text-amber-400/80">
                Awaiting decision
              </p>
            </div>
          </Link>

          {/* Hired / Accepted */}
          <Link
            href="/my-applications?status=accepted"
            prefetch={false}
            className={`group rounded-2xl sm:rounded-3xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md ${
              currentTab === "accepted" || currentTab === "hired"
                ? "border-emerald-500/50 bg-emerald-50/40 dark:border-emerald-500/40 dark:bg-emerald-950/40 ring-1 ring-emerald-500/20"
                : "border-emerald-500/20 bg-emerald-50/20 dark:border-emerald-500/20 dark:bg-emerald-950/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Hired & Won
              </span>
              <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-2.5">
              <div className="text-lg sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 truncate">
                {acceptedOffers.length}
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 ml-1 font-sans">
                  ({formatNaira(wonEscrowGross)})
                </span>
              </div>
              <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-emerald-700/80 dark:text-emerald-400/80">
                Net Take-Home: {formatNaira(wonEscrowNet)} (90%)
              </p>
            </div>
          </Link>

          {/* Declined / Expired */}
          <Link
            href="/my-applications?status=rejected"
            prefetch={false}
            className={`group rounded-2xl sm:rounded-3xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md ${
              currentTab === "rejected" || currentTab === "declined"
                ? "border-slate-400/50 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 ring-1 ring-slate-400/20"
                : "border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Not Selected
              </span>
              <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-700 dark:text-slate-300">
                {rejectedOffers.length}
              </div>
              <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-slate-400">
                Closed bids
              </p>
            </div>
          </Link>
        </section>

        {/* 3. MOBILE FILTER PILL TABS */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <Link
            href="/my-applications?status=all"
            prefetch={false}
            className={`min-h-11 sm:min-h-9 inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
              currentTab === "all"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            All Quotes ({totalSubmitted})
          </Link>
          <Link
            href="/my-applications?status=pending"
            prefetch={false}
            className={`min-h-11 sm:min-h-9 inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
              currentTab === "pending"
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            In Review ({pendingOffers.length})
          </Link>
          <Link
            href="/my-applications?status=accepted"
            prefetch={false}
            className={`min-h-11 sm:min-h-9 inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
              currentTab === "accepted" || currentTab === "hired"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            Hired ({acceptedOffers.length})
          </Link>
          <Link
            href="/my-applications?status=rejected"
            prefetch={false}
            className={`min-h-11 sm:min-h-9 inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
              currentTab === "rejected" || currentTab === "declined"
                ? "bg-slate-700 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            Declined ({rejectedOffers.length})
          </Link>
        </div>

        {/* 4. PROPOSAL CONTRACT FEED */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white">
                {currentTab === "pending"
                  ? "Awaiting Customer Approval"
                  : currentTab === "accepted"
                    ? "Hired Tasks & Escrow Funded"
                    : currentTab === "rejected"
                      ? "Declined / Closed Proposals"
                      : "All Proposals & Quotes"}{" "}
                ({displayedOffers.length})
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
              Sorted by newest submissions
            </span>
          </div>

          {displayedOffers.length === 0 ? (
            <div className="rounded-2xl sm:rounded-3xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Send className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <h3 className="mt-4 text-sm sm:text-base font-black text-slate-900 dark:text-white">
                No quotes in this view
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {currentTab === "all"
                  ? "You haven't submitted any quotes yet. Search verified customer tasks and submit your best bid."
                  : `You have no proposals marked as "${currentTab}".`}
              </p>
              <Link
                href="/tasks"
                prefetch={false}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Explore Open Lagos Tasks</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5 sm:space-y-4">
              {displayedOffers.map((offer) => {
                const isAccepted = isAcceptedStatus(offer.status);
                const isRejected = isRejectedStatus(offer.status);
                const isPending = !isAccepted && !isRejected;
                const isRemote =
                  offer.taskLocationType === "remote" ||
                  offer.taskLocationType === "online";
                const locationText = formatLocationDisplay(
                  offer.taskLocationType,
                  offer.taskCity,
                  offer.taskLga,
                  offer.taskState,
                );

                const payout = calculateEscrowPayout(offer.proposedPrice);
                const clientBudgetStr = formatTaskBudget(
                  offer.taskBudgetMin,
                  offer.taskBudgetMax,
                );

                // Check if client and tasker bid are identical
                const clientTarget = normalizeNaira(
                  offer.taskBudgetMax || offer.taskBudgetMin || 0,
                );
                const isSameAsClientBudget =
                  clientTarget > 0 && clientTarget === payout.total;

                return (
                  <article
                    key={offer.id}
                    className="group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4.5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                  >
                    {/* Status Accent Stripe */}
                    <div
                      aria-hidden
                      className={`absolute bottom-0 left-0 top-0 w-1 sm:w-1.5 ${
                        isAccepted
                          ? "bg-emerald-500"
                          : isPending
                            ? "bg-amber-500"
                            : "bg-slate-300 dark:bg-slate-700"
                      }`}
                    />

                    <div className="flex flex-col gap-4 pl-1.5 sm:pl-2">
                      {/* Top Bar: Badges + Timestamp */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          {/* Status Badge */}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-bold ${
                              isAccepted
                                ? "border border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : isPending
                                  ? "border border-amber-500/20 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {isAccepted ? (
                              <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-600" />
                            ) : isRejected ? (
                              <XCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400" />
                            ) : (
                              <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-600 animate-pulse" />
                            )}
                            <span>
                              {isAccepted
                                ? "Hired & Agreed Price"
                                : isRejected
                                  ? "Not Selected"
                                  : "Under Client Review"}
                            </span>
                          </span>

                          {/* Category Tag */}
                          <span className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {offer.categoryName || "Tasker Service"}
                          </span>
                        </div>

                        <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 shrink-0">
                          {getTimeAgo(offer.createdAt)}
                        </span>
                      </div>

                      {/* Middle: Title & Proposal Note */}
                      <div className="space-y-2">
                        <Link
                          href={`/tasks/${offer.taskId}`}
                          prefetch={false}
                          className="block text-base sm:text-lg font-black text-slate-900 transition hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                        >
                          {offer.taskTitle || "Lagos Task"}
                        </Link>

                        {offer.proposal && (
                          <div className="rounded-xl sm:rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 sm:p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
                            <p className="line-clamp-2 italic leading-relaxed">
                              &ldquo;{offer.proposal}&rdquo;
                            </p>
                          </div>
                        )}

                        {/* Location / Meta chips */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <span className="flex items-center gap-1">
                            {isRemote ? (
                              <Globe className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            )}
                            <span
                              className={
                                isRemote
                                  ? "font-semibold text-emerald-700 dark:text-emerald-400"
                                  : ""
                              }
                            >
                              {locationText}
                            </span>
                          </span>

                          {offer.estimatedDuration && (
                            <>
                              <span className="text-slate-300 dark:text-slate-700">
                                •
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>{offer.estimatedDuration}</span>
                              </span>
                            </>
                          )}

                          <span className="text-slate-300 dark:text-slate-700">
                            •
                          </span>
                          <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>10% Escrow Protected</span>
                          </span>
                        </div>
                      </div>

                      {/* Bottom: Financial Terms & 10% Escrow Deduction Row */}
                      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-t border-slate-100 pt-3 sm:pt-4 dark:border-slate-800">
                        {/* Financial Breakdown (10% Escrow Fee, 90% Net Payout) */}
                        <div className="flex flex-wrap items-baseline gap-4 sm:gap-6">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {isAccepted ? "Agreed Bid (Hired)" : "Your Quoted Bid"}
                              </span>
                              {isAccepted && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 dark:bg-emerald-950 px-1 py-0.2 text-[9px] font-bold text-emerald-800 dark:text-emerald-300">
                                  <Lock className="w-2.5 h-2.5" />
                                  Hired
                                </span>
                              )}
                            </div>
                            <div className="flex items-baseline gap-2 mt-0.5">
                              <span className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight">
                                {payout.formattedTotal}
                              </span>
                            </div>

                            {/* 10% Escrow Breakdown details */}
                            <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>Net take-home (90%):</span>
                              <strong className="text-slate-900 dark:text-slate-100">
                                {payout.formattedNet}
                              </strong>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                (-{payout.formattedFee} escrow fee)
                              </span>
                            </div>
                          </div>

                          <div className="border-l border-slate-200 pl-3 dark:border-slate-800">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Client Budget
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
                              {clientBudgetStr}
                            </span>
                            {isSameAsClientBudget && (
                              <span className="block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                Agreed at exact budget
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action CTAs */}
                        <div className="flex items-center gap-2 pt-1 sm:pt-0">
                          {isPending && (
                            <Link
                              href={`/tasks/${offer.taskId}/make-offer?edit=true`}
                              prefetch={false}
                              className="flex-1 sm:flex-none inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 active:scale-[0.98]"
                            >
                              <Pencil className="h-3.5 w-3.5 text-slate-500" />
                              <span>Edit Quote</span>
                            </Link>
                          )}

                          <Link
                            href={`/tasks/${offer.taskId}`}
                            prefetch={false}
                            className="flex-1 sm:flex-none inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 active:scale-[0.98]"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>View Task & Chat</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. TASKER WINNING PRO TIP BANNER */}
        <section className="rounded-2xl sm:rounded-3xl bg-linear-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 sm:p-8 text-white shadow-md border border-emerald-900/40">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="flex items-center gap-2 text-sm sm:text-base font-black">
                <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                How to Win 3x More Customer Quotes in Lagos
              </h3>
              <p className="text-xs text-emerald-200/80 max-w-2xl leading-relaxed">
                Customers choose taskers who include estimated timelines and a
                clear materials breakdown in their quotes. Always respond
                promptly in chat once a customer opens your proposal.
              </p>
            </div>
            <Link
              href="/tasks"
              prefetch={false}
              className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-emerald-50 shrink-0 active:scale-[0.98]"
            >
              <span>Browse Open Leads</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}