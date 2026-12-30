import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { bookings, payouts, refunds, tasks, categories } from "@/db/schema";
import { formatMoney } from "@/lib/payments/money";
import { desc } from "drizzle-orm";
import {
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ShieldCheck,
  Scale,
  PieChart as PieIcon,
  BarChart3,
  Layers,
  Sparkles,
} from "lucide-react";

export const metadata = {
  title: "Financial Analytics & BI | TASK 4 CASH Admin",
};

export default async function AdminAnalyticsPage() {
  await requireAdminSession();

  // 1. Fetch raw transaction datasets in parallel
  const [allBookings, allPayouts, allRefunds, allCategories, allTasks] =
    await Promise.all([
      db
        .select()
        .from(bookings)
        .orderBy(desc(bookings.createdAt))
        .catch(() => []),
      db.select().from(payouts).catch(() => []),
      db.select().from(refunds).catch(() => []),
      db.select().from(categories).catch(() => []),
      db.select().from(tasks).catch(() => []),
    ]);

  // 2. Aggregate KPI Metrics
  const totalGMV = allBookings.reduce(
    (sum, b) => sum + Number(b.agreedPrice || 0),
    0
  );

  const completedBookings = allBookings.filter((b) => b.status === "completed");
  const realizedRevenue = completedBookings.reduce(
    (sum, b) => sum + Math.round(Number(b.agreedPrice || 0) * 0.1),
    0
  );

  const activeEscrowBookings = allBookings.filter((b) =>
    ["confirmed", "in_progress", "submitted"].includes(b.status)
  );
  const activeEscrowLiability = activeEscrowBookings.reduce(
    (sum, b) => sum + Number(b.agreedPrice || 0),
    0
  );

  const totalDisbursedPayouts = allPayouts
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const pendingPayouts = allPayouts
    .filter((p) => p.status === "pending" || p.status === "processing")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  // 3. Status Breakdown for Booking Funnel
  const statusCounts: Record<string, number> = {
    completed: 0,
    in_progress: 0,
    awaiting_payment: 0,
    disputed: 0,
    cancelled: 0,
  };

  allBookings.forEach((b) => {
    if (b.status === "completed") statusCounts.completed++;
    else if (
      b.status === "confirmed" ||
      b.status === "in_progress" ||
      b.status === "submitted"
    )
      statusCounts.in_progress++;
    else if (b.status === "awaiting_payment") statusCounts.awaiting_payment++;
    else if (b.status === "disputed") statusCounts.disputed++;
    else if (b.status === "cancelled") statusCounts.cancelled++;
  });

  const totalBookingCount = allBookings.length || 1;

  // 4. Monthly GMV & Revenue Distribution (Last 6 Months)
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthlyData: { month: string; gmv: number; revenue: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const mIndex = d.getMonth();
    const yVal = d.getFullYear();
    const label = `${monthNames[mIndex]} ${yVal.toString().slice(-2)}`;

    const monthBookings = allBookings.filter((b) => {
      const bDate = new Date(b.createdAt);
      return bDate.getMonth() === mIndex && bDate.getFullYear() === yVal;
    });

    const mGmv = monthBookings.reduce(
      (sum, b) => sum + Number(b.agreedPrice || 0),
      0
    );
    monthlyData.push({
      month: label,
      gmv: mGmv,
      revenue: Math.round(mGmv * 0.1),
    });
  }

  const maxMonthlyGMV = Math.max(...monthlyData.map((m) => m.gmv), 100000);

  // 5. Category Share Distribution
  const categoryMap = new Map<string, string>();
  allCategories.forEach((c) => categoryMap.set(c.id, c.name));

  const categoryCounts: Record<string, number> = {};
  allTasks.forEach((t) => {
    const catName =
      (t.categoryId && categoryMap.get(t.categoryId)) || "General Services";
    categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
  });

  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const totalCategorizedTasks = allTasks.length || 1;

  // Escrow distribution calculations for Donut
  const escrowTotal = totalGMV || 1;
  const taskerSettledShare = Math.round(
    (completedBookings.reduce(
      (sum, b) => sum + Number(b.agreedPrice || 0) * 0.9,
      0
    ) /
      escrowTotal) *
      100
  );
  const platformRetainedShare = Math.round((realizedRevenue / escrowTotal) * 100);
  const inFlightShare = Math.round((activeEscrowLiability / escrowTotal) * 100);
  const refundShare = Math.max(
    0,
    100 - taskerSettledShare - platformRetainedShare - inFlightShare
  );

  return (
    <div className="space-y-6 max-w-7xl">
      {/* ── HEADER BANNER ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#087F5B]/10 text-[#087F5B] dark:bg-[#087F5B]/20">
              <BarChart3 className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Financial Analytics & Revenue Intelligence
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Real-time telemetry across Gross Marketplace Volume (GMV), 10%
            platform yield, escrow liability, and tasker payout velocity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/reconciliation"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-all"
          >
            <Scale className="h-3.5 w-3.5 text-slate-400" />
            <span>Accounting Ledger Audit</span>
            <ArrowUpRight className="h-3 w-3 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* ── 4 KEY FINANCIAL KPI CARDS ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total GMV */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gross Marketplace Volume
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <TrendingUp className="h-3 w-3" />
              <span>Live GMV</span>
            </span>
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {formatMoney(totalGMV, "NGN")}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Lifetime gross volume created across Lagos
          </p>
        </div>

        {/* 10% Realized Revenue */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              10% Realized Commission
            </span>
            <Sparkles className="h-4 w-4 text-[#087F5B]" />
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-emerald-950 dark:text-emerald-200">
            {formatMoney(realizedRevenue, "NGN")}
          </p>
          <p className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
            From {completedBookings.length} completed & settled jobs
          </p>
        </div>

        {/* In-Flight Escrow Liability */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Active Escrow Held
            </span>
            <ShieldCheck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-amber-950 dark:text-amber-200">
            {formatMoney(activeEscrowLiability, "NGN")}
          </p>
          <p className="mt-1 text-[11px] text-amber-700/80 dark:text-amber-400/80">
            Vault protected across {activeEscrowBookings.length} active jobs
          </p>
        </div>

        {/* Tasker Payouts Settled */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Disbursed to Taskers
            </span>
            <Wallet className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {formatMoney(totalDisbursedPayouts, "NGN")}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Pending transfers: {formatMoney(pendingPayouts, "NGN")}
          </p>
        </div>
      </div>

      {/* ── ROW 2: MONTHLY TRAJECTORY BAR GRAPH & DONUT BREAKDOWN ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column (7 cols): Monthly GMV Trajectory Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Monthly GMV & 10% Revenue Trajectory
              </h2>
              <p className="text-[11px] text-slate-400">
                Gross task bookings vs realized net platform yield over the last
                6 months.
              </p>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              6-Month Window
            </span>
          </div>

          {/* SVG Bar Chart Visualization */}
          <div className="pt-4 space-y-4">
            <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 border-b border-slate-100 pb-2 dark:border-slate-800">
              {monthlyData.map((item, idx) => {
                const heightPercent = Math.max(
                  12,
                  Math.round((item.gmv / maxMonthlyGMV) * 100)
                );
                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1.5 h-full justify-end group"
                  >
                    <span className="text-[9px] font-mono font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      {formatMoney(item.gmv)}
                    </span>
                    <div className="w-full max-w-9 bg-slate-100 rounded-t-lg overflow-hidden flex flex-col justify-end dark:bg-slate-800 h-full">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full bg-linear-to-t from-[#087F5B] to-emerald-400 rounded-t-lg transition-all duration-500 relative group-hover:brightness-110"
                      >
                        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-400/80" />
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.month}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Legend & Summary */}
            <div className="flex items-center justify-between text-xs pt-1">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#087F5B]" />
                  <span className="text-slate-500 text-[11px]">
                    Gross Marketplace Volume
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                  <span className="text-slate-500 text-[11px]">
                    10% Commission Cut
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Peak: {formatMoney(maxMonthlyGMV)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Escrow Capital Allocation Donut */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
              Escrow Capital Allocation
            </h2>
            <PieIcon className="h-4 w-4 text-[#087F5B]" />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            {/* SVG Donut */}
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 36 36" className="h-32 w-32 -rotate-90">
                <path
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="4.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-[#087F5B]"
                  strokeDasharray={`${Math.max(1, taskerSettledShare)}, 100`}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-indigo-500"
                  strokeDasharray={`${Math.max(1, platformRetainedShare)}, 100`}
                  strokeDashoffset={`-${taskerSettledShare}`}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-amber-500"
                  strokeDasharray={`${Math.max(1, inFlightShare)}, 100`}
                  strokeDashoffset={`-${
                    taskerSettledShare + platformRetainedShare
                  }`}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Yield
                </span>
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  10.0%
                </span>
              </div>
            </div>

            {/* Donut Legend */}
            <div className="space-y-2.5 w-full text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#087F5B]" />
                  <span className="text-slate-600 dark:text-slate-300">
                    Tasker Payouts (90%)
                  </span>
                </div>
                <span className="font-mono font-bold">{taskerSettledShare}%</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  <span className="text-slate-600 dark:text-slate-300">
                    Task4Cash Fee (10%)
                  </span>
                </div>
                <span className="font-mono font-bold">
                  {platformRetainedShare}%
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="text-slate-600 dark:text-slate-300">
                    Active Escrow Vault
                  </span>
                </div>
                <span className="font-mono font-bold">{inFlightShare}%</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <span className="text-slate-600 dark:text-slate-300">
                    Refunds Reversal
                  </span>
                </div>
                <span className="font-mono font-bold">{refundShare}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── ROW 3: BOOKING PIPELINE & LAGOS SECTORS LEADERBOARD ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Booking Pipeline Status (5 cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
              Booking Pipeline Distribution
            </h2>
            <Layers className="h-4 w-4 text-indigo-500" />
          </div>

          <div className="space-y-3 pt-1">
            {[
              {
                label: "Completed & Settled",
                count: statusCounts.completed,
                color: "bg-emerald-500",
              },
              {
                label: "In Progress / Submitted",
                count: statusCounts.in_progress,
                color: "bg-indigo-500",
              },
              {
                label: "Awaiting Client Payment",
                count: statusCounts.awaiting_payment,
                color: "bg-amber-500",
              },
              {
                label: "Disputed in Tribunal",
                count: statusCounts.disputed,
                color: "bg-rose-500",
              },
              {
                label: "Cancelled",
                count: statusCounts.cancelled,
                color: "bg-slate-400",
              },
            ].map((st, i) => {
              const pct = Math.round((st.count / totalBookingCount) * 100);
              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {st.label}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {st.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden dark:bg-slate-800">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full ${st.color} rounded-full`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Lagos Service Sectors (7 cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Top Performing Task Categories in Lagos
              </h2>
              <p className="text-[11px] text-slate-400">
                Highest demand service categories by posted task volume.
              </p>
            </div>
            <Link
              href="/admin/categories"
              className="text-xs font-bold text-[#087F5B] hover:underline"
            >
              Categories ({allCategories.length})
            </Link>
          </div>

          <div className="space-y-3 pt-1">
            {topCategories.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No category records found yet.
              </p>
            ) : (
              topCategories.map(([catName, count], idx) => {
                const sharePct = Math.round(
                  (count / totalCategorizedTasks) * 100
                );
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {catName}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {count} tasks • {sharePct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden dark:bg-slate-800">
                      <div
                        style={{ width: `${sharePct}%` }}
                        className="h-full bg-linear-to-r from-[#087F5B] to-emerald-400 rounded-full"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}