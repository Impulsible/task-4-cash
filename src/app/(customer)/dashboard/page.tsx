export const instant = false;

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect, RedirectType } from "next/navigation";
import { Suspense } from "react";
import { desc, eq, and, sql, ilike, or, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  tasks,
  categories,
  users,
  taskerProfiles,
  applications,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { formatMoney } from "@/lib/payments/money";
import { getClientTrustProfile } from "@/lib/clients/trust";
import { ClientVerificationCard } from "@/components/clients/client-verification-card";
import { ClientTrustBadge } from "@/components/clients/client-trust-badge";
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
  Users,
} from "lucide-react";

export const metadata = {
  title: "Client Dashboard | TASK 4 CASH Lagos",
  description:
    "Manage your tasks, evaluate bids from verified Lagos taskers, and release escrow payments securely.",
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
    label: "Draft",
    badge:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    dot: "bg-slate-400",
    actionLabel: "Complete Draft",
    canEdit: true,
    accent: "bg-slate-300 dark:bg-slate-600",
    actionClass:
      "bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white",
    guidance: "Finish posting details to start receiving Tasker quotes.",
  },
  open: {
    label: "Accepting Quotes",
    badge:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    dot: "bg-emerald-500 animate-pulse",
    actionLabel: "View Task",
    canEdit: true,
    accent: "bg-emerald-500",
    actionClass: "bg-[#087F5B] hover:bg-[#066347] text-white shadow-xs",
    guidance: "Verified Lagos Taskers can now submit quotes for your review.",
  },
  reviewing_applications: {
    label: "Reviewing Quotes",
    badge:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    dot: "bg-amber-500 animate-pulse",
    actionLabel: "Review Quotes & Hire",
    canEdit: true,
    accent: "bg-amber-500",
    actionClass: "bg-amber-600 hover:bg-amber-500 text-white shadow-xs",
    guidance: "Quotes submitted. Compare Tasker profiles, ratings, and hire.",
  },
  assigned: {
    label: "Tasker Assigned",
    badge:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    dot: "bg-blue-500",
    actionLabel: "Fund Escrow",
    canEdit: false,
    accent: "bg-blue-500",
    actionClass: "bg-blue-600 hover:bg-blue-500 text-white shadow-xs",
    guidance: "Lock agreed funds in escrow to unlock phone calls and start work.",
  },
  in_progress: {
    label: "In Progress",
    badge:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    dot: "bg-indigo-500",
    actionLabel: "Track Progress",
    canEdit: false,
    accent: "bg-indigo-500",
    actionClass: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs",
    guidance: "Funds locked in escrow. Tasker is currently working.",
  },
  submitted_for_completion: {
    label: "Awaiting Your Approval",
    badge:
      "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    dot: "bg-purple-500 animate-pulse",
    actionLabel: "Inspect & Release",
    canEdit: false,
    accent: "bg-purple-500",
    actionClass: "bg-purple-600 hover:bg-purple-500 text-white shadow-xs",
    guidance: "Work marked complete. Inspect deliverable and release payment.",
  },
  completed: {
    label: "Completed & Paid",
    badge:
      "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800",
    dot: "bg-emerald-600",
    actionLabel: "View Receipt",
    canEdit: false,
    accent: "bg-emerald-600",
    actionClass:
      "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-slate-900 dark:text-white",
    guidance: "Escrow payment released. Job closed successfully.",
  },
  disputed: {
    label: "Dispute in Review",
    badge:
      "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    dot: "bg-rose-500",
    actionLabel: "View Dispute",
    canEdit: false,
    accent: "bg-rose-500",
    actionClass: "bg-rose-600 hover:bg-rose-500 text-white shadow-xs",
    guidance: "Mediation team is reviewing this task within 48 hours.",
  },
};

const POPULAR_LAGOS_TEMPLATES = [
  {
    title: "AC Servicing & Gas Refill",
    category: "HVAC & Appliance Repairs",
    area: "Lekki • VI • Ikoyi",
    price: "From ₦15,000",
    icon: Zap,
  },
  {
    title: "Generator Mechanic & Servicing",
    category: "Generator & Electricals",
    area: "Ikeja • Magodo • Omole",
    price: "From ₦12,000",
    icon: Wrench,
  },
  {
    title: "Full House Deep Cleaning",
    category: "Cleaning & Janitorial",
    area: "Yaba • Surulere • Gbagada",
    price: "From ₦25,000",
    icon: Home,
  },
];

