import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq, sql } from 'drizzle-orm';
import { Suspense } from 'react';
import { db } from '@/db';
import { tasks, categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { formatMoney } from '@/lib/payments/money';
import {
  PlusCircle,
  Clock,
  Briefcase,
  CheckCircle2,
  MapPin,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export const instant = false;
export const metadata = { title: 'Customer Dashboard — Task 4 Cash' };

const STATUS_CONFIG: Record<
  string,
  { label: string; badge: string; dot: string }
> = {
  draft: {
    label: 'Draft',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    dot: 'bg-slate-400',
  },
  open: {
    label: 'Accepting Bids',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500 animate-pulse',
  },
  reviewing_applications: {
    label: 'Reviewing Taskers',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500',
  },
  assigned: {
    label: 'Tasker Assigned',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    dot: 'bg-blue-500',
  },
  in_progress: {
    label: 'In Progress (Escrow Funded)',
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    dot: 'bg-indigo-500',
  },
  submitted_for_completion: {
    label: 'Awaiting Your Approval',
    badge: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    dot: 'bg-purple-500 animate-pulse',
  },
  completed: {
    label: 'Completed & Paid',
    badge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-600',
  },
  disputed: {
    label: 'Dispute in Review',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    dot: 'bg-rose-500',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700',
    dot: 'bg-slate-400',
  },
  expired: {
    label: 'Expired',
    badge: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700',
    dot: 'bg-slate-400',
  },
};

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const myTasks = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      budgetMin: tasks.budgetMin,
      budgetMax: tasks.budgetMax,
      currency: tasks.currency,
      city: tasks.city,
      publishedAt: tasks.publishedAt,
      createdAt: tasks.createdAt,
      categoryName: categories.name,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(tasks.customerId, user.id))
    .orderBy(desc(tasks.createdAt))
    .limit(50);

  const counts = await db
    .select({ status: tasks.status, count: sql<number>`count(*)::int` })
    .from(tasks)
    .where(eq(tasks.customerId, user.id))
    .groupBy(tasks.status);

  const countMap: Record<string, number> = {};
  counts.forEach((c) => (countMap[c.status] = c.count));

  const totalTasks = Object.values(countMap).reduce((a, b) => a + b, 0);
  const openCount = (countMap['open'] ?? 0) + (countMap['reviewing_applications'] ?? 0);
  const activeCount =
    (countMap['assigned'] ?? 0) +
    (countMap['in_progress'] ?? 0) +
    (countMap['submitted_for_completion'] ?? 0);
  const completedCount = countMap['completed'] ?? 0;

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200 dark:border-navy-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight">
            Welcome back, {user.name?.split(' ')[0] || 'Customer'}! 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor your posted tasks, active artisans, and safe escrow payouts across Lagos.
          </p>
        </div>

        <Link
          href="/tasks/create"
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold uppercase tracking-wider shadow-sm hover:shadow transition-all shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post a New Task</span>
        </Link>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Posted
            </span>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tabular-nums">
            {totalTasks}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Open For Bids
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {openCount}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Active Jobs
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
            {activeCount}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Completed
            </span>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tabular-nums">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Task List Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900 dark:text-white">
            My Task Activity
          </h2>
          <span className="text-xs font-semibold text-slate-400">
            Showing {myTasks.length} recent
          </span>
        </div>

        {myTasks.length === 0 ? (
          <div className="p-10 sm:p-14 rounded-2xl border border-dashed border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-center max-w-2xl mx-auto my-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
              <Briefcase className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-navy-900 dark:text-white">
              You haven&apos;t posted any tasks yet
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Get AC repairs, plumbing, electrical installations, or cleaning done by verified Lagos artisans backed by NDPA escrow safety.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/tasks/create"
                className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition-all"
              >
                Post a Task in 2 Minutes
              </Link>
              <Link
                href="/tasks"
                className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-navy-900 dark:text-white text-xs font-bold transition-all"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Card Layout */}
            <div className="grid sm:hidden gap-3">
              {myTasks.map((t) => {
                const config = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                const budgetText =
                  t.budgetMin != null && t.budgetMax != null
                    ? `${formatMoney(t.budgetMin, t.currency)} – ${formatMoney(t.budgetMax, t.currency)}`
                    : t.budgetMin != null
                    ? `From ${formatMoney(t.budgetMin, t.currency)}`
                    : t.budgetMax != null
                    ? `Up to ${formatMoney(t.budgetMax, t.currency)}`
                    : 'Negotiable';

                return (
                  <Link
                    key={t.id}
                    href={`/tasks/${t.id}`}
                    className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-2xs hover:border-emerald-500 transition-all flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${config.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
                        <span>{config.label}</span>
                      </span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {budgetText}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-navy-900 dark:text-white line-clamp-2">
                      {t.title}
                    </h3>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100 dark:border-navy-800">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{t.city || 'Lagos'}</span>
                      </span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                        Manage <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden sm:block overflow-hidden rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 shadow-2xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-800/40 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Task Title</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Budget (Kobo Safe)</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800/60">
                  {myTasks.map((t) => {
                    const config = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                    const budgetText =
                      t.budgetMin != null && t.budgetMax != null
                        ? `${formatMoney(t.budgetMin, t.currency)} – ${formatMoney(t.budgetMax, t.currency)}`
                        : t.budgetMin != null
                        ? `From ${formatMoney(t.budgetMin, t.currency)}`
                        : t.budgetMax != null
                        ? `Up to ${formatMoney(t.budgetMax, t.currency)}`
                        : 'Negotiable';

                    return (
                      <tr
                        key={t.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-navy-800/40 transition-colors"
                      >
                        <td className="px-5 py-4">
                          <Link
                            href={`/tasks/${t.id}`}
                            className="font-bold text-navy-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-1"
                          >
                            {t.title}
                          </Link>
                          {t.city && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{t.city}</span>
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {t.categoryName || 'General Service'}
                        </td>
                        <td className="px-5 py-4 text-xs font-bold text-navy-900 dark:text-slate-100 tabular-nums">
                          {budgetText}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${config.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
                            <span>{config.label}</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/tasks/${t.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 transition-colors"
                          >
                            <span>Open</span>
                            <ChevronRight className="w-3.5 h-3.5" />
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
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="flex justify-between items-center pb-6 border-b border-slate-200 dark:border-navy-800">
        <div className="space-y-2">
          <div className="h-7 w-64 bg-slate-200 dark:bg-navy-800 rounded-xl" />
          <div className="h-4 w-96 bg-slate-100 dark:bg-navy-800/60 rounded-lg" />
        </div>
        <div className="h-10 w-36 bg-slate-200 dark:bg-navy-800 rounded-xl" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 h-28"
          />
        ))}
      </div>

      <div className="h-80 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}