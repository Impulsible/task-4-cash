import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import {
  users,
  taskerProfiles,
  tasks,
  bookings,
  disputes,
  payouts,
  ledgerAccounts,
  ledgerEntries,
} from "@/db/schema";
import { eq, desc, or } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import {
  ShieldCheck,
  ShieldAlert,
  Wallet,
  TrendingUp,
  Clock,
  Activity,
  BadgeCheck,
  Scale,
  ArrowUpRight,
  LogOut,
  Sparkles,
  Layers,
} from "lucide-react";

export const metadata = {
  title: "Master Command Center | TASK 4 CASH Admin",
  description: "Enterprise Operations and Real-time Financial Ledger Telemetry",
};

export default async function AdminDashboardPage() {
  const session = await requireAdminSession();

  // 1. Fetch Aggregated Metrics & Live Streams in Parallel (Single Round-Trip)
  const [
    allUsersList,
    allTaskersList,
    allBookingsList,
    openDisputesList,
    pendingPayoutsList,
    ledgerAccountsList,
    allLedgerEntries,
    recentBookingsWithTasks,
  ] = await Promise.all([
    db
      .select({ id: users.id, email: users.email })
      .from(users)
      .catch(() => []),
    db
      .select({ id: taskerProfiles.id, isVerified: taskerProfiles.isVerified })
      .from(taskerProfiles)
      .catch(() => []),
    db
      .select({
        id: bookings.id,
        agreedPrice: bookings.agreedPrice,
        status: bookings.status,
        currency: bookings.currency,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .catch(() => []),
    db
      .select({ id: disputes.id, category: disputes.category, status: disputes.status })
      .from(disputes)
      .where(or(eq(disputes.status, "open"), eq(disputes.status, "opened"), eq(disputes.status, "reviewing")))
      .catch(() => []),
    db
      .select({ id: payouts.id, amount: payouts.amount, status: payouts.status })
      .from(payouts)
      .where(eq(payouts.status, "pending"))
      .catch(() => []),
    db
      .select({ id: ledgerAccounts.id, code: ledgerAccounts.code, name: ledgerAccounts.name })
      .from(ledgerAccounts)
      .catch(() => []),
    db
      .select({
        accountId: ledgerEntries.accountId,
        direction: ledgerEntries.direction,
        amount: ledgerEntries.amount,
      })
      .from(ledgerEntries)
      .catch(() => []),
    db
      .select({
        booking: bookings,
        taskTitle: tasks.title,
      })
      .from(bookings)
      .leftJoin(tasks, eq(bookings.taskId, tasks.id))
      .orderBy(desc(bookings.createdAt))
      .limit(6)
      .catch(() => []),
  ]);

  // 2. User & Community Pool Analytics
  const totalUsers = allUsersList.length;
  const totalTaskers = allTaskersList.length;
  const verifiedTaskersCount = allTaskersList.filter((t) => Boolean(t.isVerified)).length;
  const verificationRatio =
    totalTaskers > 0 ? Math.round((verifiedTaskersCount / totalTaskers) * 100) : 0;
  const totalClients = Math.max(0, totalUsers - totalTaskers);

  // 3. Booking Pipeline & Lifecycle Analytics
  const activeBookings = allBookingsList.filter((b) =>
    ["confirmed", "in_progress", "submitted"].includes(b.status)
  );
  const completedBookings = allBookingsList.filter((b) => b.status === "completed");

  const totalGMV = allBookingsList
    .filter((b) => ["confirmed", "in_progress", "submitted", "completed"].includes(b.status))
    .reduce((sum, b) => sum + Number(b.agreedPrice || 0), 0);

  // 4. Double-Entry Ledger Aggregation (Batched In-Memory for Zero N+1 Latency)
  const accountTotals = new Map<string, number>();
  for (const entry of allLedgerEntries) {
    const prev = accountTotals.get(entry.accountId) || 0;
    const val = Number(entry.amount || 0);
    const signedVal = entry.direction === "debit" ? -val : val;
    accountTotals.set(entry.accountId, prev + signedVal);
  }

  let escrowVaultKobo = 0;
  let platformRevenueKobo = 0;
  let gatewayAssetsKobo = 0;

  for (const acc of ledgerAccountsList) {
    const net = accountTotals.get(acc.id) || 0;
    if (acc.code === "ESCROW_VAULT_LIABILITY") {
      escrowVaultKobo = Math.round(net * 100);
    } else if (acc.code === "PLATFORM_COMMISSION_REVENUE") {
      platformRevenueKobo = Math.round(net * 100);
    } else if (
      acc.code === "PAYSTACK_ASSET_ACCOUNT" ||
      acc.code === "FLUTTERWAVE_ASSET_ACCOUNT"
    ) {
      gatewayAssetsKobo += Math.abs(Math.round(net * 100));
    }
  }

  // Fallback financial computations if ledger is newly initialized
  const activeEscrowHeld =
    escrowVaultKobo > 0
      ? escrowVaultKobo / 100
      : activeBookings.reduce((sum, b) => sum + Number(b.agreedPrice || 0), 0);

  const realizedPlatformRevenue =
    platformRevenueKobo > 0
      ? platformRevenueKobo / 100
      : completedBookings.reduce((sum, b) => sum + Number(b.agreedPrice || 0) * 0.1, 0);

  const pendingPayoutTotal = pendingPayoutsList.reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );

  return (
    <div className="space-y-6 max-w-7xl">
      {/* ── TOP HERO CONTROL BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-900 via-slate-800 to-[#087F5B] p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold backdrop-blur-md border border-white/10">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Lagos Operations HQ • {session.email}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Master Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
              Real-time governance over Nigerian clients, verified taskers, 90/10 double-entry
              escrow settlement, and binding dispute tribunals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/admin/disputes"
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-rose-700 transition"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Tribunal ({openDisputesList.length})</span>
            </Link>
            <Link
              href="/admin/reconciliation"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 transition backdrop-blur-md border border-white/10"
            >
              <Scale className="h-4 w-4" />
              <span>Audit Ledger</span>
            </Link>
            <form action="/api/auth/signout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:text-white hover:bg-black/50 transition cursor-pointer"
                title="Sign out of Admin Console"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>

        {/* Ambient Glow */}
        <div className="absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-[#087F5B]/30 blur-3xl pointer-events-none" />
      </div>

      {/* ── 4 PRIMARY FINANCIAL & IDENTITY METRICS ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* GMV */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gross Marketplace Volume
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-[#087F5B] dark:bg-emerald-950/40 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-black text-slate-900 dark:text-white">
            {formatMoney(totalGMV)}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>Funded jobs: {allBookingsList.length}</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">Live GMV</span>
          </div>
        </div>

        {/* 10% Platform Revenue */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              10% Realized Revenue
            </span>
            <div className="rounded-xl bg-[#087F5B]/15 p-2 text-[#087F5B]">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-black text-emerald-950 dark:text-emerald-200">
            {formatMoney(realizedPlatformRevenue)}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
            <span>Completed: {completedBookings.length} tasks</span>
            <span className="font-bold">Net Yield</span>
          </div>
        </div>

        {/* Escrow Locked */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Escrow Vault Held
            </span>
            <div className="rounded-xl bg-amber-100 p-2 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-black text-amber-950 dark:text-amber-200">
            {formatMoney(activeEscrowHeld)}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-amber-700/80 dark:text-amber-400/80">
            <span>In-flight jobs: {activeBookings.length}</span>
            <span className="font-bold">Protected</span>
          </div>
        </div>

        {/* User Community & Verifications */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Verified Taskers
            </span>
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <BadgeCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-mono text-2xl font-black text-slate-900 dark:text-white">
            {verifiedTaskersCount}{" "}
            <span className="text-xs font-semibold text-slate-400">/ {totalTaskers}</span>
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>{totalClients} Hiring Clients</span>
            <span className="font-bold text-[#087F5B]">{verificationRatio}% Verified</span>
          </div>
        </div>
      </div>

      {/* ── OPERATIONAL ALERT STRIP ── */}
      {(openDisputesList.length > 0 || pendingPayoutsList.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {openDisputesList.length > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-950 dark:bg-rose-950/30">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
                <div>
                  <h3 className="text-xs font-black text-rose-900 dark:text-rose-200">
                    {openDisputesList.length} Dispute Cases Awaiting Ruling
                  </h3>
                  <p className="text-[11px] text-rose-700 dark:text-rose-400">
                    Tribunal action required to release or refund locked escrow vault capital.
                  </p>
                </div>
              </div>
              <Link
                href="/admin/disputes"
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition shrink-0"
              >
                Review Cases
              </Link>
            </div>
          )}

          {pendingPayoutsList.length > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-950 dark:bg-amber-950/30">
              <div className="flex items-center gap-3">
                <Wallet className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <h3 className="text-xs font-black text-amber-900 dark:text-amber-200">
                    {pendingPayoutsList.length} Tasker Payouts Pending ({formatMoney(pendingPayoutTotal)})
                  </h3>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    90% net earnings awaiting final disbursement confirmation.
                  </p>
                </div>
              </div>
              <Link
                href="/admin/payouts"
                className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700 transition shrink-0"
              >
                Disburse Payouts
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ── WORKSPACE SPLIT: RECENT BOOKINGS & LEDGER RADAR ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column (7 cols): Live Bookings Stream */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#087F5B]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Live Escrow Job Activity
                </h2>
              </div>
              <Link
                href="/admin/bookings"
                className="text-xs font-bold text-[#087F5B] hover:underline"
              >
                View Directory ({allBookingsList.length})
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentBookingsWithTasks.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No marketplace booking transactions recorded yet.
                </div>
              ) : (
                recentBookingsWithTasks.map(({ booking, taskTitle }) => {
                  const agreedPrice = Number(booking.agreedPrice || 0);
                  const isCompleted = booking.status === "completed";
                  const isDisputed = booking.status === "disputed";

                  return (
                    <div
                      key={booking.id}
                      className="py-3 flex items-center justify-between text-xs gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {taskTitle || `Booking #${booking.id.slice(0, 8)}`}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                          <span className="font-mono">#{booking.id.slice(0, 8).toUpperCase()}</span>
                          <span>•</span>
                          <span
                            className={`font-semibold capitalize ${
                              isCompleted
                                ? "text-emerald-600 dark:text-emerald-400"
                                : isDisputed
                                ? "text-rose-600"
                                : "text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {booking.status.replace(/_/g, " ")}
                          </span>
                          <span>•</span>
                          <span>{new Date(booking.createdAt).toLocaleDateString("en-NG")}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono font-bold text-slate-900 dark:text-white block">
                          {formatMoney(agreedPrice, booking.currency || "NGN")}
                        </span>
                        <div className="flex items-center justify-end gap-1.5 mt-0.5">
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                            10%: {formatMoney(agreedPrice * 0.1)}
                          </span>
                          <Link
                            href={`/bookings/${booking.id}`}
                            target="_blank"
                            className="text-[10px] font-bold text-[#087F5B] hover:underline inline-flex items-center gap-0.5"
                          >
                            <span>Inspect</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Double-Entry Ledger Radar & Quick Triggers */}
        <div className="space-y-4 lg:col-span-5">
          {/* Double Entry Ledger Balance Check */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-indigo-500" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Accounting Ledger Radar
                </h2>
              </div>
              <Link
                href="/admin/reconciliation"
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                Full Audit
              </Link>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                <span className="text-slate-500">Gateway Clearing Inflow</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatMoney(gatewayAssetsKobo > 0 ? gatewayAssetsKobo / 100 : totalGMV, "NGN")}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                <span className="text-slate-500">Active Escrow Vault Liability</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {formatMoney(activeEscrowHeld, "NGN")}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                <span className="text-slate-500">Retained Commission (10%)</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(realizedPlatformRevenue, "NGN")}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Platform Management Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/admin/tasks"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-[#087F5B]/50 dark:border-slate-800 dark:bg-slate-900 transition"
            >
              <div className="flex items-center justify-between text-slate-400 group-hover:text-[#087F5B]">
                <Layers className="h-4 w-4" />
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
              <div className="mt-3">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Task Pipeline
                </span>
                <span className="text-[10px] text-slate-400">Operational queue</span>
              </div>
            </Link>

            <Link
              href="/admin/verifications"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-[#087F5B]/50 dark:border-slate-800 dark:bg-slate-900 transition"
            >
              <div className="flex items-center justify-between text-slate-400 group-hover:text-[#087F5B]">
                <BadgeCheck className="h-4 w-4" />
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
              <div className="mt-3">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  ID Badges
                </span>
                <span className="text-[10px] text-slate-400">
                  {verifiedTaskersCount}/{totalTaskers} verified
                </span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}