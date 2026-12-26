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
} from "lucide-react";
import {
  formatNaira,
  formatTaskBudget,
  normalizeNaira,
} from "@/lib/payments/money";

export const metadata: Metadata = {
  title: "My Submitted Quotes & Bids | Task 4 Cash Lagos",
  description:
    "Track your artisan quotes, client proposal decisions, agreed escrow prices, and booking status in Lagos.",
};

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

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "Recently";
  return new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function MyApplicationsSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
      {/* Proposals Feed Skeleton */}
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-44 rounded-3xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}

export default function MyApplicationsPage() {
  return (
    <Suspense fallback={<MyApplicationsSkeleton />}>
      <MyApplicationsContent />
    </Suspense>
  );
}

async function MyApplicationsContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?redirect=/my-applications");
  }

  const myOffers = await db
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
      taskCity: tasks.city,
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
  const totalSubmitted = myOffers.length;
  const pendingOffers = myOffers.filter((o) => o.status === "pending");
  const acceptedOffers = myOffers.filter((o) => o.status === "accepted");
  const rejectedOffers = myOffers.filter((o) => o.status === "rejected");

  const pendingPipelineValue = pendingOffers.reduce((sum, offer) => {
    return sum + normalizeNaira(offer.proposedPrice || 0);
  }, 0);

  const wonEscrowValue = acceptedOffers.reduce((sum, offer) => {
    return sum + normalizeNaira(offer.proposedPrice || 0);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* 1. TOP HEADER & BREADCRUMB */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-500/10 blur-2xl" />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <Link
                href="/tasker/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Artisan Workspace</span>
              </Link>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                My Submitted Quotes & Bids
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                Track client reviews, negotiation approvals, and guaranteed
                escrow payouts in Lagos.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/tasks"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-500 hover:scale-[1.02] active:scale-[0.98]"
              >
                <Search className="h-4 w-4" />
                <span>Explore Lagos Tasks</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 2. PIPELINE INTELLIGENCE METRIC STRIP */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 sm:gap-5">
          {/* Total Submitted */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Proposals
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {totalSubmitted}
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                All-time sent applications
              </p>
            </div>
          </div>

          {/* Under Review Pipeline */}
          <div className="rounded-3xl border border-amber-500/20 bg-amber-50/30 p-5 shadow-xs transition hover:shadow-md dark:border-amber-500/20 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                In Client Review
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">
                {pendingOffers.length}
                <span className="text-xs font-bold text-slate-400 ml-1.5 font-sans">
                  ({formatNaira(pendingPipelineValue)})
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-amber-700/80 dark:text-amber-400/80">
                Awaiting customer decision
              </p>
            </div>
          </div>

          {/* Hired / Accepted */}
          <div className="rounded-3xl border border-emerald-500/20 bg-emerald-50/30 p-5 shadow-xs transition hover:shadow-md dark:border-emerald-500/20 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Hired & Won
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 truncate">
                {acceptedOffers.length}
                <span className="text-xs font-bold text-slate-400 ml-1.5 font-sans">
                  ({formatNaira(wonEscrowValue)})
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-emerald-700/80 dark:text-emerald-400/80">
                Funded & protected in Escrow
              </p>
            </div>
          </div>

          {/* Declined / Expired */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Not Selected
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <XCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-black text-slate-700 dark:text-slate-300">
                {rejectedOffers.length}
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                Closed / other tasker selected
              </p>
            </div>
          </div>
        </div>

        {/* 3. QUOTE CONTRACT FEED */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-white">
                Application History ({myOffers.length})
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              Sorted by newest submissions
            </span>
          </div>

          {myOffers.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Send className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-black text-slate-900 dark:text-white sm:text-lg">
                No quotes submitted yet
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                Search verified Lagos customer tasks, propose your best pricing,
                and receive guaranteed direct bank deposits.
              </p>
              <Link
                href="/tasks"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Explore Open Lagos Tasks</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {myOffers.map((offer) => {
                const isAccepted = offer.status === "accepted";
                const isRejected = offer.status === "rejected";
                const isPending = !isAccepted && !isRejected;

                return (
                  <article
                    key={offer.id}
                    className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-6"
                  >
                    {/* Left Colored Accent Bar */}
                    <div
                      aria-hidden
                      className={`absolute bottom-0 left-0 top-0 w-1.5 ${
                        isAccepted
                          ? "bg-emerald-500"
                          : isPending
                            ? "bg-amber-500"
                            : "bg-slate-300 dark:bg-slate-700"
                      }`}
                    />

                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between pl-2">
                      {/* Left: Task & Proposal Brief */}
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Status Badge */}
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                              isAccepted
                                ? "border border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : isPending
                                  ? "border border-amber-500/20 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {isAccepted ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            ) : isRejected ? (
                              <XCircle className="h-3.5 w-3.5 text-slate-400" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 text-amber-600 animate-pulse" />
                            )}
                            <span>
                              {isAccepted
                                ? "Hired / Accepted"
                                : isRejected
                                  ? "Not Selected"
                                  : "Under Client Review"}
                            </span>
                          </span>

                          {/* Category Tag */}
                          <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {offer.categoryName || "Artisan Service"}
                          </span>

                          <span className="text-[11px] font-medium text-slate-400">
                            Submitted {getTimeAgo(offer.createdAt)} (
                            {formatDate(offer.createdAt)})
                          </span>
                        </div>

                        {/* Title Link */}
                        <Link
                          href={`/tasks/${offer.taskId}`}
                          className="block text-base font-black text-slate-900 transition hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400 sm:text-lg"
                        >
                          {offer.taskTitle || "Lagos Task"}
                        </Link>

                        {/* Proposal Snippet */}
                        {offer.proposal && (
                          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
                            <p className="line-clamp-2 italic">
                              &ldquo;{offer.proposal}&rdquo;
                            </p>
                          </div>
                        )}

                        {/* Meta Tags (Location, Duration, Escrow) */}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>
                              {offer.taskCity
                                ? `${offer.taskCity}, ${offer.taskState || "Lagos"}`
                                : "Lagos, Nigeria"}
                            </span>
                          </span>
                          {offer.estimatedDuration && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span>Duration: {offer.estimatedDuration}</span>
                              </span>
                            </>
                          )}
                          <span>•</span>
                          <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>Escrow Protected</span>
                          </span>
                        </div>
                      </div>

                      {/* Right: Pricing Contrast & Action CTA */}
                      <div className="flex shrink-0 items-center justify-between gap-6 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0 lg:flex-col lg:items-end lg:justify-center dark:border-slate-800">
                        <div className="text-left lg:text-right">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Your Quoted Price
                          </span>
                          <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 sm:text-2xl">
                            {formatNaira(offer.proposedPrice)}
                          </span>
                          <span className="block text-[11px] text-slate-400 font-medium mt-0.5">
                            Budget:{" "}
                            {formatTaskBudget(
                              offer.taskBudgetMin,
                              offer.taskBudgetMax,
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/tasks/${offer.taskId}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                          >
                            <span>Open Task & Chat</span>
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
        </div>

        {/* 4. ARTISAN WINNING PRO TIP BANNER */}
        <div className="rounded-3xl bg-linear-to-r from-emerald-900 to-slate-900 p-6 text-white shadow-md sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="flex items-center gap-2 text-base font-black">
                <Sparkles className="h-4 w-4 text-amber-400" />
                How to Win 3x More Customer Quotes in Lagos
              </h3>
              <p className="text-xs text-emerald-200/80 max-w-2xl leading-relaxed">
                Customers choose artisans who include estimated timelines and a
                clear materials breakdown in their quotes. Always respond
                promptly in chat once a customer opens your proposal.
              </p>
            </div>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-emerald-50 shrink-0"
            >
              <span>Browse Open Leads</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}