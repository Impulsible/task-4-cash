import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserWalletBalance } from "@/modules/ledger/service";
import { formatMoney } from "@/lib/payments/money";
import { db } from "@/db";
import { bookings, ledgerEntries, ledgerAccounts, taskerProfiles } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { TaskerPayoutModal } from "@/components/tasker/tasker-payout-modal";
import {
  Wallet,
  Clock,
  Building2,
  History,
  ChevronRight,
  LayoutDashboard,
} from "lucide-react";

export const instant = false;

export const metadata = {
  title: "Earnings & Wallet | TASK 4 CASH Lagos",
  description: "View your earnings, pending escrow, and request bank payouts.",
};

type SavedBank = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

async function WalletContent() {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    redirect("/login?callbackUrl=/dashboard/wallet");
  }

  // 1. Get real wallet balance from double-entry ledger
  const walletBalance = await getUserWalletBalance(user.id);
  const availableBalance = walletBalance.availableBalanceNaira;

  // 2. Get tasker profile for saved bank details
  const [taskerProfile] = await db
    .select()
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, user.id))
    .limit(1);

  const profile = taskerProfile as
    | (typeof taskerProfile & {
        bankAccountName?: string | null;
        bankName?: string | null;
        bankAccountNumber?: string | null;
      })
    | undefined;

  const savedBank: SavedBank | null = profile?.bankAccountName
    ? {
        bankName: profile.bankName || "Unknown Bank",
        accountNumber: profile.bankAccountNumber || "••••••••••",
        accountName: profile.bankAccountName,
      }
    : null;

  // 3. Calculate pending escrow funds from active jobs
  const activeBookings = await db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.taskerId, user.id),
        eq(bookings.status, "confirmed")
      )
    );

  const pendingEscrowTotal = activeBookings.reduce((sum, b) => {
    const rawPrice = Number(b.agreedPrice || 0);
    // 90% is Tasker portion
    return sum + Math.round(rawPrice * 0.9);
  }, 0);

  // 4. Fetch recent ledger transactions for this user's wallet
  let recentTransactions: any[] = [];
  const [userAccount] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.userId, user.id))
    .limit(1);

  if (userAccount) {
    recentTransactions = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.accountId, userAccount.id))
      .orderBy(desc(ledgerEntries.createdAt))
      .limit(10);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* ── BREADCRUMB NAVIGATION ── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Link
          href="/tasker/dashboard"
          className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          <span>Dashboard</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600 shrink-0" />
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white" aria-current="page">
          <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Earnings &amp; Wallet</span>
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Earnings &amp; Wallet
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage your Lagos task payouts, bank settlement accounts, and withdrawal history.
          </p>
        </div>

        {/* Withdrawal Modal Trigger */}
        <TaskerPayoutModal
          availableBalance={availableBalance}
          savedBank={savedBank}
        />
      </div>

      {/* Balance Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Available Balance */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <span>Available to Withdraw</span>
            <Wallet className="h-4 w-4" />
          </div>
          <div className="mt-3 text-2xl font-black text-emerald-950 dark:text-white">
            {formatMoney(availableBalance, "NGN")}
          </div>
          <p className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
            Cleared funds ready for bank transfer
          </p>
        </div>

        {/* Pending Escrow */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/60 dark:bg-amber-950/20">
          <div className="flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
            <span>Held in Escrow</span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="mt-3 text-2xl font-black text-amber-950 dark:text-white">
            {formatMoney(pendingEscrowTotal, "NGN")}
          </div>
          <p className="mt-1 text-[11px] text-amber-700/80 dark:text-amber-400/80">
            From {activeBookings.length} active task{activeBookings.length === 1 ? "" : "s"} in progress
          </p>
        </div>

        {/* Payout Bank Account */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Bank Account</span>
            <Building2 className="h-4 w-4 text-slate-400" />
          </div>
          {savedBank ? (
            <div className="mt-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {savedBank.bankName}
              </div>
              <div className="font-mono text-xs text-slate-500 mt-0.5">
                {savedBank.accountNumber} • {savedBank.accountName}
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <span className="text-xs font-medium text-slate-400">
                No bank account linked yet.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Transaction History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <History className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Ledger Transaction History
          </h2>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No wallet transactions yet. Funds earned upon completing tasks will appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => {
              const isCredit = tx.entryType === "credit";
              const formattedDate = new Intl.DateTimeFormat("en-NG", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Africa/Lagos",
              }).format(new Date(tx.createdAt));

              return (
                <div key={tx.id} className="flex items-center justify-between py-3.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {tx.description || (isCredit ? "Escrow Payout" : "Bank Withdrawal")}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formattedDate} • Ref: {tx.reference}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold ${
                      isCredit
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {isCredit ? "+" : "-"}
                    {formatMoney(tx.amount, tx.currency || "NGN")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TaskerWalletPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-8 space-y-6 animate-pulse">
          <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      }
    >
      <WalletContent />
    </Suspense>
  );
}