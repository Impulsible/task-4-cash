import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { tasks, users, categories, bookings } from "@/db/schema";
import { desc, eq, and, or, ilike, sql, inArray, ne } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import {
  ListTodo,
  ArrowUpRight,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Eye,
  Briefcase,
  UserCheck,
  Sparkles,
} from "lucide-react";

export const metadata = { title: "Tasks Operations Directory | TASK 4 CASH Admin" };

interface AdminTasksPageProps {
  searchParams?: Promise<{
    status?: string;
    q?: string;
  }>;
}

export default async function AdminTasksPage({ searchParams }: AdminTasksPageProps) {
  await requireAdminSession();

  const resolvedParams = searchParams ? await searchParams : {};
  const currentTab = resolvedParams?.status || "active";
  const searchQuery = resolvedParams?.q?.trim() || "";

  // 1. Fetch live metrics across all task statuses
  const statusStatsQuery = await db
    .select({
      status: tasks.status,
      count: sql<number>`cast(count(${tasks.id}) as integer)`,
    })
    .from(tasks)
    .groupBy(tasks.status)
    .catch(() => []);

  const statsMap: Record<string, number> = {
    open: 0,
    assigned: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
    draft: 0,
  };

  statusStatsQuery.forEach((row) => {
    if (row.status) {
      statsMap[row.status] = Number(row.count) || 0;
    }
  });

  const activeCount = (statsMap.open || 0) + (statsMap.assigned || 0) + (statsMap.in_progress || 0);
  const totalCount = Object.values(statsMap).reduce((acc, curr) => acc + curr, 0);

  // 2. Build where filter conditions based on active tab and search query
  const conditions = [];

  if (currentTab === "active") {
    // Only fetch active tasks (completed & cancelled disappear from this primary queue)
    conditions.push(inArray(tasks.status, ["open", "assigned", "in_progress"]));
  } else if (currentTab === "open") {
    conditions.push(eq(tasks.status, "open"));
  } else if (currentTab === "in_progress") {
    conditions.push(or(eq(tasks.status, "assigned"), eq(tasks.status, "in_progress")));
  } else if (currentTab === "completed") {
    conditions.push(eq(tasks.status, "completed"));
  } else if (currentTab === "cancelled") {
    conditions.push(eq(tasks.status, "cancelled"));
  }

  if (searchQuery) {
    conditions.push(
      or(
        ilike(tasks.title, `%${searchQuery}%`),
        ilike(tasks.description, `%${searchQuery}%`),
        ilike(tasks.city, `%${searchQuery}%`),
        ilike(tasks.state, `%${searchQuery}%`)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 3. Query tasks with creator & category joins
  const allTasks = await db
    .select({
      task: tasks,
      customer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
      },
      category: {
        id: categories.id,
        name: categories.name,
      },
    })
    .from(tasks)
    .leftJoin(users, eq(tasks.customerId, users.id))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(whereClause)
    .orderBy(desc(tasks.createdAt))
    .limit(100)
    .catch(() => []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#087F5B]/10 text-[#087F5B] dark:bg-[#087F5B]/20">
              <ListTodo className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Task Operations & Monitoring
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Real-time control feed of all client tasks posted across Lagos. Completed jobs are archived out of the active operational pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/tasks"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500" />
            <span>Public Feed</span>
            <ArrowUpRight className="h-3 w-3 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Link
          href="/admin/tasks?status=active"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "active"
              ? "border-[#087F5B] bg-[#087F5B]/5 dark:bg-[#087F5B]/10"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Active Pipeline</span>
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{activeCount}</p>
          <p className="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Open & In-Progress tasks
          </p>
        </Link>

        <Link
          href="/admin/tasks?status=open"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "open"
              ? "border-[#087F5B] bg-[#087F5B]/5 dark:bg-[#087F5B]/10"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Awaiting Taskers</span>
            <Clock className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{statsMap.open || 0}</p>
          <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
            Receiving tasker bids
          </p>
        </Link>

        <Link
          href="/admin/tasks?status=completed"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "completed"
              ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Completed Jobs</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{statsMap.completed || 0}</p>
          <p className="mt-1 text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
            Escrow settled successfully
          </p>
        </Link>

        <Link
          href="/admin/tasks?status=all"
          className={`rounded-2xl border p-4 transition-all ${
            currentTab === "all"
              ? "border-purple-500 bg-purple-50/50 dark:bg-purple-950/20"
              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Total System Tasks</span>
            <Sparkles className="h-3.5 w-3.5 text-purple-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{totalCount}</p>
          <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
            Lifetime posted records
          </p>
        </Link>
      </div>

      {/* Filter Tabs and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: "active", label: `Active (${activeCount})` },
            { id: "open", label: `Open Bids (${statsMap.open || 0})` },
            { id: "in_progress", label: `In Progress (${(statsMap.assigned || 0) + (statsMap.in_progress || 0)})` },
            { id: "completed", label: `Completed (${statsMap.completed || 0})` },
            { id: "cancelled", label: `Cancelled (${statsMap.cancelled || 0})` },
            { id: "all", label: `All (${totalCount})` },
          ].map((tab) => {
            const isActive = currentTab === tab.id;
            return (
              <Link
                key={tab.id}
                href={`/admin/tasks?status=${tab.id}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`}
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

        <form method="GET" action="/admin/tasks" className="relative w-full sm:w-64">
          <input type="hidden" name="status" value={currentTab} />
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            defaultValue={searchQuery}
            placeholder="Search tasks, locations..."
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
                <th className="py-3.5 pl-5 pr-3">Task Details</th>
                <th className="px-3 py-3.5">Client (Posted By)</th>
                <th className="px-3 py-3.5">Location</th>
                <th className="px-3 py-3.5">Budget</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5">Created</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {allTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                      <ListTodo className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      No tasks found in this queue
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {currentTab === "active"
                        ? "All posted jobs are currently completed, cancelled, or no tasks match your filter."
                        : "There are no tasks matching your query."}
                    </p>
                  </td>
                </tr>
              ) : (
                allTasks.map(({ task, customer, category }) => {
                  // Format budget representation
                  const min = Number(task.budgetMin || 0);
                  const max = Number(task.budgetMax || 0);
                  let budgetDisplay = "Negotiable";

                  if (min > 0 && max > 0 && min !== max) {
                    budgetDisplay = `${formatMoney(min)} - ${formatMoney(max)}`;
                  } else if (min > 0) {
                    budgetDisplay = formatMoney(min);
                  } else if (max > 0) {
                    budgetDisplay = formatMoney(max);
                  }

                  // Format location representation
                  const locationDisplay =
                    task.locationType === "remote"
                      ? "Remote / Online"
                      : [task.city || task.lga, task.state || "Lagos"].filter(Boolean).join(", ") || "Lagos";

                  // Status style badges
                  const statusStyles: Record<string, { bg: string; text: string; label: string }> = {
                    open: {
                      bg: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
                      text: "Open Bidding",
                      label: "Open",
                    },
                    assigned: {
                      bg: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
                      text: "Assigned",
                      label: "Assigned",
                    },
                    in_progress: {
                      bg: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-800",
                      text: "In Progress",
                      label: "In Progress",
                    },
                    completed: {
                      bg: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800",
                      text: "Completed",
                      label: "Completed",
                    },
                    cancelled: {
                      bg: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
                      text: "Cancelled",
                      label: "Cancelled",
                    },
                  };

                  const currentStyle = statusStyles[task.status] || {
                    bg: "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
                    text: task.status,
                    label: task.status,
                  };

                  return (
                    <tr key={task.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                      {/* Title & Category */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="max-w-xs truncate font-bold text-slate-900 dark:text-white" title={task.title}>
                          {task.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-semibold dark:bg-slate-800">
                            {category?.name || "General Service"}
                          </span>
                          {task.urgency && (
                            <span className="capitalize font-medium text-slate-400">
                              • {task.urgency}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Customer Info */}
                      <td className="px-3 py-3.5">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {customer?.name || "Anonymous Client"}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-35">
                          {customer?.email || "No email"}
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                          <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                          <span className="truncate max-w-32.5">{locationDisplay}</span>
                        </div>
                      </td>

                      {/* Budget */}
                      <td className="px-3 py-3.5">
                        <div className="font-black text-[#087F5B] dark:text-emerald-400">
                          {budgetDisplay}
                        </div>
                        <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                          {task.budgetType || "Escrow"}
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize ${currentStyle.bg}`}
                        >
                          {currentStyle.label}
                        </span>
                      </td>

                      {/* Created At */}
                      <td className="px-3 py-3.5 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(task.createdAt).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      {/* Action Links */}
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <Link
                          href={`/tasks/${task.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#087F5B] shadow-2xs hover:bg-[#087F5B] hover:text-white dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-[#087F5B] transition-all"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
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