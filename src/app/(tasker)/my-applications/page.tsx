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
  LayoutDashboard,
} from "lucide-react";
import {
  formatNaira,
  formatTaskBudget,
  normalizeNaira,
} from "@/lib/payments/money";

export const metadata: Metadata = {
  title: "My Submitted Quotes & Bids | TASK 4 CASH Lagos",
  description:
    "Track client reviews, negotiation approvals, agreed escrow prices, and net take-home payouts across Lagos.",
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

  const escrowFeeRate = 0.1; // 10% platform escrow fee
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
  state?: string | null
): string {
  if (locationType === "remote" || locationType === "online") {
    return "Remote / Online";
  }

  const rawParts = [city, lga, state]
    .filter(Boolean)
    .map((s) => String(s).trim());

  if (rawParts.length === 0) return "In Person (Lagos, Nigeria)";

  const uniqueParts: string[] = [];
  for (const part of rawParts) {
    const isDuplicate = uniqueParts.some(
      (existing) =>
        existing.toLowerCase() === part.toLowerCase() ||
        (part.toLowerCase().includes(existing.toLowerCase()) &&
          part.toLowerCase().replace("state", "").trim() ===
            existing.toLowerCase())
    );
    if (!isDuplicate) uniqueParts.push(part);
  }

  return uniqueParts.join(", ") || "In Person (Lagos, Nigeria)";
}

