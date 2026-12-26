import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { desc, eq, and, sql, ilike, or } from 'drizzle-orm';
import { db } from '@/db';
import { tasks, categories, users, taskerProfiles, applications } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { formatMoney } from '@/lib/payments/money';
import {
  Plus,
  Clock,
  Briefcase,
  CheckCircle2,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Search,
  Pencil,
  Lock,
  ArrowUpRight,
  Sparkles,
  Zap,
  Wrench,
  Home,
  AlertTriangle,
  ArrowRight,
  Calendar,
  X,
  Wallet,
  BadgeCheck,
  MessagesSquare,
  Phone,
  HardHat,
} from 'lucide-react';

export const metadata = {
  title: 'Customer Dashboard | TASK 4 CASH Lagos',
  description:
    'Manage your tasks, evaluate bids from verified Lagos artisans, and release escrow payments securely.',
};

type StatusConfig = {
  label: string;
  badge: string;
  dot: string;
  actionLabel: string;
  canEdit: boolean;
  accent: string;
  actionClass: string;
  guidance: string;
};

const STATUS_CONFIG: Record<string, StatusConfig> = {
  draft: {
    label: 'Draft',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    dot: 'bg-slate-400',
    actionLabel: 'Complete Draft',
    canEdit: true,
    accent: 'bg-slate-300 dark:bg-slate-600',
    actionClass: 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white',
    guidance: 'Finish posting details to start receiving artisan quotes.',
  },
  open: {
    label: 'Accepting Quotes',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500 animate-pulse',
    actionLabel: 'Review Quotes',
    canEdit: true,
    accent: 'bg-emerald-500',
    actionClass: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs shadow-emerald-600/20',
    guidance: 'Verified Lagos artisans can now submit quotes for your review.',
  },
  reviewing_applications: {
    label: 'Reviewing Quotes',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500 animate-pulse',
    actionLabel: 'Hire Artisan',
    canEdit: true,
    accent: 'bg-amber-500',
    actionClass: 'bg-amber-600 hover:bg-amber-500 text-white shadow-xs shadow-amber-600/20',
    guidance: 'Quotes submitted. Compare artisan profiles, ratings, and hire.',
  },
  assigned: {
    label: 'Artisan Assigned',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    dot: 'bg-blue-500',
    actionLabel: 'Fund Escrow',
    canEdit: false,
    accent: 'bg-blue-500',
    actionClass: 'bg-blue-600 hover:bg-blue-500 text-white shadow-xs shadow-blue-600/20',
    guidance: 'Lock agreed funds in escrow so the artisan can start work.',
  },
  in_progress: {
    label: 'In Progress',
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    dot: 'bg-indigo-500',
    actionLabel: 'Track Progress',
    canEdit: false,
    accent: 'bg-indigo-500',
    actionClass: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs shadow-indigo-600/20',
    guidance: 'Funds locked in escrow. Artisan is currently working.',
  },
  submitted_for_completion: {
    label: 'Awaiting Your Approval',
    badge: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    dot: 'bg-purple-500 animate-pulse',
    actionLabel: 'Inspect & Release',
    canEdit: false,
    accent: 'bg-purple-500',
    actionClass: 'bg-purple-600 hover:bg-purple-500 text-white shadow-xs shadow-purple-600/20',
    guidance: 'Work marked complete. Inspect deliverable and release payment.',
  },
  completed: {
    label: 'Completed & Paid',
    badge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-600',
    actionLabel: 'View Receipt',
    canEdit: false,
    accent: 'bg-emerald-600',
    actionClass: 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-slate-900 dark:text-white',
    guidance: 'Escrow payment released. Job closed successfully.',
  },
  disputed: {
    label: 'Dispute in Review',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    dot: 'bg-rose-500',
    actionLabel: 'View Dispute',
    canEdit: false,
    accent: 'bg-rose-500',
    actionClass: 'bg-rose-600 hover:bg-rose-500 text-white shadow-xs shadow-rose-600/20',
    guidance: 'TASK 4 CASH mediation team is reviewing this task within 48 hours.',
  },
};