function formatClientBudget(
  minVal?: number | string | null,
  maxVal?: number | string | null,
  currency = "NGN",
): string {
  const min = minVal != null && minVal !== "" ? Number(minVal) : null;
  const max = maxVal != null && maxVal !== "" ? Number(maxVal) : null;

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

  return "Negotiable";
}

function getCategoryColor(name?: string | null): string {
  if (!name) {
    return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  }
  const n = name.toLowerCase();
  if (n.includes("clean") || n.includes("janitor")) {
    return "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800";
  }
  if (
    n.includes("electric") ||
    n.includes("generator") ||
    n.includes("power")
  ) {
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800";
  }
  if (n.includes("plumb") || n.includes("pipe") || n.includes("water")) {
    return "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800";
  }
  if (n.includes("paint") || n.includes("decor") || n.includes("carpent")) {
    return "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800";
  }
  if (n.includes("hvac") || n.includes("ac") || n.includes("appliance")) {
    return "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800";
  }
  return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
}

function getLagosGreeting(): string {
  try {
    const hourStr = new Intl.DateTimeFormat("en-NG", {
      hour: "numeric",
      hour12: false,
      timeZone: "Africa/Lagos",
    }).format(new Date());
    const hour = parseInt(hourStr, 10);
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  } catch {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }
}

function getTodayLabel(): string {
  try {
    return new Intl.DateTimeFormat("en-NG", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Africa/Lagos",
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }
}

function safeFormatDate(val?: Date | string | null): string {
  if (!val) return "Recent";
  try {
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) return "Recent";
    return parsed.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "Recent";
  }
}

interface DashboardPageProps {
  searchParams: Promise<{
    tab?: string;
    q?: string;
  }>;
}

interface DashboardContentProps {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
  searchParams: {
    tab?: string;
    q?: string;
  };
}

