import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { applications, tasks, users, taskerProfiles, categories } from "@/db/schema";
import { desc, eq, and, or, ilike, sql, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { formatMoney } from "@/lib/payments/money";
import {
  FileCheck2,
  ArrowUpRight,
  ShieldCheck,
  User,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  MessageSquare,
  Sparkles,
  Calendar,
  Briefcase,
  Layers,
} from "lucide-react";

export const metadata = {
  title: "Task Applications & Quotes | TASK 4 CASH Admin",
};

interface AdminApplicationsPageProps {
  searchParams?: Promise<{
    status?: string;
    q?: string;
  }>;
}

export default async function AdminApplicationsPage({ searchParams }: AdminApplicationsPageProps) {
  await requireAdminSession();

  const resolvedParams = searchParams ? await searchParams : {};
  const currentTab = resolvedParams?.status || "all";
  const searchQuery = resolvedParams?.q?.trim() || "";

  // Create aliased user tables for Customer and Tasker
  const customerUsers = alias(users, "customer_users");
  const taskerUsers = alias(users, "tasker_users");

  // 1. Fetch live metrics across all application statuses
  const statusStatsQuery = await db
    .select({
      status: applications.status,
      count: sql<number>`cast(count(${applications.id}) as integer)`,
      totalSum: sql<number>`cast(coalesce(sum(${applications.proposedPrice}), 0) as integer)`,
    })
    .from(applications)
    .groupBy(applications.status)
    .catch(() => []);

  const statsMap: Record<string, { count: number; sum: number }> = {
    pending: { count: 0, sum: 0 },
    accepted: { count: 0, sum: 0 },
    rejected: { count: 0, sum: 0 },
    withdrawn: { count: 0, sum: 0 },
    expired: { count: 0, sum: 0 },
  };

  statusStatsQuery.forEach((row) => {
    if (row.status) {
      statsMap[row.status] = {
        count: Number(row.count) || 0,
        sum: Number(row.totalSum) || 0,
      };
    }
  });

  const totalApplications = Object.values(statsMap).reduce((acc, curr) => acc + curr.count, 0);
  const totalAccepted = statsMap.accepted?.count || 0;
  const totalPending = statsMap.pending?.count || 0;

  // 2. Build where filter conditions
  const conditions = [];

  if (currentTab === "pending") {
    conditions.push(eq(applications.status, "pending"));
  } else if (currentTab === "accepted") {
    conditions.push(eq(applications.status, "accepted"));
  } else if (currentTab === "rejected") {
    conditions.push(eq(applications.status, "rejected"));
  } else if (currentTab === "withdrawn") {
    conditions.push(or(eq(applications.status, "withdrawn"), eq(applications.status, "expired")));
  }

  if (searchQuery) {
    conditions.push(
      or(
        ilike(tasks.title, `%${searchQuery}%`),
        ilike(applications.proposal, `%${searchQuery}%`),
        ilike(taskerUsers.name, `%${searchQuery}%`),
        ilike(customerUsers.name, `%${searchQuery}%`)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 3. Query applications with Client, Tasker, Profile, and Task Category joins
  const allApplications = await db
    .select({
      app: applications,
      task: {
        id: tasks.id,
        title: tasks.title,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        status: tasks.status,
      },
      customer: {
        id: customerUsers.id,
        name: customerUsers.name,
        email: customerUsers.email,
        phone: customerUsers.phone,
      },
      tasker: {
        id: taskerUsers.id,
        name: taskerUsers.name,
        email: taskerUsers.email,
        phone: taskerUsers.phone,
      },
      taskerProfile: {
        isVerified: taskerProfiles.isVerified,
      },
      category: {
        name: categories.name,
      },
    })
    .from(applications)
    .leftJoin(tasks, eq(applications.taskId, tasks.id))
    .leftJoin(customerUsers, eq(tasks.customerId, customerUsers.id))
    .leftJoin(taskerUsers, eq(applications.taskerId, taskerUsers.id))
    .leftJoin(taskerProfiles, eq(taskerProfiles.userId, applications.taskerId))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(whereClause)
    .orderBy(desc(applications.createdAt))
    .limit(100)
    .catch(() => []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#087F5B]/10 text-[#087F5B] dark:bg-[#087F5B]/20">
              <FileCheck2 className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Task Quotes & Application Bids
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Monitor incoming bids, tasker proposal quotes, and client selection rates across Lagos.
          </p>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Link
          href="/admin/applications?status=all"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "all"
              ? "border-[#087F5B] bg-[#087F5B]/5 dark:bg-[#087F5B]/10"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Total Bids Submitted</span>
            <Layers className="h-3.5 w-3.5 text-[#087F5B]" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{totalApplications}</p>
          <p className="mt-1 text-[10px] text-slate-500 font-semibold">
            All submitted task proposals
          </p>
        </Link>

        <Link
          href="/admin/applications?status=pending"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "pending"
              ? "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Under Client Review</span>
            <Clock className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{totalPending}</p>
          <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
            Pending selection by client
          </p>
        </Link>

        <Link
          href="/admin/applications?status=accepted"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "accepted"
              ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Accepted & Awarded</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{totalAccepted}</p>
          <p className="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Converted to escrow bookings
          </p>
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Acceptance Rate</span>
            <Sparkles className="h-3.5 w-3.5 text-purple-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {totalApplications > 0 ? Math.round((totalAccepted / totalApplications) * 100) : 0}%
          </p>
          <p className="mt-1 text-[10px] text-purple-600 dark:text-purple-400 font-semibold">
            Quote-to-booking conversion
          </p>
        </div>
      </div>

      {/* Filter Tabs and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: "all", label: `All Quotes (${totalApplications})` },
            { id: "pending", label: `Pending (${totalPending})` },
            { id: "accepted", label: `Accepted (${totalAccepted})` },
            { id: "rejected", label: `Rejected (${statsMap.rejected?.count || 0})` },
            { id: "withdrawn", label: `Withdrawn/Expired (${(statsMap.withdrawn?.count || 0) + (statsMap.expired?.count || 0)})` },
          ].map((tab) => {
            const isActive = currentTab === tab.id;
            return (
              <Link
                key={tab.id}
                href={`/admin/applications?status=${tab.id}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  isActive
                    ? "bg-[#087F5B] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <form method="GET" action="/admin/applications" className="relative w-full sm:w-72">
          <input type="hidden" name="status" value={currentTab} />
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            defaultValue={searchQuery}
            placeholder="Search tasks, clients, taskers..."
            className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </form>
      </div>

      {/* Main Table Directory */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/40">
              <tr>
                <th className="py-3.5 pl-5 pr-3">Task & Client</th>
                <th className="px-3 py-3.5">Bidding Tasker</th>
                <th className="px-3 py-3.5">Proposed Quote</th>
                <th className="px-3 py-3.5">Proposal Message</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5">Submitted</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {allApplications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                      <FileCheck2 className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      No application quotes found
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      There are no task bids matching your filter or query.
                    </p>
                  </td>
                </tr>
              ) : (
                allApplications.map(({ app, task, customer, tasker, taskerProfile, category }) => {
                  const statusStyles: Record<string, { bg: string; label: string }> = {
                    pending: {
                      bg: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
                      label: "Pending Review",
                    },
                    accepted: {
                      bg: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
                      label: "Accepted / Booked",
                    },
                    rejected: {
                      bg: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
                      label: "Rejected",
                    },
                    withdrawn: {
                      bg: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
                      label: "Withdrawn",
                    },
                    expired: {
                      bg: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
                      label: "Expired",
                    },
                  };

                  const currentStyle = statusStyles[app.status] || {
                    bg: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
                    label: app.status,
                  };

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                      {/* Task & Customer */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="max-w-55 truncate font-bold text-slate-900 dark:text-white" title={task?.title || "Task"}>
                          {task?.title || "Task"}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400 truncate">
                          Client: <span className="font-semibold text-slate-600 dark:text-slate-300">{customer?.name || "Client"}</span> • {category?.name || "General"}
                        </div>
                      </td>

                      {/* Tasker Info */}
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                          <span>{tasker?.name || "Tasker"}</span>
                          {taskerProfile?.isVerified && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1 py-0.2 text-[8px] font-bold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                              <ShieldCheck className="h-2.5 w-2.5" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-35">
                          {tasker?.email || tasker?.phone || "No contact"}
                        </div>
                      </td>

                      {/* Proposed Price Quote */}
                      <td className="px-3 py-3.5">
                        <div className="font-black text-[#087F5B] dark:text-emerald-400">
                          {formatMoney(Number(app.proposedPrice || 0), app.currency || "NGN")}
                        </div>
                        {app.estimatedDuration && (
                          <div className="text-[9px] text-slate-400 font-medium">
                            Est: {app.estimatedDuration}
                          </div>
                        )}
                      </td>

                      {/* Proposal Message Excerpt */}
                      <td className="px-3 py-3.5">
                        <p className="max-w-xs truncate text-[11px] text-slate-600 dark:text-slate-300 italic" title={app.proposal || ""}>
                          {app.proposal ? `“${app.proposal}”` : "No message provided."}
                        </p>
                      </td>

                      {/* Status Badge */}
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${currentStyle.bg}`}
                        >
                          {currentStyle.label}
                        </span>
                      </td>

                      {/* Submitted At */}
                      <td className="px-3 py-3.5 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(app.createdAt).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      {/* Action Links */}
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        {task?.id && (
                          <Link
                            href={`/admin/tasks/${task.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#087F5B] shadow-2xs hover:bg-[#087F5B] hover:text-white dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-[#087F5B] transition-all"
                          >
                            <span>Inspect</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}