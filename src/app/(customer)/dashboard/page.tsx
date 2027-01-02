import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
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
import { DeleteTaskButton } from "@/components/tasks/delete-task-button";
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
  Receipt,
  RotateCcw,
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
  hoverClass: string;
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
    hoverClass: "group-hover:text-slate-900 dark:group-hover:text-white",
  },
  open: {
    label: "Accepting Quotes",
    badge:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    dot: "bg-emerald-500 animate-pulse",
    actionLabel: "View Task",
    canEdit: true,
    accent: "bg-[#087F5B]",
    actionClass: "bg-[#087F5B] hover:bg-[#066347] text-white shadow-xs",
    guidance: "Verified Lagos Taskers can submit quotes for your review.",
    hoverClass: "group-hover:text-[#087F5B] dark:group-hover:text-emerald-400",
  },
  reviewing_applications: {
    label: "Offers Received",
    badge:
      "bg-amber-50 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border-amber-300 dark:border-amber-700",
    dot: "bg-amber-500 animate-pulse",
    actionLabel: "Review Offers & Hire",
    canEdit: true,
    accent: "bg-amber-500",
    actionClass: "bg-amber-600 hover:bg-amber-500 text-white shadow-xs",
    guidance: "Quotes submitted. Compare Tasker profiles, ratings, and hire.",
    hoverClass: "group-hover:text-amber-700 dark:group-hover:text-amber-300",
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
    hoverClass: "group-hover:text-blue-600 dark:group-hover:text-blue-400",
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
    hoverClass: "group-hover:text-indigo-600 dark:group-hover:text-indigo-400",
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
    hoverClass: "group-hover:text-purple-600 dark:group-hover:text-purple-400",
  },
  completed: {
    label: "Completed & Paid",
    badge:
      "bg-teal-50 text-teal-800 dark:bg-teal-950/80 dark:text-teal-200 border-teal-200 dark:border-teal-800",
    dot: "bg-teal-600",
    actionLabel: "View Receipt",
    canEdit: false,
    accent: "bg-teal-600",
    actionClass:
      "bg-teal-600 hover:bg-teal-500 text-white shadow-xs shadow-teal-950/20",
    guidance: "Escrow payment released. Job closed successfully.",
    hoverClass: "group-hover:text-teal-700 dark:group-hover:text-teal-300",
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
    hoverClass: "group-hover:text-rose-600 dark:group-hover:text-rose-400",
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
  currency = "NGN"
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

function timeAgo(date: Date | string | null): string {
  if (!date) return "Recently";
  const d = new Date(date);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function getCategoryColor(name?: string | null): string {
  if (!name)
    return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  const n = name.toLowerCase();
  if (n.includes("clean") || n.includes("janitor")) {
    return "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800";
  }
  if (n.includes("electric") || n.includes("generator") || n.includes("power")) {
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

interface DashboardPageProps {
  searchParams: Promise<{
    tab?: string;
    q?: string;
  }>;
}

async function DashboardContent({ searchParams }: DashboardPageProps) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { tab = "all", q = "" } = await searchParams;

  // Base Condition: Only tasks belonging to the current client
  const conditions = [eq(tasks.customerId, user.id)];

  if (tab === "offers") {
    conditions.push(
      and(
        inArray(tasks.status, ["open", "reviewing_applications"]),
        sql`EXISTS (
          SELECT 1 FROM ${applications}
          WHERE ${applications.taskId} = ${tasks.id}
            AND ${applications.status} = 'pending'
        )`
      )!
    );
  } else if (tab === "open") {
    conditions.push(
      or(eq(tasks.status, "open"), eq(tasks.status, "reviewing_applications"))!
    );
  } else if (tab === "in_progress") {
    conditions.push(
      or(eq(tasks.status, "assigned"), eq(tasks.status, "in_progress"))!
    );
  } else if (tab === "approval") {
    conditions.push(eq(tasks.status, "submitted_for_completion"));
  } else if (tab === "completed") {
    conditions.push(eq(tasks.status, "completed"));
  }

  if (q.trim()) {
    conditions.push(
      or(
        ilike(tasks.title, `%${q.trim()}%`),
        ilike(tasks.city, `%${q.trim()}%`)
      )!
    );
  }

  // 1. Dual role verification & Client Trust Profile Fetch
  const [existingTaskerProfile, clientTrust] = await Promise.all([
    db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1)
      .then((rows) => rows[0]),
    getClientTrustProfile(user.id),
  ]);

  const isDualRoleUser =
    Boolean(existingTaskerProfile) || user.role === "tasker";

  // 2. Fetch truly ACTIONABLE received offers for open/reviewing tasks
  const allReceivedOffers = await db
    .select({
      id: applications.id,
      taskId: applications.taskId,
      taskTitle: tasks.title,
      taskStatus: tasks.status,
      proposedPrice: applications.proposedPrice,
      currency: applications.currency,
      proposal: applications.proposal,
      estimatedDuration: applications.estimatedDuration,
      status: applications.status,
      createdAt: applications.createdAt,
      taskerId: applications.taskerId,
      taskerName: users.name,
      taskerImage: users.image,
      taskerHeadline: taskerProfiles.headline,
      taskerVerified: taskerProfiles.isVerified,
    })
    .from(applications)
    .innerJoin(tasks, eq(applications.taskId, tasks.id))
    .leftJoin(users, eq(applications.taskerId, users.id))
    .leftJoin(taskerProfiles, eq(applications.taskerId, taskerProfiles.userId))
    .where(
      and(
        eq(tasks.customerId, user.id),
        inArray(tasks.status, ["open", "reviewing_applications"]),
        eq(applications.status, "pending")
      )
    )
    .orderBy(desc(applications.createdAt));

  // Group all offers by their task ID
  const offersByTaskId = new Map<string, typeof allReceivedOffers>();
  for (const offer of allReceivedOffers) {
    const existing = offersByTaskId.get(offer.taskId);
    if (existing) {
      existing.push(offer);
    } else {
      offersByTaskId.set(offer.taskId, [offer]);
    }
  }

  const totalOffersCount = allReceivedOffers.length;
  const tasksWithOffersCount = offersByTaskId.size;
  const offerGroups = Array.from(offersByTaskId.entries());

  // 3. Fetch Client Tasks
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
    .limit(50);

  // Status counts aggregation
  const statusCounts = await db
    .select({ status: tasks.status, count: sql<number>`count(*)::int` })
    .from(tasks)
    .where(eq(tasks.customerId, user.id))
    .groupBy(tasks.status);

  const countMap: Record<string, number> = {};
  statusCounts.forEach((c) => {
    countMap[c.status] = c.count;
  });

  const totalTasks = Object.values(countMap).reduce((a, b) => a + b, 0);
  const openCount =
    (countMap["open"] ?? 0) + (countMap["reviewing_applications"] ?? 0);
  const inProgressCount =
    (countMap["assigned"] ?? 0) + (countMap["in_progress"] ?? 0);
  const approvalCount = countMap["submitted_for_completion"] ?? 0;
  const completedCount = countMap["completed"] ?? 0;

  const firstName = user.name ? user.name.split(" ")[0] : "Client";
  const greeting = getLagosGreeting();
  const todayLabel = getTodayLabel();
  const initial = (firstName.charAt(0) || "C").toUpperCase();

  const tabHref = (id: string) => {
    const base = id === "all" ? "/dashboard" : `/dashboard?tab=${id}`;
    if (!q.trim()) return base;
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}q=${encodeURIComponent(q.trim())}`;
  };

  const clearSearchHref = tab === "all" ? "/dashboard" : `/dashboard?tab=${tab}`;

  const TABS = [
    { id: "all", label: "All Tasks", count: totalTasks },
    {
      id: "offers",
      label: "Offers Received",
      count: totalOffersCount,
      badgeColor:
        totalOffersCount > 0
          ? "bg-amber-500 text-white dark:bg-amber-500 dark:text-slate-950 font-black animate-pulse"
          : undefined,
    },
    { id: "open", label: "Accepting Quotes", count: openCount },
    { id: "in_progress", label: "Active Taskers", count: inProgressCount },
    { id: "approval", label: "Approval Needed", count: approvalCount },
    { id: "completed", label: "Completed & Paid", count: completedCount },
  ];

  const KPIS = [
    {
      id: "offers",
      label: "Offers Received",
      value: totalOffersCount,
      sub: `${tasksWithOffersCount} task${tasksWithOffersCount === 1 ? "" : "s"} awaiting hire`,
      icon: Users,
      iconCls: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
      valueCls: "text-amber-600 dark:text-amber-400",
      barCls: "bg-amber-500",
      href: "/dashboard?tab=offers",
      active: tab === "offers",
      ring: "border-amber-500 ring-2 ring-amber-500/20",
    },
    {
      id: "open",
      label: "Accepting Quotes",
      value: openCount,
      sub: "Awaiting tasker bids",
      icon: Clock,
      iconCls:
        "bg-emerald-50 dark:bg-emerald-950/60 text-[#087F5B] dark:text-emerald-400",
      valueCls: "text-[#087F5B] dark:text-emerald-400",
      barCls: "bg-[#087F5B]",
      href: "/dashboard?tab=open",
      active: tab === "open",
      ring: "border-emerald-500 ring-2 ring-emerald-500/20",
    },
    {
      id: "in_progress",
      label: "Active Taskers",
      value: inProgressCount,
      sub: "Working in escrow",
      icon: Lock,
      iconCls:
        "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
      valueCls: "text-indigo-600 dark:text-indigo-400",
      barCls: "bg-indigo-500",
      href: "/dashboard?tab=in_progress",
      active: tab === "in_progress",
      ring: "border-indigo-500 ring-2 ring-indigo-500/20",
    },
    {
      id: "completed",
      label: "Completed & Paid",
      value: completedCount,
      sub: "Closed & funds released",
      icon: CheckCircle2,
      iconCls:
        "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300",
      valueCls: "text-teal-700 dark:text-teal-300",
      barCls: "bg-teal-600",
      href: "/dashboard?tab=completed",
      active: tab === "completed",
      ring: "border-teal-600 ring-2 ring-teal-600/20",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl w-full space-y-4 sm:space-y-6 lg:space-y-8 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
      {/* ── 0. DUAL-ROLE BANNER ── */}
      {isDualRoleUser && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800/80 bg-linear-to-r from-amber-500/10 via-amber-500/5 to-transparent p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
                <HardHat className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    You are in Client View
                  </h3>
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                    Tasker Account
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                  Looking to review bids you submitted or find new jobs in Lagos?
                </p>
              </div>
            </div>
            <Link
              href="/tasker/dashboard"
              prefetch={false}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500 dark:text-slate-950 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#087F5B] dark:hover:bg-amber-400 transition-colors shrink-0 min-h-11"
            >
              <span>Go to Tasker Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* ── 1. COMMAND HEADER WITH PRIMARY ACTIONS ── */}
      <header className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between bg-white dark:bg-slate-900 p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0">
          {user.image ? (
            <div className="relative h-11 w-11 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-xs dark:border-slate-800">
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
              className="flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm sm:text-xl font-black text-white shadow-xs dark:bg-[#087F5B]"
            >
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-[#087F5B] dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span>100% Escrow Protected</span>
              </span>
              {clientTrust && (
                <ClientTrustBadge
                  trustTier={
                    clientTrust.trustTier === "fully_verified"
                      ? "id_verified"
                      : clientTrust.trustTier
                  }
                  size="sm"
                />
              )}
              <span className="text-xs font-medium text-slate-400 truncate">
                {todayLabel}
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 dark:text-white truncate">
              {greeting}, {firstName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 sm:line-clamp-none max-w-2xl leading-relaxed">
              Review quotes, track active Taskers, and release escrow payments
              only when you inspect and approve the delivered work.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 shrink-0 w-full lg:w-auto">
          <Link
            href="/tasks"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span>Marketplace</span>
          </Link>
          <Link
            href="/tasks/create"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-[#087F5B] px-3 sm:px-4 text-xs font-bold text-white shadow-xs shadow-emerald-950/20 transition hover:bg-[#066347] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Post a Task</span>
          </Link>
        </div>
      </header>

      {/* ── 2. DISTINCT AMBER/GOLD OFFERS ALERT BANNER ── */}
      {totalOffersCount > 0 && (
        <div className="rounded-2xl sm:rounded-3xl border border-amber-300 dark:border-amber-700 bg-linear-to-r from-amber-50 via-white to-amber-50/70 dark:from-amber-950/40 dark:via-slate-900 dark:to-amber-950/20 p-4 sm:p-5 shadow-xs ring-1 ring-amber-500/20">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-700">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Offers Awaiting Action
              </span>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                {totalOffersCount} {totalOffersCount === 1 ? "Offer" : "Offers"} Received Across {tasksWithOffersCount} {tasksWithOffersCount === 1 ? "Task" : "Tasks"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Verified Lagos Taskers have placed competitive bids on your active tasks. Click a task below to compare proposals and hire:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {offerGroups.map(([taskId, taskOffers]) => (
                  <Link
                    key={taskId}
                    href={`/my-tasks/${taskId}/applicants`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-amber-500 hover:bg-amber-50/80 dark:hover:bg-amber-950/50 hover:text-amber-900 dark:hover:text-amber-200 transition-all shadow-xs active:scale-95"
                  >
                    <span className="truncate max-w-56 sm:max-w-xs">
                      {taskOffers[0]?.taskTitle ?? "Task"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-black text-xs">
                      {taskOffers.length}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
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
          <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="shrink-0 rounded-xl border border-white/10 bg-white/10 p-2">
                <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-200">
                  <span>Action required</span>
                  <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                </p>
                <p className="mt-0.5 text-xs sm:text-base font-bold">
                  {approvalCount} task{approvalCount > 1 ? "s" : ""} submitted
                  for completion
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-purple-200/80">
                  Inspect the delivered work and release escrow safely to your Tasker.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard?tab=approval"
              className="inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-purple-950 shadow-xs transition hover:bg-purple-50 shrink-0"
            >
              <span>Review Deliverables</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* ── 4. EXECUTIVE KPI GRID ── */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {KPIS.map((kpi) => {
          const pct =
            totalTasks > 0
              ? Math.min(100, Math.max(6, Math.round((kpi.value / totalTasks) * 100)))
              : 0;
          return (
            <Link
              key={kpi.id}
              href={kpi.href}
              aria-current={kpi.active ? "page" : undefined}
              className={`group min-w-0 rounded-2xl border bg-white p-3 sm:p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 ${
                kpi.active
                  ? kpi.ring
                  : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-6 w-6 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl ${kpi.iconCls}`}
                >
                  <kpi.icon className="h-3 w-3 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p
                className={`mt-1.5 sm:mt-2 text-lg sm:text-2xl lg:text-3xl font-black tabular-nums tracking-tight ${kpi.valueCls}`}
              >
                {kpi.value}
              </p>
              <p className="truncate text-xs font-medium text-slate-400">
                {kpi.sub}
              </p>
              <div className="mt-2 sm:mt-3 h-1 sm:h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${kpi.barCls}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>

      {/* ── 5. MAIN FEED + SIDEBAR ── */}
      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="space-y-3.5 sm:space-y-4 lg:col-span-8 min-w-0">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex flex-col gap-3">
              <div
                role="tablist"
                aria-label="Filter tasks by status"
                className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 pt-0.5 scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-1 sm:pb-0 sm:pt-0 sm:rounded-xl sm:border sm:border-slate-200/80 sm:bg-slate-50 sm:p-1 sm:dark:border-slate-800 sm:dark:bg-slate-950/60"
              >
                {TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <Link
                      key={t.id}
                      role="tab"
                      aria-selected={active}
                      href={tabHref(t.id)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold whitespace-nowrap transition-all min-h-9 ${
                        active
                          ? "bg-slate-900 text-white shadow-xs dark:bg-slate-800 dark:text-white"
                          : "bg-slate-100/70 text-slate-600 hover:text-slate-900 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:text-white sm:bg-transparent"
                      }`}
                    >
                      <span>{t.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-xs font-black tabular-nums ${
                          t.badgeColor && !active
                            ? t.badgeColor
                            : active
                            ? "bg-white/20 text-white dark:bg-[#087F5B]"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {t.count}
                      </span>
                    </Link>
                  );
                })}
              </div>

              <form
                method="GET"
                action="/dashboard"
                role="search"
                className="relative w-full"
              >
                {tab !== "all" && (
                  <input type="hidden" name="tab" value={tab} />
                )}
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <label htmlFor="dashboard-q" className="sr-only">
                  Search your tasks
                </label>
                <input
                  id="dashboard-q"
                  type="text"
                  name="q"
                  defaultValue={q}
                  placeholder="Search tasks or areas (Lekki, Generator)..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-20 text-base sm:text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 min-h-11"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-[#087F5B] dark:bg-[#087F5B] dark:hover:bg-[#066347] cursor-pointer min-h-9"
                >
                  Search
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {myTasks.length}
                  </span>{" "}
                  task{myTasks.length === 1 ? "" : "s"} shown
                  {q.trim() ? ` for “${q.trim()}”` : ""}
                </p>
                {q.trim() && (
                  <Link
                    href={clearSearchHref}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-2 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <span className="max-w-36 truncate">Clear: {q.trim()}</span>
                    <X className="h-3 w-3 text-slate-400 group-hover:text-red-500" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {myTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900 sm:px-6 sm:py-14">
              <div className="mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <Briefcase className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <h3 className="mt-3.5 text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {tab === "offers"
                  ? "No active offers awaiting review"
                  : q
                  ? "No matching tasks found"
                  : "No tasks in this view yet"}
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {tab === "offers"
                  ? "When Taskers place bids on your tasks, they will appear here in Amber alert status for your review."
                  : "Post an electrical, plumbing, or cleaning job in minutes. Payment stays protected in escrow."}
              </p>
              <div className="mx-auto mt-5 flex max-w-xs flex-col sm:flex-row sm:justify-center gap-2">
                {tab === "offers" ? (
                  <Link
                    href="/dashboard?tab=open"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
                  >
                    <span>View Open Tasks</span>
                  </Link>
                ) : (
                  <Link
                    href="/tasks/create"
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347]"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>Post a Task Now</span>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {myTasks.map((t) => {
                const taskOffers = offersByTaskId.get(t.id) ?? [];
                const quotesCount = taskOffers.length;
                const hasAssignedTasker = Boolean(
                  t.assignedToId && t.taskerName
                );
                const hasOffers = quotesCount > 0 && !hasAssignedTasker;
                const isCompleted = t.status === "completed";
                const isEscrowFunded = [
                  "in_progress",
                  "submitted_for_completion",
                ].includes(t.status);

                let config = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                if (hasOffers) {
                  config = STATUS_CONFIG.reviewing_applications;
                }

                const canDeleteTask =
                  !hasAssignedTasker &&
                  ["draft", "open", "reviewing_applications"].includes(t.status);

                const targetClientHref =
                  hasOffers || t.status === "reviewing_applications"
                    ? `/my-tasks/${t.id}/applicants`
                    : t.status === "draft"
                    ? `/my-tasks/${t.id}/edit`
                    : `/my-tasks/${t.id}`;

                const budgetText = formatClientBudget(
                  t.budgetMin,
                  t.budgetMax,
                  "NGN"
                );

                const postedDate = t.createdAt
                  ? new Date(t.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    })
                  : "Recent";

                const locationLabel =
                  t.locationType === "remote"
                    ? "Remote"
                    : t.city || t.state || "Lagos";

                const categoryBadgeClass = getCategoryColor(t.categoryName);

                const assignedPanelTheme = isCompleted
                  ? "border-teal-500/30 bg-teal-50/60 dark:border-teal-800/50 dark:bg-teal-950/25"
                  : t.status === "submitted_for_completion"
                  ? "border-purple-500/25 bg-purple-50/50 dark:border-purple-800/40 dark:bg-purple-950/25"
                  : t.status === "in_progress"
                  ? "border-indigo-500/25 bg-indigo-50/50 dark:border-indigo-800/40 dark:bg-indigo-950/25"
                  : t.status === "assigned"
                  ? "border-blue-500/25 bg-blue-50/50 dark:border-blue-800/40 dark:bg-blue-950/25"
                  : "border-emerald-500/20 bg-emerald-50/50 dark:border-emerald-800/40 dark:bg-emerald-950/30";

                const workspaceBtnClass = isCompleted
                  ? "bg-teal-600 hover:bg-teal-500 text-white"
                  : "bg-[#087F5B] hover:bg-[#066347] text-white";

                return (
                  <article
                    key={t.id}
                    className={`group relative overflow-hidden rounded-2xl shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      hasOffers
                        ? "border-2 border-amber-400 dark:border-amber-500/80 bg-linear-to-br from-amber-50/40 via-white to-amber-50/15 dark:from-amber-950/25 dark:via-slate-900 dark:to-slate-900 ring-2 ring-amber-500/20"
                        : isCompleted
                        ? "border border-teal-300/80 dark:border-teal-800/70 bg-linear-to-br from-teal-50/40 via-white to-teal-50/10 dark:from-teal-950/20 dark:via-slate-900 dark:to-slate-900 ring-1 ring-teal-500/15"
                        : "border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute bottom-0 left-0 top-0 w-1.5 ${
                        hasOffers ? "bg-amber-500" : config.accent
                      }`}
                    />
                    <div className="p-3.5 pl-4 sm:p-5 sm:pl-6 space-y-2.5">
                      <div className="flex flex-col gap-2.5 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            {hasOffers ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/80 dark:text-amber-200 shadow-xs">
                                <span className="relative flex h-2 w-2">
                                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400" />
                                </span>
                                <span>
                                  ✦ {quotesCount}{" "}
                                  {quotesCount === 1 ? "Offer" : "Offers"} Received
                                </span>
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold ${config.badge}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
                                />
                                <span>{config.label}</span>
                              </span>
                            )}

                            {isCompleted && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-800 dark:border-teal-700 dark:bg-teal-950/80 dark:text-teal-200 shadow-xs">
                                <Receipt className="h-3 w-3" />
                                <span>Paid in Full</span>
                              </span>
                            )}

                            {t.categoryName && (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-bold ${categoryBadgeClass}`}
                              >
                                {t.categoryName}
                              </span>
                            )}

                            <span className="text-slate-300 dark:text-slate-700">
                              •
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                              <Calendar className="h-3 w-3 shrink-0" />
                              <span>{postedDate}</span>
                            </span>
                          </div>

                          <Link
                            href={targetClientHref}
                            className={`block text-sm sm:text-base font-bold text-slate-900 transition-colors dark:text-white line-clamp-2 leading-snug ${config.hoverClass}`}
                          >
                            {t.title}
                          </Link>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate max-w-32 sm:max-w-none">
                                {locationLabel}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                              <Wallet className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                                {budgetText}
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0">
                          {config.canEdit && !hasAssignedTasker && (
                            <Link
                              href={`/my-tasks/${t.id}/edit`}
                              title="Edit task details"
                              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200 active:scale-[0.98] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Pencil className="h-3.5 w-3.5 text-slate-500" />
                              <span className="hidden sm:inline">Edit</span>
                            </Link>
                          )}
                          {canDeleteTask && (
                            <DeleteTaskButton
                              taskId={t.id}
                              taskTitle={t.title}
                            />
                          )}
                          <Link
                            href={targetClientHref}
                            className={`inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold transition active:scale-[0.98] ${
                              hasOffers
                                ? "bg-amber-600 hover:bg-amber-500 text-white shadow-xs shadow-amber-950/20"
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

                      {/* ── ALL RECEIVED OFFERS LIST FOR THIS TASK ── */}
                      {hasOffers && (
                        <div className="overflow-hidden rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25">
                          <div className="divide-y divide-amber-200/70 dark:divide-amber-800/40">
                            {taskOffers.map((o) => (
                              <Link
                                key={o.id}
                                href={`/my-tasks/${t.id}/applicants`}
                                className="flex items-center gap-3 p-2.5 sm:p-3 transition hover:bg-amber-100/70 dark:hover:bg-amber-900/40 min-h-11"
                              >
                                {o.taskerImage ? (
                                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-amber-500/30 shadow-xs">
                                    <Image
                                      src={o.taskerImage}
                                      alt={o.taskerName ?? "Tasker"}
                                      width={36}
                                      height={36}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                ) : (
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-xs font-bold text-white shadow-xs">
                                    {(o.taskerName ?? "T").charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                      {o.taskerName ?? "Lagos Tasker"}
                                    </span>
                                    {o.taskerVerified && (
                                      <BadgeCheck className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
                                    )}
                                    <span className="text-slate-300 dark:text-slate-700">•</span>
                                    <span className="text-xs text-slate-400 dark:text-slate-500">
                                      {timeAgo(o.createdAt)}
                                    </span>
                                  </div>
                                  <p className="truncate text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                                    {o.proposal || o.taskerHeadline || "Ready to execute this task"}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <span className="block text-xs sm:text-sm font-black tabular-nums text-amber-900 dark:text-amber-300">
                                    {formatMoney(o.proposedPrice, o.currency)}
                                  </span>
                                  {o.estimatedDuration && (
                                    <span className="text-xs text-slate-400 dark:text-slate-500 block">
                                      {o.estimatedDuration}
                                    </span>
                                  )}
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── ASSIGNED TASKER PANEL (WITH ANTI-DISINTERMEDIATION RE-HIRE PATTERN) ── */}
                      {hasAssignedTasker ? (
                        <div
                          className={`mt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border p-2.5 sm:p-3 ${assignedPanelTheme}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {t.taskerImage ? (
                              <div
                                className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border shadow-xs ${
                                  isCompleted
                                    ? "border-teal-500/40"
                                    : "border-emerald-500/30"
                                }`}
                              >
                                <Image
                                  src={t.taskerImage}
                                  alt={t.taskerName ?? "Tasker"}
                                  width={36}
                                  height={36}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-xs ${
                                  isCompleted ? "bg-teal-600" : "bg-[#087F5B]"
                                }`}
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
                                  <span
                                    className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-bold ${
                                      isCompleted
                                        ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300"
                                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                                    }`}
                                  >
                                    <BadgeCheck
                                      className={`h-3 w-3 ${
                                        isCompleted
                                          ? "text-teal-600"
                                          : "text-[#087F5B]"
                                      }`}
                                    />
                                    <span>Verified</span>
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {isCompleted
                                  ? t.taskerHeadline || "Job completed & funds released"
                                  : t.taskerHeadline || "Hired Tasker"}
                              </p>
                            </div>
                          </div>

                          {/* Action Bar: Re-Hire vs In-Progress Contact */}
                          {isCompleted ? (
                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                              <Link
                                href={`/my-tasks/${t.id}`}
                                className="inline-flex flex-1 sm:flex-initial min-h-11 items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-white dark:border-teal-800 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-200 shadow-xs hover:bg-teal-50 dark:hover:bg-teal-950/40 active:scale-[0.98] transition"
                              >
                                <Receipt className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                                <span>Receipt</span>
                              </Link>
                              <Link
                                href={`/tasks/create?directTaskerId=${t.assignedToId}&category=${encodeURIComponent(t.categoryName || "")}`}
                                className="inline-flex flex-1 sm:flex-initial min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#066347] active:scale-[0.98] transition"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Book {t.taskerName?.split(" ")[0] ?? "Tasker"} Again</span>
                              </Link>
                            </div>
                          ) : (
                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                              {isEscrowFunded && t.taskerPhone ? (
                                <a
                                  href={`tel:${t.taskerPhone}`}
                                  className="inline-flex flex-1 sm:flex-initial min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40 shadow-xs transition active:scale-[0.98]"
                                >
                                  <Phone className="h-3.5 w-3.5 text-[#087F5B]" />
                                  <span>Call Tasker</span>
                                </a>
                              ) : (
                                <div
                                  title="Fund escrow to unlock direct phone calls & off-app contact"
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-2.5 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300"
                                >
                                  <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                  <span>Phone locked until funded</span>
                                </div>
                              )}
                              <Link
                                href={`/my-tasks/${t.id}`}
                                className={`inline-flex flex-1 sm:flex-initial min-h-11 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-xs active:scale-[0.98] transition ${workspaceBtnClass}`}
                              >
                                <MessagesSquare className="h-3.5 w-3.5" />
                                <span>Workspace</span>
                              </Link>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-slate-400 dark:text-slate-500 pt-0.5">
                          {hasOffers
                            ? "⭐ Review the submitted proposals above to select and hire your Tasker."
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

        {/* ── SIDEBAR: TRUST & TEMPLATES ── */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4 min-w-0">
          {clientTrust && <ClientVerificationCard profile={clientTrust} />}

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-linear-to-br from-slate-900 via-slate-900 to-indigo-950 p-4 sm:p-6 text-white shadow-xl">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Instant Task Templates</span>
            </div>
            <h3 className="mt-1 text-sm sm:text-base font-black leading-snug">
              Need another tasker in Lagos?
            </h3>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Pre-filled scopes with standard Lekki, Ikeja & Yaba market rates.
            </p>
            <div className="mt-3.5 space-y-2">
              {POPULAR_LAGOS_TEMPLATES.map((tmpl) => {
                const Icon = tmpl.icon;
                return (
                  <Link
                    key={tmpl.title}
                    href={`/tasks/create?template=${encodeURIComponent(tmpl.title)}`}
                    className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2.5 sm:p-3 transition hover:border-emerald-500/40 hover:bg-white/10 min-h-11"
                  >
                    <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300 transition group-hover:scale-105 group-hover:text-emerald-300">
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
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-emerald-300" />
                  </Link>
                );
              })}
            </div>
            <Link
              href="/tasks/create"
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Post Custom Task</span>
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-[#087F5B]">
                <Lock className="h-4 w-4" />
              </span>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                How escrow protects you
              </h3>
            </div>
            <ol className="mt-3.5 space-y-3">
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
                  desc: "Pay only when you inspect and are satisfied.",
                },
              ].map((s, i) => (
                <li key={s.title} className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-black text-slate-600 dark:bg-slate-800 dark:text-slate-300 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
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
          <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-2">
            <div className="h-4 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-6 w-48 sm:w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 sm:h-28 rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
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