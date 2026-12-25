import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listApplicationsForTasker } from "@/modules/applications/service";
import { formatMoney } from "@/lib/payments/money";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Send,
  Tag,
  ChevronRight,
  ShieldCheck,
  Search,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "My Submitted Quotes — Artisan Workspace | Task 4 Cash Lagos",
  description: "Track your task proposals, agreed prices, and hiring statuses in Lagos.",
};

async function MyApplicationsContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/my-applications");
  }

  const quotes = await listApplicationsForTasker(user.id);

  if (quotes.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <Send className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-black text-slate-900 dark:text-white sm:text-lg">
          No quotes submitted yet
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
          Browse open requests from customers in Lagos, send your proposals, and start earning securely in escrow.
        </p>
        <Link
          href="/tasks"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Browse Open Tasks</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const acceptedCount = quotes.filter((q) => q.status === "accepted").length;
  const pendingCount = quotes.filter((q) => q.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* KPI Summary Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Submitted</span>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{quotes.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Hired / Accepted</span>
          <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">{acceptedCount}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Pending Review</span>
          <p className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">{pendingCount}</p>
        </div>
      </div>

      {/* Quote Feed */}
      <div className="space-y-3.5">
        {quotes.map((q) => {
          const isAccepted = q.status === "accepted";
          const isPending = q.status === "pending";

          return (
            <article
              key={q.id}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <div
                aria-hidden
                className={`absolute bottom-0 left-0 top-0 w-1 ${
                  isAccepted ? "bg-emerald-500" : isPending ? "bg-amber-500" : "bg-slate-300 dark:bg-slate-700"
                }`}
              />

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                {/* Left Task & Quote info */}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                        isAccepted
                          ? "border border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : isPending
                          ? "border border-amber-500/20 bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          : "border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {isAccepted ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      <span>{isAccepted ? "Hired / Accepted" : isPending ? "Pending Review" : q.status}</span>
                    </span>

                    {q.categoryName && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <Tag className="h-2.5 w-2.5" />
                        <span>{q.categoryName}</span>
                      </span>
                    )}

                    <span className="text-[11px] font-medium text-slate-400">
                      {formatDistanceToNow(new Date(q.createdAt), { addSuffix: true })}
                    </span>
                  </div>

                  <Link
                    href={`/tasks/${q.taskId}`}
                    className="block text-base font-bold text-slate-900 transition hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                  >
                    {q.taskTitle || "Untitled Task"}
                  </Link>

                  {q.proposal && (
                    <p className="line-clamp-2 rounded-xl bg-slate-50 p-2.5 text-xs italic text-slate-600 dark:bg-slate-950/60 dark:text-slate-300">
                      &ldquo;{q.proposal}&rdquo;
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>{q.taskCity || q.taskState || "Lagos"}</span>
                    </span>
                    {q.estimatedDuration && (
                      <>
                        <span>•</span>
                        <span>Duration: {q.estimatedDuration}</span>
                      </>
                    )}
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Escrow Protected</span>
                    </span>
                  </div>
                </div>

                {/* Right Price & Actions */}
                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0 dark:border-slate-800">
                  <div className="text-left sm:text-right">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Your Proposed Price
                    </span>
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 sm:text-xl">
                      {formatMoney(q.proposedPrice, q.currency ?? "NGN")}
                    </span>
                  </div>

                  <Link
                    href={`/tasks/${q.taskId}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <span>View Task</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function MyApplicationsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
        ))}
      </div>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
        />
      ))}
    </div>
  );
}

export default function MyApplicationsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/tasker/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-500 transition dark:text-emerald-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Workspace</span>
            </Link>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              My Submitted Quotes
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Track your proposals, agreed prices, and customer approvals.
            </p>
          </div>

          <Link
            href="/tasks"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Find New Tasks</span>
          </Link>
        </div>

        <Suspense fallback={<MyApplicationsSkeleton />}>
          <MyApplicationsContent />
        </Suspense>
      </div>
    </div>
  );
}