const POPULAR_LAGOS_TEMPLATES = [
  {
    title: 'AC Servicing & Gas Refill',
    category: 'HVAC & Appliance Repairs',
    area: 'Lekki • VI • Ikoyi',
    price: 'From ₦15,000',
    icon: Zap,
  },
  {
    title: 'Generator Mechanic & Servicing',
    category: 'Generator & Electricals',
    area: 'Ikeja • Magodo • Omole',
    price: 'From ₦12,000',
    icon: Wrench,
  },
  {
    title: 'Full House Deep Cleaning',
    category: 'Cleaning & Janitorial',
    area: 'Yaba • Surulere • Gbagada',
    price: 'From ₦25,000',
    icon: Home,
  },
];

function formatCustomerBudget(
  fixedVal?: number | string | null,
  minVal?: number | string | null,
  maxVal?: number | string | null,
  currency = 'NGN'
): string {
  const min = minVal != null && minVal !== '' ? Number(minVal) : null;
  const max = maxVal != null && maxVal !== '' ? Number(maxVal) : null;

  const validMin = min != null && !Number.isNaN(min) && min > 0 ? min : null;
  const validMax = max != null && !Number.isNaN(max) && max > 0 ? max : null;

  if (validMin != null && validMax != null && validMax > validMin) {
    return `${formatMoney(validMin, currency)} – ${formatMoney(validMax, currency)}`;
  }
  if (validMin != null && validMax != null && validMin === validMax) {
    return formatMoney(validMin, currency);
  }
  if (validMin != null) return `From ${formatMoney(validMin, currency)}`;
  if (validMax != null) return `Up to ${formatMoney(validMax, currency)}`;

  return 'Negotiable';
}

function getLagosGreeting(): string {
  try {
    const hourStr = new Intl.DateTimeFormat('en-NG', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Africa/Lagos',
    }).format(new Date());
    const hour = parseInt(hourStr, 10);
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  } catch {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }
}