function getTimeAgo(date: Date | string | null | undefined): string {
  if (!date) return "Recently";
  const now = new Date();
  const past = new Date(date);
  const diffInMinutes = Math.floor(
    (now.getTime() - past.getTime()) / (1000 * 60)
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

async function MyApplicationsContent({ searchParams }: PageProps) {
  await connection();

  const user = await getCurrentUser();
  if (!user || !user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/my-applications")}`);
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

  const wonEscrowFee = Math.round(wonEscrowGross * 0.1);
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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* ── 1. BREADCRUMBS & TOP HEADER ── */}
      <section
        aria-label="Overview header"
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/10 blur-2xl"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <nav
              aria-label="Breadcrumbs"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              <Link
                href="/tasker/dashboard"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg py-2 text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Dashboard</span>
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600 shrink-0" aria-hidden="true" />
              <span
                className="inline-flex min-h-11 items-center gap-1.5 py-2 font-bold text-slate-900 dark:text-white"
                aria-current="page"
              >
                <Briefcase className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Submitted Quotes</span>
              </span>
            </nav>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              My Submitted Quotes &amp; Bids
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Track client reviews, negotiation approvals, agreed escrow milestones, and your 90% net
              take-home earnings across Lagos.
            </p>
          </div>

          <div className="shrink-0 pt-1 sm:pt-0">
            <Link
              href="/tasks"
              className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Explore Lagos Tasks</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── 2. PIPELINE METRIC STRIP ── */}
      <section aria-labelledby="pipeline-metrics-heading">
        <h2 id="pipeline-metrics-heading" className="sr-only">
          Proposal Status Metrics Summary
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {/* Total Submitted */}
          <Link
            href="/my-applications?status=all"
            className={`group rounded-2xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              currentTab === "all"
                ? "border-emerald-500/50 bg-emerald-50/30 dark:border-emerald-500/50 dark:bg-emerald-950/20 ring-1 ring-emerald-500/20"
                : "border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                All Proposals
              </span>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300"
                aria-hidden="true"
              >
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {totalSubmitted}
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                All-time submissions
              </p>
            </div>
          </Link>

          {/* Under Review */}
          <Link
            href="/my-applications?status=pending"
            className={`group rounded-2xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 ${
              currentTab === "pending"
                ? "border-amber-500/50 bg-amber-50/40 dark:border-amber-500/40 dark:bg-amber-950/30 ring-1 ring-amber-500/20"
                : "border-amber-200/80 bg-amber-50/20 dark:border-amber-900/40 dark:bg-amber-950/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                In Review
              </span>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300"
                aria-hidden="true"
              >
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="truncate text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-400">
                {pendingOffers.length}
                <span className="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                  ({formatNaira(pendingPipelineValue)})
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-amber-800 dark:text-amber-400">
                Awaiting client decision
              </p>
            </div>
          </Link>

          {/* Hired / Won */}
          <Link
            href="/my-applications?status=accepted"
            className={`group rounded-2xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              currentTab === "accepted" || currentTab === "hired"
                ? "border-emerald-500/50 bg-emerald-50/40 dark:border-emerald-500/40 dark:bg-emerald-950/30 ring-1 ring-emerald-500/20"
                : "border-emerald-200/80 bg-emerald-50/20 dark:border-emerald-900/40 dark:bg-emerald-950/10"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                Hired &amp; Won
              </span>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                aria-hidden="true"
              >
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="truncate text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400">
                {acceptedOffers.length}
                <span className="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                  ({formatNaira(wonEscrowGross)})
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-400">
                Net Take-Home: {formatNaira(wonEscrowNet)}
              </p>
            </div>
          </Link>

          {/* Declined / Expired */}
          <Link
            href="/my-applications?status=rejected"
            className={`group rounded-2xl border p-4 sm:p-5 shadow-xs transition hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-500 ${
              currentTab === "rejected" || currentTab === "declined"
                ? "border-slate-400/50 bg-slate-100 dark:border-navy-700 dark:bg-navy-800 ring-1 ring-slate-400/20"
                : "border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Not Selected
              </span>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300"
                aria-hidden="true"
              >
                <XCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl sm:text-2xl font-black text-slate-700 dark:text-slate-300">
                {rejectedOffers.length}
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                Closed / Declined bids
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* ── 3. FILTER PILL TABS (WCAG 44PX TOUCH TARGETS) ── */}
      <nav
        aria-label="Filter proposals by status"
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none"
      >
        <Link
          href="/my-applications?status=all"
          aria-current={currentTab === "all" ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            currentTab === "all"
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800"
          }`}
        >
          All Quotes ({totalSubmitted})
        </Link>
        <Link
          href="/my-applications?status=pending"
          aria-current={currentTab === "pending" ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 ${
            currentTab === "pending"
              ? "bg-amber-600 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800"
          }`}
        >
          In Review ({pendingOffers.length})
        </Link>
        <Link
          href="/my-applications?status=accepted"
          aria-current={currentTab === "accepted" || currentTab === "hired" ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            currentTab === "accepted" || currentTab === "hired"
              ? "bg-emerald-600 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800"
          }`}
        >
          Hired ({acceptedOffers.length})
        </Link>
        <Link
          href="/my-applications?status=rejected"
          aria-current={currentTab === "rejected" || currentTab === "declined" ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-500 ${
            currentTab === "rejected" || currentTab === "declined"
              ? "bg-slate-800 text-white shadow-xs dark:bg-slate-700"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800"
          }`}
        >
          Declined ({rejectedOffers.length})
        </Link>
      </nav>

      {/* ── 4. PROPOSAL CONTRACT FEED ── */}
      <section aria-labelledby="proposals-feed-heading" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h2 id="proposals-feed-heading" className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white">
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
          <span className="hidden sm:inline text-xs font-medium text-slate-400">
            Sorted by newest submissions
          </span>
        </div>

        {displayedOffers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div
              className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 mb-3"
              aria-hidden="true"
            >
              <Send className="h-6 w-6" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              No quotes in this view
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {currentTab === "all"
                ? "You haven't submitted any quotes yet. Explore verified client tasks across Lagos and submit your best bid."
                : `You currently have no proposals marked with status "${currentTab}".`}
            </p>
            <Link
              href="/tasks"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Explore Open Lagos Tasks</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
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
                offer.taskState
              );

              const payout = calculateEscrowPayout(offer.proposedPrice);
              const clientBudgetStr = formatTaskBudget(
                offer.taskBudgetMin,
                offer.taskBudgetMax
              );

              const clientTarget = normalizeNaira(
                offer.taskBudgetMax || offer.taskBudgetMin || 0
              );
              const isSameAsClientBudget =
                clientTarget > 0 && clientTarget === payout.total;

              return (
                <article
                  key={offer.id}
                  className="group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md dark:border-navy-800 dark:bg-navy-900"
                >
                  {/* Status Indicator Stripe */}
                  <div
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 top-0 w-1 sm:w-1.5 ${
                      isAccepted
                        ? "bg-emerald-500"
                        : isPending
                          ? "bg-amber-500"
                          : "bg-slate-300 dark:bg-navy-700"
                    }`}
                  />

                  <div className="flex flex-col gap-4 pl-2 sm:pl-3">
                    {/* Top Bar: Status Badges & Relative Time */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                            isAccepted
                              ? "border border-emerald-500/20 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : isPending
                                ? "border border-amber-500/20 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "border border-slate-200 bg-slate-100 text-slate-600 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300"
                          }`}
                        >
                          {isAccepted ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          ) : isRejected ? (
                            <XCircle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 animate-pulse" aria-hidden="true" />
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
                        <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                          {offer.categoryName || "Tasker Service"}
                        </span>
                      </div>

                      <time
                        dateTime={offer.createdAt ? new Date(offer.createdAt).toISOString() : undefined}
                        className="text-xs font-medium text-slate-400"
                      >
                        {getTimeAgo(offer.createdAt)}
                      </time>
                    </div>

                    {/* Middle Section: Task Title, Pitch Note & Location Meta */}
                    <div className="space-y-2">
                      <Link
                        href={`/tasks/${offer.taskId}`}
                        className="block text-base sm:text-lg font-black text-slate-900 transition-colors hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
                      >
                        {offer.taskTitle || "Lagos Task"}
                      </Link>

                      {offer.proposal && (
                        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs text-slate-700 dark:border-navy-800 dark:bg-navy-950/60 dark:text-slate-300">
                          <p className="line-clamp-2 italic leading-relaxed">
                            &ldquo;{offer.proposal}&rdquo;
                          </p>
                        </div>
                      )}

                      {/* Location & Metadata Chips */}
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          {isRemote ? (
                            <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          )}
                          <span className={isRemote ? "font-bold text-emerald-700 dark:text-emerald-400" : ""}>
                            {locationText}
                          </span>
                        </span>

                        {offer.estimatedDuration && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-navy-700">•</span>
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                              <span>{offer.estimatedDuration}</span>
                            </span>
                          </>
                        )}

                        <span aria-hidden="true" className="text-slate-300 dark:text-navy-700">•</span>
                        <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>10% Escrow Shield Protected</span>
                        </span>
                      </div>
                    </div>

                    {/* Bottom: Financial Terms & CTAs */}
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-t border-slate-100 pt-4 dark:border-navy-800">
                      {/* Financial Breakdown (Semantic Definition List) */}
                      <dl className="flex flex-wrap items-baseline gap-4 sm:gap-6">
                        <div>
                          <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <span>{isAccepted ? "Agreed Quote (Hired)" : "Your Quoted Bid"}</span>
                            {isAccepted && (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                <span>Locked</span>
                              </span>
                            )}
                          </dt>
                          <dd className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-emerald-700 dark:text-emerald-400">
                            {payout.formattedTotal}
                          </dd>
                          <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>Net take-home (90%):</span>
                            <strong className="text-slate-900 dark:text-slate-100">
                              {payout.formattedNet}
                            </strong>
                            <span className="text-slate-400">
                              (-{payout.formattedFee} fee)
                            </span>
                          </div>
                        </div>

                        <div className="border-l border-slate-200 pl-4 dark:border-navy-800">
                          <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Client Budget
                          </dt>
                          <dd className="mt-1 text-sm sm:text-base font-bold text-slate-700 dark:text-slate-300">
                            {clientBudgetStr}
                          </dd>
                          {isSameAsClientBudget && (
                            <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              Matched exact client budget
                            </p>
                          )}
                        </div>
                      </dl>

                      {/* Action CTAs */}
                      <div className="flex items-center gap-2">
                        {isPending && (
                          <Link
                            href={`/tasks/${offer.taskId}/make-offer?edit=true`}
                            className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-200 dark:hover:bg-navy-700 active:scale-[0.98]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            <span>Edit Quote</span>
                          </Link>
                        )}

                        <Link
                          href={`/tasks/${offer.taskId}`}
                          className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-500 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 active:scale-[0.98]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View Task &amp; Chat</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* ── 5. TASKER PRO TIP BANNER ── */}
      <section
        aria-label="Tasker quote optimization tips"
        className="rounded-2xl sm:rounded-3xl border border-emerald-900/40 bg-linear-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 sm:p-8 text-white shadow-md"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-sm sm:text-base font-black">
              <Sparkles className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span>How to Win 3x More Customer Quotes in Lagos</span>
            </h3>
            <p className="max-w-2xl text-xs text-emerald-200/90 leading-relaxed">
              Customers choose taskers who specify estimated completion dates and provide a clear
              materials breakdown in their proposals. Always respond promptly in workspace chat once
              a client reviews your bid.
            </p>
          </div>

          <Link
            href="/tasks"
            className="inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-emerald-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
          >
            <span>Browse Open Leads</span>
            <ArrowUpRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

/**
 * 1:1 Matching Zero-CLS Loading Skeleton
 */
function MyApplicationsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your submitted quotes and bids"
      className="mx-auto max-w-6xl px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 animate-pulse"
    >
      {/* Header Skeleton */}
      <div className="h-32 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-navy-800" />

      {/* 4 Metric Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-slate-200 dark:bg-navy-800"
          />
        ))}
      </div>

      {/* Tab Filter Skeleton */}
      <div className="flex gap-2">
        <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-navy-800" />
      </div>

      {/* Proposals Feed Skeleton */}
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-48 sm:h-44 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-navy-800"
          />
        ))}
      </div>

      {/* Tip Banner Skeleton */}
      <div className="h-24 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-navy-800" />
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