async function DashboardContent({ user, searchParams }: DashboardContentProps) {
  const { tab = "all", q = "" } = searchParams;
  const trimmedQ = q.trim();

  const conditions = [eq(tasks.customerId, user.id)];

  if (tab === "open") {
    conditions.push(
      or(eq(tasks.status, "open"), eq(tasks.status, "reviewing_applications"))!,
    );
  } else if (tab === "in_progress") {
    conditions.push(
      or(eq(tasks.status, "assigned"), eq(tasks.status, "in_progress"))!,
    );
  } else if (tab === "approval") {
    conditions.push(eq(tasks.status, "submitted_for_completion"));
  } else if (tab === "completed") {
    conditions.push(eq(tasks.status, "completed"));
  }

  if (trimmedQ) {
    conditions.push(
      or(
        ilike(tasks.title, `%${trimmedQ}%`),
        ilike(tasks.city, `%${trimmedQ}%`),
      )!,
    );
  }

  const [existingTaskerProfile, clientTrust, myTasks, counts] = await Promise.all([
    db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1)
      .then((rows) => rows[0]),
    getClientTrustProfile(user.id),
    db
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
        taskerName: users.name,
        taskerImage: users.image,
        taskerPhone: users.phone,
        taskerHeadline: taskerProfiles.headline,
        taskerVerified: taskerProfiles.isVerified,
      })
      .from(tasks)
      .leftJoin(categories, eq(tasks.categoryId, categories.id))
      .leftJoin(users, eq(tasks.assignedToId, users.id))
      .leftJoin(taskerProfiles, eq(tasks.assignedToId, taskerProfiles.userId))
      .where(and(...conditions))
      .orderBy(desc(tasks.createdAt))
      .limit(50),
    db
      .select({ status: tasks.status, count: sql<number>`count(*)::int` })
      .from(tasks)
      .where(eq(tasks.customerId, user.id))
      .groupBy(tasks.status),
  ]);

  const isDualRoleUser =
    Boolean(existingTaskerProfile) || user.role === "tasker";

  const quotesCountMap = new Map<string, number>();
  const userTaskIds = myTasks.map((t) => t.id);

  if (userTaskIds.length > 0) {
    try {
      const quotesCounts = await db
        .select({
          taskId: applications.taskId,
          count: sql<number>`count(${applications.id})::int`,
        })
        .from(applications)
        .where(inArray(applications.taskId, userTaskIds))
        .groupBy(applications.taskId);

      for (const row of quotesCounts) {
        if (row.taskId) {
          quotesCountMap.set(row.taskId, Number(row.count) || 0);
        }
      }
    } catch {
      // Graceful fallback
    }
  }

  const countMap: Record<string, number> = {};
  counts.forEach((c) => {
    countMap[c.status] = Number(c.count) || 0;
  });

  const totalTasks = Object.values(countMap).reduce((a, b) => a + b, 0);
  const openCount =
    (countMap["open"] ?? 0) + (countMap["reviewing_applications"] ?? 0);
  const inProgressCount =
    (countMap["assigned"] ?? 0) + (countMap["in_progress"] ?? 0);
  const approvalCount = countMap["submitted_for_completion"] ?? 0;
  const completedCount = countMap["completed"] ?? 0;

  const tasksWithOffers = myTasks.filter(
    (t) =>
      (!t.assignedToId ||
        t.status === "open" ||
        t.status === "reviewing_applications") &&
      (quotesCountMap.get(t.id) || 0) > 0,
  );

  const totalQuotesAwaiting = tasksWithOffers.reduce(
    (acc, t) => acc + (quotesCountMap.get(t.id) || 0),
    0,
  );

  const firstName = user.name ? user.name.split(" ")[0] : "Client";
  const greeting = getLagosGreeting();
  const todayLabel = getTodayLabel();
  const initial = (firstName.charAt(0) || "C").toUpperCase();

  const tabHref = (id: string) => {
    const base = id === "all" ? "/dashboard" : `/dashboard?tab=${encodeURIComponent(id)}`;
    if (!trimmedQ) return base;
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}q=${encodeURIComponent(trimmedQ)}`;
  };

  const clearSearchHref =
    tab === "all" ? "/dashboard" : `/dashboard?tab=${encodeURIComponent(tab)}`;

  const TABS = [
    { id: "all", label: "All Tasks", count: totalTasks },
    { id: "open", label: "Accepting Quotes", count: openCount },
    { id: "in_progress", label: "Active Taskers", count: inProgressCount },
    { id: "approval", label: "Approval Needed", count: approvalCount },
    { id: "completed", label: "Completed", count: completedCount },
  ];

  const KPIS = [
    {
      id: "all",
      label: "Total Posted",
      value: totalTasks,
      sub: "Manage in My Tasks",
      icon: Briefcase,
      iconCls:
        "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
      valueCls: "text-slate-900 dark:text-white",
      barCls: "bg-slate-400 dark:bg-slate-500",
      href: "/my-tasks",
      active: false,
      ring: "border-slate-900 dark:border-white ring-2 ring-slate-900/10 dark:ring-white/10",
    },
    {
      id: "open",
      label: "Accepting Quotes",
      value: openCount,
      sub: "Compare quotes",
      icon: Clock,
      iconCls:
        "bg-emerald-50 dark:bg-emerald-950/60 text-[#087F5B] dark:text-emerald-400",
      valueCls: "text-[#087F5B] dark:text-emerald-400",
      barCls: "bg-[#087F5B]",
      href: "/my-tasks?tab=open",
      active: false,
      ring: "border-emerald-500 ring-2 ring-emerald-500/20",
    },
    {
      id: "in_progress",
      label: "Active Taskers",
      value: inProgressCount,
      sub: "In Escrow workspace",
      icon: Lock,
      iconCls:
        "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
      valueCls: "text-indigo-600 dark:text-indigo-400",
      barCls: "bg-indigo-500",
      href: "/my-tasks?tab=in_progress",
      active: false,
      ring: "border-indigo-500 ring-2 ring-indigo-500/20",
    },
    {
      id: "completed",
      label: "Completed",
      value: completedCount,
      sub: "Closed & released",
      icon: CheckCircle2,
      iconCls:
        "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
      valueCls: "text-slate-900 dark:text-white",
      barCls: "bg-emerald-600",
      href: "/my-tasks?tab=completed",
      active: false,
      ring: "border-emerald-600 ring-2 ring-emerald-600/20",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl w-full space-y-4 sm:space-y-6 lg:space-y-8 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
      {/* ── 0. DUAL-ROLE BANNER ── */}
      {isDualRoleUser && (
        <aside
          aria-label="Account view switcher"
          className="rounded-2xl border border-amber-300 bg-linear-to-r from-amber-500/10 via-amber-500/5 to-transparent p-4 sm:p-5 shadow-xs dark:border-amber-800/80"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
                <HardHat className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    You are in Client View
                  </h2>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/80 dark:text-amber-200">
                    Tasker Account
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  Looking to review bids you submitted or find new jobs in Lagos?
                </p>
              </div>
            </div>
            <Link
              href="/tasker/dashboard"
              prefetch={false}
              className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#087F5B] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 shrink-0"
            >
              <span>Go to Tasker Dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      )}

      {/* ── 1. COMMAND HEADER WITH PRIMARY ACTIONS ── */}
      <header className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
          {user.image ? (
            <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-xs dark:border-slate-800">
              <Image
                src={user.image}
                alt={user.name ?? "User profile photo"}
                width={56}
                height={56}
                className="h-full w-full object-cover"
                priority
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm sm:text-xl font-black text-white shadow-xs dark:bg-[#087F5B]"
            >
              {initial}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-[#087F5B] dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>100% Escrow Protected</span>
              </span>

              {clientTrust && (
                <ClientTrustBadge
                  trustTier={clientTrust.trustTier}
                  size="sm"
                />
              )}

              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {todayLabel}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 dark:text-white truncate">
              {greeting}, {firstName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 sm:line-clamp-none max-w-2xl leading-relaxed">
              Review quotes, track active Taskers, and release escrow payments
              only when you approve the delivered work.
            </p>
          </div>
        </div>

        {/* Dashboard Quick Actions */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0 w-full lg:w-auto">
          <Link
            href="/my-tasks"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Briefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>My Tasks Hub</span>
          </Link>
          <Link
            href="/tasks/create"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white shadow-xs shadow-emerald-950/20 transition hover:bg-[#066347] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            <span>Post a Task</span>
          </Link>
        </div>
      </header>

      {/* ── 2. EXECUTIVE PROPOSALS ALERT ── */}
      {tasksWithOffers.length > 0 && (
        <section
          aria-label="Proposals awaiting client review"
          className="rounded-2xl sm:rounded-3xl border border-emerald-200/90 bg-linear-to-r from-emerald-50/90 via-white to-emerald-50/40 p-4 sm:p-5 shadow-xs dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-emerald-950/20"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#087F5B] text-white shadow-xs">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-100/90 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#087F5B] dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300">
                    <span
                      className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"
                      aria-hidden="true"
                    />
                    Action Recommended
                  </span>
                </div>

                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  {tasksWithOffers.length === 1
                    ? `${totalQuotesAwaiting} Tasker ${totalQuotesAwaiting === 1 ? "Quote" : "Quotes"} Ready for Review`
                    : `${totalQuotesAwaiting} Quotes Received Across ${tasksWithOffers.length} Tasks`}
                </h2>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tasksWithOffers.length === 1 ? (
                    <>
                      Taskers are ready to work on{" "}
                      <strong className="text-slate-900 dark:text-white">
                        &ldquo;{tasksWithOffers[0].title}&rdquo;
                      </strong>
                      . Compare proposals, verified credentials, and hire.
                    </>
                  ) : (
                    <>
                      You have pending quotes on{" "}
                      <strong className="text-slate-900 dark:text-white">
                        &ldquo;{tasksWithOffers[0].title}&rdquo;
                      </strong>
                      {tasksWithOffers.length > 1 && (
                        <span>
                          {" "}
                          and {tasksWithOffers.length - 1} other{" "}
                          {tasksWithOffers.length - 1 === 1 ? "task" : "tasks"}
                        </span>
                      )}
                      .
                    </>
                  )}
                </p>

                {/* Quick Task Switcher Chips */}
                {tasksWithOffers.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {tasksWithOffers.slice(0, 3).map((task) => {
                      const count = quotesCountMap.get(task.id) || 1;
                      return (
                        <Link
                          key={task.id}
                          href={`/my-tasks/${task.id}/applicants`}
                          className="inline-flex min-h-11 items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 hover:text-[#087F5B] transition-colors shadow-2xs"
                        >
                          <span className="truncate max-w-44">
                            {task.title}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-[#087F5B] dark:bg-emerald-950 dark:text-emerald-300">
                            {count}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 flex items-center">
              <Link
                href={
                  tasksWithOffers.length === 1
                    ? `/my-tasks/${tasksWithOffers[0].id}/applicants`
                    : `/my-tasks?tab=open`
                }
                className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xs shadow-emerald-950/20 transition-all hover:bg-[#066347] active:scale-[0.98]"
              >
                <span>
                  {tasksWithOffers.length === 1
                    ? `Review Offers (${totalQuotesAwaiting})`
                    : `View All ${tasksWithOffers.length} Active Tasks`}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── 3. APPROVAL ALERT ── */}
      {approvalCount > 0 && (
        <section
          role="alert"
          aria-label="Deliverables awaiting approval"
          className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-linear-to-r from-purple-950 via-indigo-950 to-slate-900 p-4 text-white shadow-lg sm:p-6"
        >
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-purple-500/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="shrink-0 rounded-xl border border-white/10 bg-white/10 p-2.5">
                <AlertTriangle
                  className="h-5 w-5 text-amber-300"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-200">
                  <span>Action required</span>
                  <span
                    className="inline-flex h-2 w-2 animate-pulse rounded-full bg-amber-400"
                    aria-hidden="true"
                  />
                </p>
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {approvalCount} task{approvalCount > 1 ? "s" : ""} submitted
                  for completion
                </h2>
                <p className="text-xs leading-relaxed text-purple-200/90">
                  Inspect the work and release escrow directly to your Tasker.
                </p>
              </div>
            </div>
            <Link
              href="/my-tasks?tab=approval"
              className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-purple-950 shadow-xs transition hover:bg-purple-50 shrink-0"
            >
              <span>Review Deliverables</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* ── 4. KPI GRID ── */}
      <section
        aria-label="Task statistics overview"
        className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4"
      >
        {KPIS.map((kpi) => {
          const pct =
            totalTasks > 0
              ? Math.max(6, Math.round((kpi.value / totalTasks) * 100))
              : 0;
          return (
            <Link
              key={kpi.id}
              href={kpi.href}
              className="group min-w-0 rounded-2xl border bg-white p-3.5 sm:p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl ${kpi.iconCls}`}
                  aria-hidden="true"
                >
                  <kpi.icon className="h-4 w-4" />
                </span>
              </div>
              <p
                className={`mt-1.5 sm:mt-2 text-xl sm:text-2xl lg:text-3xl font-black tabular-nums tracking-tight ${kpi.valueCls}`}
              >
                {kpi.value}
              </p>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                {kpi.sub}
              </p>
              <div
                className="mt-2.5 sm:mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${kpi.barCls}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Link>
          );
        })}
      </section>

      {/* ── 5. MAIN FEED + SIDEBAR ── */}
      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-12">
        <section
          aria-label="Client tasks"
          className="space-y-4 lg:col-span-8 min-w-0"
        >
          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex flex-col gap-3">
              {/* Tab Bar */}
              <nav aria-label="Task status filters">
                <ul className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 pt-0.5 scrollbar-none sm:mx-0 sm:px-1 sm:pb-0 sm:pt-0 sm:rounded-xl sm:border sm:border-slate-200/80 sm:bg-slate-50 sm:p-1 sm:dark:border-slate-800 sm:dark:bg-slate-950/60 list-none">
                  {TABS.map((t) => {
                    const active = tab === t.id;
                    return (
                      <li key={t.id} className="shrink-0">
                        <Link
                          href={tabHref(t.id)}
                          aria-current={active ? "page" : undefined}
                          className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 sm:px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all ${
                            active
                              ? "bg-slate-900 text-white shadow-xs dark:bg-slate-800 dark:text-white"
                              : "bg-slate-100/70 text-slate-600 hover:text-slate-900 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:text-white sm:bg-transparent"
                          }`}
                        >
                          <span>{t.label}</span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                              active
                                ? "bg-white/20 text-white dark:bg-[#087F5B]"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {t.count}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Search Box */}
              <form
                method="GET"
                action="/dashboard"
                role="search"
                className="relative w-full"
              >
                {tab !== "all" && (
                  <input type="hidden" name="tab" value={tab} />
                )}
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="dashboard-q" className="sr-only">
                  Search your tasks by title or area
                </label>
                <input
                  id="dashboard-q"
                  type="text"
                  name="q"
                  defaultValue={trimmedQ}
                  placeholder="Search tasks or areas (Lekki, Generator)..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-24 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 min-h-11"
                />
                <button
                  type="submit"
                  aria-label="Search posted tasks"
                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg bg-slate-900 px-3.5 text-xs font-bold text-white transition hover:bg-[#087F5B] dark:bg-[#087F5B] dark:hover:bg-[#066347] cursor-pointer min-h-9 flex items-center justify-center"
                >
                  Search
                </button>
              </form>

              {/* Active Search Meta */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {myTasks.length}
                  </span>{" "}
                  task{myTasks.length === 1 ? "" : "s"} shown
                  {trimmedQ ? ` for “${trimmedQ}”` : ""}
                </p>
                {trimmedQ && (
                  <Link
                    href={clearSearchHref}
                    aria-label={`Clear search filter ${trimmedQ}`}
                    className="group inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <span className="max-w-40 truncate">Clear: {trimmedQ}</span>
                    <X
                      className="h-3.5 w-3.5 text-slate-400 group-hover:text-red-500"
                      aria-hidden="true"
                    />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Feed Container */}
          {myTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900 sm:px-6 sm:py-14">
              <div className="mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <Briefcase
                  className="h-6 w-6 sm:h-7 sm:w-7"
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-3.5 text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {trimmedQ
                  ? "No matching tasks found"
                  : "No tasks in this view yet"}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Post an electrical, plumbing, or cleaning job in minutes. Payment
                stays protected in escrow.
              </p>
              <div className="mx-auto mt-5 flex max-w-xs flex-col sm:flex-row sm:justify-center">
                <Link
                  href="/tasks/create"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Post a Task Now</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {myTasks.map((t) => {
                const quotesCount = quotesCountMap.get(t.id) || 0;
                const hasAssignedTasker = Boolean(
                  t.assignedToId && t.taskerName,
                );
                const hasOffers = quotesCount > 0 && !hasAssignedTasker;

                const isEscrowFunded = [
                  "in_progress",
                  "submitted_for_completion",
                  "completed",
                ].includes(t.status);

                let config = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                if (hasOffers) {
                  config = STATUS_CONFIG.reviewing_applications;
                }

                const targetClientHref =
                  hasOffers || t.status === "reviewing_applications"
                    ? `/my-tasks/${t.id}/applicants`
                    : t.status === "draft"
                      ? `/my-tasks/${t.id}/edit`
                      : `/my-tasks/${t.id}`;

                const budgetText = formatClientBudget(
                  t.budgetMin,
                  t.budgetMax,
                  "NGN",
                );
                const postedDate = safeFormatDate(t.createdAt);

                const locationLabel =
                  t.locationType === "remote"
                    ? "Remote"
                    : t.city || t.state || "Lagos";

                const categoryBadgeClass = getCategoryColor(t.categoryName);

                return (
                  <article
                    key={t.id}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute bottom-0 left-0 top-0 w-1 ${config.accent}`}
                    />

                    <div className="p-3.5 pl-4 sm:p-5 sm:pl-6 space-y-3">
                      <div className="flex flex-col gap-2.5 md:flex-row md:items-start md:justify-between">
                        {/* Scope & Metadata */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            {hasOffers ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200 animate-pulse">
                                <Sparkles
                                  className="h-3.5 w-3.5 text-[#087F5B]"
                                  aria-hidden="true"
                                />
                                <span>
                                  {quotesCount}{" "}
                                  {quotesCount === 1 ? "Offer" : "Offers"}
                                </span>
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.badge}`}
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${config.dot}`}
                                  aria-hidden="true"
                                />
                                <span>{config.label}</span>
                              </span>
                            )}

                            {t.categoryName && (
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${categoryBadgeClass}`}
                              >
                                {t.categoryName}
                              </span>
                            )}

                            <span
                              className="text-slate-300 dark:text-slate-700"
                              aria-hidden="true"
                            >
                              •
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                              <Calendar
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{postedDate}</span>
                            </span>
                          </div>

                          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                            <Link
                              href={targetClientHref}
                              className="transition-colors group-hover:text-[#087F5B] dark:group-hover:text-emerald-400"
                            >
                              {t.title}
                            </Link>
                          </h2>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-0.5">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                              <span className="truncate max-w-36 sm:max-w-none">
                                {locationLabel}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                              <Wallet
                                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                              <span className="font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                {budgetText}
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0">
                          {config.canEdit && !hasAssignedTasker && (
                            <Link
                              href={`/my-tasks/${t.id}/edit`}
                              title="Edit task details"
                              aria-label={`Edit ${t.title}`}
                              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200 active:scale-[0.98] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Pencil
                                className="h-3.5 w-3.5 text-slate-500"
                                aria-hidden="true"
                              />
                              <span className="hidden sm:inline">Edit</span>
                            </Link>
                          )}
                          <Link
                            href={targetClientHref}
                            aria-label={`${
                              hasOffers
                                ? `Review ${quotesCount} offers`
                                : config.actionLabel
                            } for ${t.title}`}
                            className={`inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition active:scale-[0.98] ${
                              hasOffers
                                ? "bg-[#087F5B] hover:bg-[#066347] text-white shadow-xs"
                                : config.actionClass
                            }`}
                          >
                            <span>
                              {hasOffers
                                ? `Review Offers (${quotesCount})`
                                : config.actionLabel}
                            </span>
                            <ChevronRight
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>

                      {/* ── ASSIGNED TASKER VISIBILITY (ESCROW GATED) ── */}
                      {hasAssignedTasker ? (
                        <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-50/50 p-3 dark:border-emerald-800/40 dark:bg-emerald-950/30">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {t.taskerImage ? (
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-emerald-500/30 shadow-xs">
                                <Image
                                  src={t.taskerImage}
                                  alt={t.taskerName ?? "Tasker profile photo"}
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div
                                aria-hidden="true"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-xs font-bold text-white shadow-xs"
                              >
                                {t.taskerName?.charAt(0).toUpperCase()}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                  {t.taskerName}
                                </span>
                                {t.taskerVerified && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                                    <BadgeCheck
                                      className="h-3.5 w-3.5 text-[#087F5B]"
                                      aria-hidden="true"
                                    />
                                    <span>Verified</span>
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {t.taskerHeadline || "Hired Tasker"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isEscrowFunded && t.taskerPhone ? (
                              <a
                                href={`tel:${t.taskerPhone}`}
                                aria-label={`Call ${t.taskerName}`}
                                className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <Phone
                                  className="h-3.5 w-3.5 text-[#087F5B]"
                                  aria-hidden="true"
                                />
                                <span>Call</span>
                              </a>
                            ) : (
                              <div
                                role="note"
                                aria-label="Direct phone contact is locked until escrow payment is funded"
                                title="Fund escrow to unlock direct phone calls & off-app contact"
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300"
                              >
                                <Lock
                                  className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                                  aria-hidden="true"
                                />
                                <span>Phone locked until funded</span>
                              </div>
                            )}

                            <Link
                              href={`/my-tasks/${t.id}`}
                              aria-label={`Open workspace for ${t.title}`}
                              className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 text-xs font-bold text-white hover:bg-[#066347] shadow-xs"
                            >
                              <MessagesSquare
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Workspace</span>
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-0.5">
                          {hasOffers
                            ? "Taskers have placed competitive quotes. Tap 'Review Offers' to compare."
                            : config.guidance}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ── RIGHT COLUMN: Trust Hub, Templates & Escrow ── */}
        <aside
          aria-label="Account safety, templates, and escrow protection"
          className="space-y-4 lg:sticky lg:top-20 lg:col-span-4 min-w-0"
        >
          {/* 1. PROGRESSIVE CLIENT VERIFICATION HUB */}
          {clientTrust && <ClientVerificationCard profile={clientTrust} />}

          {/* 2. INSTANT TASK TEMPLATES */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-linear-to-br from-slate-900 via-slate-900 to-indigo-950 p-4 sm:p-6 text-white shadow-xl">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Instant Task Templates</span>
            </div>
            <h2 className="mt-1 text-sm sm:text-base font-black leading-snug text-white">
              Need another tasker in Lagos?
            </h2>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Pre-filled scopes with standard Lekki, Ikeja & Yaba rates.
            </p>

            <div className="mt-4 space-y-2">
              {POPULAR_LAGOS_TEMPLATES.map((tmpl) => {
                const Icon = tmpl.icon;
                return (
                  <Link
                    key={tmpl.title}
                    href={`/tasks/create?template=${encodeURIComponent(tmpl.title)}`}
                    className="group flex min-h-11 items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-emerald-500/40 hover:bg-white/10"
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300 transition group-hover:scale-105 group-hover:text-emerald-300"
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-white group-hover:text-emerald-300">
                        {tmpl.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs font-medium text-slate-400">
                        {tmpl.area} • {tmpl.price}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-emerald-300"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>

            <Link
              href="/tasks/create"
              className="mt-3.5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              <span>Post Custom Task</span>
            </Link>
          </div>

          {/* 3. ESCROW EXPLAINER */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-[#087F5B]"
                aria-hidden="true"
              >
                <Lock className="h-4 w-4" />
              </span>
              <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                How escrow protects you
              </h2>
            </div>
            <ol className="mt-3.5 space-y-3 list-none">
              {[
                {
                  icon: Wallet,
                  title: "You fund escrow",
                  desc: "Money is locked safely, not sent upfront.",
                },
                {
                  icon: MessagesSquare,
                  title: "Tasker works",
                  desc: "Track progress live in your workspace.",
                },
                {
                  icon: BadgeCheck,
                  title: "Approve & release",
                  desc: "Pay only when you are satisfied.",
                },
              ].map((s, i) => (
                <li key={s.title} className="flex items-start gap-2.5">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-black text-slate-700 dark:bg-slate-800 dark:text-slate-300 mt-0.5"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-relaxed">
                      {s.desc}
                    </span>
                  </div>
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
    <div
      aria-busy="true"
      aria-label="Loading client dashboard"
      className="mx-auto max-w-7xl w-full animate-pulse space-y-4 sm:space-y-6 lg:space-y-8 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-2">
            <div className="h-4 w-36 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-48 sm:w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-72 rounded-md bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-11 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2.5"
          >
            <div className="flex justify-between items-center">
              <div className="h-3.5 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-7 w-7 rounded-lg bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-7 w-16 rounded-md bg-slate-200 dark:bg-slate-800" />
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </div>

      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="h-28 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-slate-800"
                />
              ))}
            </div>
            <div className="h-11 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>

          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <div className="flex justify-between">
                <div className="h-4 w-32 rounded-md bg-slate-200 dark:bg-slate-800" />
                <div className="h-9 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-5 w-3/4 rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-48 rounded-md bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="h-48 rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900" />
          <div className="h-64 rounded-2xl bg-slate-900 p-6" />
        </div>
      </div>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const user = await getCurrentUser();
  const resolvedParams = await searchParams;

  if (!user) {
    const qs = new URLSearchParams();
    if (resolvedParams.tab) qs.set("tab", resolvedParams.tab);
    if (resolvedParams.q) qs.set("q", resolvedParams.q);
    const searchStr = qs.toString();
    const callbackUrl = `/dashboard${searchStr ? `?${searchStr}` : ""}`;
    redirect(
      `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`,
      RedirectType.replace,
    );
  }

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent user={user} searchParams={resolvedParams} />
    </Suspense>
  );
}