function getTodayLabel(): string {
  try {
    return new Intl.DateTimeFormat('en-NG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'Africa/Lagos',
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }
}

interface DashboardPageProps {
  searchParams: Promise<{
    tab?: string;
    q?: string;
  }>;
}

async function DashboardContent({ searchParams }: DashboardPageProps) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { tab = 'all', q = '' } = await searchParams;

  const conditions = [eq(tasks.customerId, user.id)];

  if (tab === 'open') {
    conditions.push(
      or(eq(tasks.status, 'open'), eq(tasks.status, 'reviewing_applications'))!
    );
  } else if (tab === 'in_progress') {
    conditions.push(
      or(eq(tasks.status, 'assigned'), eq(tasks.status, 'in_progress'))!
    );
  } else if (tab === 'approval') {
    conditions.push(eq(tasks.status, 'submitted_for_completion'));
  } else if (tab === 'completed') {
    conditions.push(eq(tasks.status, 'completed'));
  }

  if (q.trim()) {
    conditions.push(
      or(ilike(tasks.title, `%${q.trim()}%`), ilike(tasks.city, `%${q.trim()}%`))!
    );
  }

  // 1. Check if this user is also a registered Artisan / Tasker
  const [existingTaskerProfile] = await db
    .select({ id: taskerProfiles.id })
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, user.id))
    .limit(1);

  const isDualRoleUser = Boolean(existingTaskerProfile) || user.role === 'tasker';

  // 2. Fetch user tasks with assigned artisan info joined safely
  const myTasks = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      budgetMin: tasks.budgetMin,
      budgetMax: tasks.budgetMax,
      city: tasks.city,
      state: tasks.state,
      locationType: tasks.locationType,
      createdAt: tasks.createdAt,
      categoryName: categories.name,
      assignedToId: tasks.assignedToId,
      artisanName: users.name,
      artisanImage: users.image,
      artisanPhone: users.phone,
      artisanHeadline: taskerProfiles.headline,
      artisanVerified: taskerProfiles.isVerified,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .leftJoin(users, eq(tasks.assignedToId, users.id))
    .leftJoin(taskerProfiles, eq(tasks.assignedToId, taskerProfiles.userId))
    .where(and(...conditions))
    .orderBy(desc(tasks.createdAt))
    .limit(50);

  // 3. Fetch quotes/offers count received per task
  const quotesCountMap = new Map<string, number>();
  if (myTasks.length > 0) {
    try {
      const quotesCounts = await db
        .select({
          taskId: applications.taskId,
          count: sql<number>`count(${applications.id})::int`,
        })
        .from(applications)
        .groupBy(applications.taskId);

      for (const row of quotesCounts) {
        if (row.taskId) {
          quotesCountMap.set(row.taskId, Number(row.count) || 0);
        }
      }
    } catch {
      // Ignore if table mapping variation
    }
  }

  // 4. Aggregate status counts
  const counts = await db
    .select({ status: tasks.status, count: sql<number>`count(*)::int` })
    .from(tasks)
    .where(eq(tasks.customerId, user.id))
    .groupBy(tasks.status);

  const countMap: Record<string, number> = {};
  counts.forEach((c) => {
    countMap[c.status] = c.count;
  });

  const totalTasks = Object.values(countMap).reduce((a, b) => a + b, 0);
  const openCount = (countMap['open'] ?? 0) + (countMap['reviewing_applications'] ?? 0);
  const inProgressCount = (countMap['assigned'] ?? 0) + (countMap['in_progress'] ?? 0);
  const approvalCount = countMap['submitted_for_completion'] ?? 0;
  const completedCount = countMap['completed'] ?? 0;

  // Tasks with offers waiting for customer review
  const tasksWithOffers = myTasks.filter(
    (t) =>
      (!t.assignedToId || t.status === 'open' || t.status === 'reviewing_applications') &&
      (quotesCountMap.get(t.id) || 0) > 0
  );

  const firstName = user.name ? user.name.split(' ')[0] : 'Customer';
  const greeting = getLagosGreeting();
  const todayLabel = getTodayLabel();
  const initial = (firstName.charAt(0) || 'C').toUpperCase();

  const tabHref = (id: string) => {
    const base = id === 'all' ? '/dashboard' : `/dashboard?tab=${id}`;
    if (!q.trim()) return base;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}q=${encodeURIComponent(q.trim())}`;
  };

  const clearSearchHref = tab === 'all' ? '/dashboard' : `/dashboard?tab=${tab}`;

  const TABS = [
    { id: 'all', label: 'All Tasks', count: totalTasks },
    { id: 'open', label: 'Accepting Quotes', count: openCount },
    { id: 'in_progress', label: 'Active Artisans', count: inProgressCount },
    { id: 'approval', label: 'Approval Needed', count: approvalCount },
    { id: 'completed', label: 'Completed', count: completedCount },
  ];

  const KPIS = [
    {
      id: 'all',
      label: 'Total Posted',
      value: totalTasks,
      sub: 'All-time listings',
      icon: Briefcase,
      iconCls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
      valueCls: 'text-slate-900 dark:text-white',
      barCls: 'bg-slate-400',
      href: '/dashboard',
      active: tab === 'all',
      ring: 'border-slate-900 dark:border-white ring-2 ring-slate-900/10 dark:ring-white/10',
    },
    {
      id: 'open',
      label: 'Accepting Quotes',
      value: openCount,
      sub: 'Awaiting hire',
      icon: Clock,
      iconCls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
      valueCls: 'text-emerald-600 dark:text-emerald-400',
      barCls: 'bg-emerald-500',
      href: '/dashboard?tab=open',
      active: tab === 'open',
      ring: 'border-emerald-500 ring-2 ring-emerald-500/20',
    },
    {
      id: 'in_progress',
      label: 'Active Artisans',
      value: inProgressCount,
      sub: 'Working in escrow',
      icon: Lock,
      iconCls: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
      valueCls: 'text-indigo-600 dark:text-indigo-400',
      barCls: 'bg-indigo-500',
      href: '/dashboard?tab=in_progress',
      active: tab === 'in_progress',
      ring: 'border-indigo-500 ring-2 ring-indigo-500/20',
    },
    {
      id: 'completed',
      label: 'Completed',
      value: completedCount,
      sub: 'Closed & released',
      icon: CheckCircle2,
      iconCls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
      valueCls: 'text-slate-900 dark:text-white',
      barCls: 'bg-emerald-600',
      href: '/dashboard?tab=completed',
      active: tab === 'completed',
      ring: 'border-emerald-600 ring-2 ring-emerald-600/20',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl w-full space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      {/* ── 0. DUAL-ROLE BANNER ── */}
      {isDualRoleUser && (
        <div className="rounded-2xl border-2 border-amber-300 bg-linear-to-r from-amber-500/15 via-amber-500/5 to-emerald-500/10 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
                <HardHat className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>You are currently in Customer View</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                    Artisan Pro
                  </span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Looking to review tasks you quoted on, view hired client jobs, or find new artisan work?
                </p>
              </div>
            </div>
            <Link
              href="/tasker/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500 dark:text-slate-950 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-600 dark:hover:bg-amber-400 transition-colors shrink-0 whitespace-nowrap"
            >
              <span>Go to Artisan Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* ── 1. COMMAND HEADER WITH PRIMARY ACTIONS ── */}
      <header className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
          {/* User Profile Avatar with Fallback Initial */}
          {user.image ? (
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-xs dark:border-slate-800 sm:h-14 sm:w-14">
              <Image
                src={user.image}
                alt={user.name ?? 'User profile photo'}
                width={56}
                height={56}
                className="h-full w-full object-cover"
                priority
              />
            </div>
          ) : (
            <div
              aria-hidden
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-base font-black text-white shadow-xs dark:bg-emerald-600 sm:h-14 sm:w-14 sm:text-xl"
            >
              {initial}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Escrow Protected</span>
              </span>
              <span className="text-[11px] font-medium text-slate-400 truncate">
                {todayLabel} • Lagos
              </span>
            </div>
            <h1 className="truncate text-xl font-black tracking-tight text-slate-900 dark:text-white sm:text-2xl lg:text-3xl">
              {greeting}, {firstName}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
              Review artisan quotes, track active taskers, and release payment
              only when you approve the work.
            </p>
          </div>
        </div>

        {/* Clean Dashboard Actions */}
        <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <Link
            href="/tasks"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-initial"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span>Marketplace</span>
          </Link>
          <Link
            href="/tasks/create"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs shadow-emerald-600/25 transition hover:bg-emerald-500 active:scale-[0.98] sm:flex-initial"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Post a Task</span>
          </Link>
        </div>
      </header>

      {/* ── 2. NEW OFFERS ALERT BANNER ── */}
      {tasksWithOffers.length > 0 && (
        <div className="rounded-2xl border-2 border-emerald-500/80 bg-emerald-50/90 dark:bg-emerald-950/40 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  Artisans have submitted quotes for your task!
                </h3>
                <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
                  You have offers ready on{' '}
                  <strong>&ldquo;{tasksWithOffers[0].title}&rdquo;</strong>. Review
                  profiles, check pricing, and hire.
                </p>
              </div>
            </div>
            <Link
              href={`/tasks/${tasksWithOffers[0].id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors shrink-0"
            >
              <span>Review Offers ({quotesCountMap.get(tasksWithOffers[0].id) || 1})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* ── 3. APPROVAL ALERT ── */}
      {approvalCount > 0 && (
        <div
          role="alert"
          className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-linear-to-r from-purple-950 via-indigo-950 to-slate-900 p-4 text-white shadow-lg sm:p-6"
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="mt-0.5 shrink-0 rounded-xl border border-white/10 bg-white/10 p-2">
                <AlertTriangle className="h-5 w-5 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-purple-200">
                  <span>Action required</span>
                  <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                </p>
                <p className="mt-1 text-sm font-bold sm:text-base">
                  {approvalCount} task{approvalCount > 1 ? 's' : ''} submitted for completion
                </p>
                <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-purple-200/80">
                  Inspect the work in person or via photos, then release escrow directly to the artisan.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
              <Link
                href="/dashboard?tab=approval"
                className="inline-flex min-h-10.5 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-purple-950 shadow-xs transition hover:bg-purple-50"
              >
                <span>Review Deliverables</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. KPI GRID ── */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {KPIS.map((kpi) => {
          const pct =
            totalTasks > 0 ? Math.max(6, Math.round((kpi.value / totalTasks) * 100)) : 0;
          return (
            <Link
              key={kpi.id}
              href={kpi.href}
              aria-current={kpi.active ? 'page' : undefined}
              className={`group min-w-0 rounded-2xl border bg-white p-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 sm:p-5 ${
                kpi.active
                  ? kpi.ring
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8 sm:rounded-xl ${kpi.iconCls}`}
                >
                  <kpi.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p className={`mt-2 text-xl font-black tabular-nums tracking-tight sm:text-3xl ${kpi.valueCls}`}>
                {kpi.value}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">
                {kpi.sub}
              </p>
              <div className="mt-2.5 sm:mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${kpi.barCls}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>

      {/* ── 5. MAIN SPLIT: FEED + SIDEBAR ── */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8 min-w-0">
          {/* Filter card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex flex-col gap-3">
              {/* Tab Bar */}
              <div
                role="tablist"
                aria-label="Filter tasks by status"
                className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1.5 pt-0.5 no-scrollbar sm:mx-0 sm:px-1 sm:pb-0 sm:pt-0 sm:rounded-xl sm:border sm:border-slate-200/80 sm:bg-slate-50 sm:p-1 sm:dark:border-slate-800 sm:dark:bg-slate-950/60"
              >
                {TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <Link
                      key={t.id}
                      role="tab"
                      aria-selected={active}
                      href={tabHref(t.id)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-slate-900 text-white shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'bg-slate-100/70 text-slate-600 hover:text-slate-900 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:text-white sm:bg-transparent'
                      }`}
                    >
                      <span>{t.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-black tabular-nums ${
                          active
                            ? 'bg-white/20 text-white dark:bg-emerald-600'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {t.count}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {/* Search Box */}
              <form method="GET" action="/dashboard" role="search" className="relative w-full">
                {tab !== 'all' && <input type="hidden" name="tab" value={tab} />}
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <label htmlFor="dashboard-q" className="sr-only">
                  Search your tasks
                </label>
                <input
                  id="dashboard-q"
                  type="text"
                  name="q"
                  defaultValue={q}
                  placeholder="Search by title or area — e.g. Lekki, generator…"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-20 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                >
                  Search
                </button>
              </form>

              {/* Active Search chip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-900 dark:text-white">{myTasks.length}</span>{' '}
                  task{myTasks.length === 1 ? '' : 's'} shown
                  {q.trim() ? ` for “${q.trim()}”` : ''}
                </p>
                {q.trim() && (
                  <Link
                    href={clearSearchHref}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-2 text-[11px] font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <span className="max-w-45 truncate">Clear: {q.trim()}</span>
                    <X className="h-3 w-3 text-slate-400 group-hover:text-red-500" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Feed */}
          {myTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900 sm:px-6 sm:py-14">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <Briefcase className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-black text-slate-900 dark:text-white sm:text-lg">
                {q ? 'No matching tasks found' : 'No tasks in this view yet'}
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                Post an electrical, plumbing, generator or cleaning job in minutes. Payment stays locked in escrow until you approve.
              </p>
              <div className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row sm:justify-center">
                <Link
                  href="/tasks/create"
                  className="inline-flex min-h-10.5 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Post a Task Now</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {myTasks.map((t) => {
                const quotesCount = quotesCountMap.get(t.id) || 0;
                const hasAssignedArtisan = Boolean(t.assignedToId && t.artisanName);
                const hasOffers = quotesCount > 0 && !hasAssignedArtisan;

                let config = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                if (hasOffers) {
                  config = STATUS_CONFIG.reviewing_applications;
                }

                const budgetText = formatCustomerBudget(null, t.budgetMin, t.budgetMax, 'NGN');
                const postedDate = t.createdAt
                  ? new Date(t.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Recent';

                const locationLabel =
                  t.locationType === 'remote' ? 'Remote Work' : t.city || t.state || 'Lagos State';

                return (
                  <article
                    key={t.id}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div
                      aria-hidden
                      className={`absolute bottom-0 left-0 top-0 w-1 ${config.accent}`}
                    />

                    <div className="p-4 pl-5 sm:p-5 sm:pl-6 space-y-3">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        {/* Task Scope */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            {/* Prominent Offer Badge */}
                            {hasOffers ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200 animate-pulse">
                                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                                <span>
                                  {quotesCount} {quotesCount === 1 ? 'Offer Received' : 'Offers Received'}
                                </span>
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${config.badge}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
                                <span>{config.label}</span>
                              </span>
                            )}

                            <span className="font-medium text-slate-500 dark:text-slate-400 truncate max-w-40">
                              {t.categoryName || 'General Artisan'}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">•</span>
                            <span className="inline-flex items-center gap-1 font-medium text-slate-400">
                              <Calendar className="h-3 w-3 shrink-0" />
                              <span>{postedDate}</span>
                            </span>
                          </div>

                          <Link
                            href={`/tasks/${t.id}`}
                            className="block text-[15px] font-bold text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400 sm:text-base line-clamp-2"
                          >
                            {t.title}
                          </Link>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate max-w-37.5">{locationLabel}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
                              <Wallet className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                {budgetText}
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex shrink-0 items-center gap-2">
                          {config.canEdit && !hasAssignedArtisan && (
                            <Link
                              href={`/tasks/${t.id}/edit`}
                              title="Edit task scope and budget"
                              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200 active:scale-[0.98] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Pencil className="h-3.5 w-3.5 text-slate-500" />
                              <span>Edit</span>
                            </Link>
                          )}
                          <Link
                            href={`/tasks/${t.id}`}
                            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition active:scale-[0.98] ${
                              hasOffers
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs shadow-emerald-600/30'
                                : config.actionClass
                            }`}
                          >
                            <span>
                              {hasOffers
                                ? `Review Offers (${quotesCount})`
                                : config.actionLabel}
                            </span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      {/* ── ASSIGNED ARTISAN VISIBILITY ── */}
                      {hasAssignedArtisan ? (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-50/50 p-3 dark:border-emerald-800/40 dark:bg-emerald-950/30">
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Artisan Avatar / Photo */}
                            {t.artisanImage ? (
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-emerald-500/30 shadow-xs">
                                <Image
                                  src={t.artisanImage}
                                  alt={t.artisanName ?? 'Artisan profile photo'}
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-xs">
                                {t.artisanName?.charAt(0).toUpperCase()}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                  {t.artisanName}
                                </span>
                                {t.artisanVerified && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                                    <BadgeCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                    NIN Verified
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {t.artisanHeadline || 'Hired Artisan on this Task'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {t.artisanPhone && (
                              <a
                                href={`tel:${t.artisanPhone}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <Phone className="h-3 w-3 text-emerald-600" />
                                <span>Call</span>
                              </a>
                            )}
                            <Link
                              href={`/tasks/${t.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-xs"
                            >
                              <MessagesSquare className="h-3 w-3" />
                              <span>Task Workspace</span>
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 pt-1">
                          {hasOffers
                            ? "Artisans have placed competitive quotes on your task. Tap 'Review Offers' to compare proposals and hire."
                            : config.guidance}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT 4-COLS: Templates & Escrow */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4 min-w-0">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-linear-to-br from-slate-900 via-slate-900 to-indigo-950 p-5 text-white shadow-xl sm:p-6">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Instant Task Templates</span>
            </div>
            <h3 className="mt-1.5 text-base font-black leading-snug sm:text-lg">
              Need another artisan in Lagos?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Pre-filled scopes with standard Lekki / Ikeja / Yaba rates. Launch in one tap.
            </p>

            <div className="mt-4 space-y-2">
              {POPULAR_LAGOS_TEMPLATES.map((tmpl) => {
                const Icon = tmpl.icon;
                return (
                  <Link
                    key={tmpl.title}
                    href={`/tasks/create?template=${encodeURIComponent(tmpl.title)}`}
                    className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-emerald-500/40 hover:bg-white/10"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300 transition group-hover:scale-105 group-hover:text-emerald-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-white group-hover:text-emerald-300">
                        {tmpl.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-400">
                        {tmpl.area} • {tmpl.price}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-emerald-300" />
                  </Link>
                );
              })}
            </div>

            <Link
              href="/tasks/create"
              className="mt-3 inline-flex min-h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Post Custom Task</span>
            </Link>
          </div>

          {/* Escrow explainer */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-emerald-600">
                <Lock className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                How escrow protects you
              </h3>
            </div>
            <ol className="mt-4 space-y-3">
              {[
                { icon: Wallet, title: 'You fund escrow', desc: 'Money is locked, not sent.' },
                { icon: MessagesSquare, title: 'Artisan does work', desc: 'Track progress in chat.' },
                { icon: BadgeCheck, title: 'You approve & release', desc: 'Pay only when satisfied.' },
              ].map((s, i) => (
                <li key={s.title} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-black text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                      {s.desc}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl w-full animate-pulse space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-2xl bg-slate-200 dark:bg-slate-800 sm:h-14 sm:w-14" />
          <div className="space-y-2">
            <div className="h-4 w-40 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}