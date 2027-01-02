// src/app/(tasker)/tasker/wallet/page.tsx
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserWalletBalance } from "@/modules/ledger/service";
import { formatMoney } from "@/lib/payments/money";
import { db } from "@/db";
import { bookings, ledgerEntries, ledgerAccounts, taskerProfiles } from "@/db/schema";
import { eq, desc, and, inArray } from "drizzle-orm";
import { TaskerPayoutModal } from "@/components/tasker/tasker-payout-modal";
import {
  Wallet,
  Clock,
  Building2,
  History,
  ChevronRight,
  LayoutDashboard,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  ExternalLink,
  HelpCircle,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Earnings & Wallet | TASK 4 CASH Lagos",
  description:
    "Manage your Lagos task payouts, bank settlement accounts, escrow reserves, and withdrawal ledger history.",
};

type SavedBank = {
  bankName: string;
  accountNumber: string;
  accountName: string;
};

/**
 * Masks 10-digit Nigerian NUBAN account numbers to safeguard NDPA 2023 compliance
 * and prevent shoulder surfing in public spaces (e.g. "•••• •••• 3456").
 */
function maskAccountNumber(accNumber?: string | null): string {
  if (!accNumber) return "••••••••••";
  const cleaned = accNumber.trim();
  if (cleaned.length < 4) return "••••••••••";
  return `•••• •••• ${cleaned.slice(-4)}`;
}

async function WalletContent() {
  await connection();

  const user = await getCurrentUser();
  if (!user || !user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard/wallet")}`);
  }

  const userWalletCode = `WALLET_${user.id.toUpperCase()}`;

  // Parallelize all independent database calls to eliminate waterfalls
  const [walletBalanceResult, profileResult, activeBookingsResult, userAccountResult] =
    await Promise.allSettled([
      getUserWalletBalance(user.id),
      db
        .select()
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, user.id))
        .limit(1),
      db
        .select({
          id: bookings.id,
          agreedPrice: bookings.agreedPrice,
          status: bookings.status,
        })
        .from(bookings)
        .where(
          and(
            eq(bookings.taskerId, user.id),
            inArray(bookings.status, ["confirmed", "in_progress"])
          )
        ),
      db
        .select({
          id: ledgerAccounts.id,
        })
        .from(ledgerAccounts)
        .where(eq(ledgerAccounts.code, userWalletCode))
        .limit(1),
    ]);

  // 1. Available balance from double-entry ledger
  const availableBalance =
    walletBalanceResult.status === "fulfilled"
      ? Number(walletBalanceResult.value?.availableBalanceNaira ?? 0)
      : 0;

  // 2. Profile bank details
  const profileRecord =
    profileResult.status === "fulfilled" ? profileResult.value[0] : undefined;

  const profile = profileRecord as
    | (typeof profileRecord & {
        bankAccountName?: string | null;
        bankName?: string | null;
        bankAccountNumber?: string | null;
      })
    | undefined;

  const savedBank: SavedBank | null = profile?.bankAccountName
    ? {
        bankName: profile.bankName || "Commercial Bank",
        accountNumber: profile.bankAccountNumber || "••••••••••",
        accountName: profile.bankAccountName,
      }
    : null;

  // 3. Pending escrow balance calculation from active bookings
  const activeBookings =
    activeBookingsResult.status === "fulfilled" ? activeBookingsResult.value : [];

  const pendingEscrowTotal = activeBookings.reduce((sum, b) => {
    const rawPrice = Number(b.agreedPrice || 0);
    // 90% is the Tasker portion; 10% platform facilitation fee
    return sum + Math.round(rawPrice * 0.9);
  }, 0);

  // 4. Fetch recent ledger entries if user ledger account is provisioned
  const userAccount =
    userAccountResult.status === "fulfilled" ? userAccountResult.value[0] : undefined;

  let recentTransactions: Array<{
    id: string | number;
    entryType: string;
    amount: string | number;
    currency?: string | null;
    description?: string | null;
    reference?: string | null;
    createdAt: Date | string;
  }> = [];

  if (userAccount?.id) {
    try {
      recentTransactions = await db
        .select({
          id: ledgerEntries.id,
          entryType: ledgerEntries.direction,
          amount: ledgerEntries.amount,
          currency: ledgerEntries.currency,
          description: ledgerEntries.description,
          reference: ledgerEntries.reference,
          createdAt: ledgerEntries.createdAt,
        })
        .from(ledgerEntries)
        .where(eq(ledgerEntries.accountId, userAccount.id))
        .orderBy(desc(ledgerEntries.createdAt))
        .limit(10);
    } catch {
      recentTransactions = [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* ── BREADCRUMB NAVIGATION ── */}
      <nav
        aria-label="Breadcrumbs"
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <Link
          href="/tasker/dashboard"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg py-2 px-1 text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:text-white"
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600 shrink-0" aria-hidden="true" />
        <span
          className="inline-flex min-h-11 items-center gap-1.5 py-2 px-1 font-bold text-slate-900 dark:text-white"
          aria-current="page"
        >
          <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>Earnings &amp; Wallet</span>
        </span>
      </nav>

      {/* ── HEADER WITH ACTIONS ── */}
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-navy-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Earnings &amp; Wallet
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Monitor escrow balances, verify settlement bank accounts, and transfer cleared funds.
          </p>
        </div>

        {/* Withdrawal Modal Trigger */}
        <div className="shrink-0">
          <TaskerPayoutModal
            availableBalance={availableBalance}
            savedBank={savedBank}
          />
        </div>
      </header>

      {/* ── BALANCE METRICS BENTO (SEMANTIC DEFINITION LIST) ── */}
      <section aria-labelledby="wallet-metrics-heading">
        <h2 id="wallet-metrics-heading" className="sr-only">
          Financial Balances and Linked Bank Account
        </h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* 1. Available to Withdraw */}
          <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-xs transition-shadow hover:shadow-md dark:border-emerald-800/60 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              <dt>Available to Withdraw</dt>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                aria-hidden="true"
              >
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <dd className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-emerald-950 dark:text-emerald-100">
              {formatMoney(availableBalance, "NGN")}
            </dd>
            <p className="mt-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              Cleared funds ready for instant NIP bank transfer.
            </p>
          </div>

          {/* 2. Pending Escrow */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-xs transition-shadow hover:shadow-md dark:border-amber-800/60 dark:bg-amber-950/30">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <dt>Held in Escrow</dt>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300"
                aria-hidden="true"
              >
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <dd className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-amber-950 dark:text-amber-100">
              {formatMoney(pendingEscrowTotal, "NGN")}
            </dd>
            <p className="mt-2 text-xs font-medium text-amber-800 dark:text-amber-300">
              Secured from {activeBookings.length} active Lagos task
              {activeBookings.length === 1 ? "" : "s"} in progress.
            </p>
          </div>

          {/* 3. Payout Bank Account */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-navy-800 dark:bg-navy-900">
            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <dt>Settlement Account</dt>
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-400"
                  aria-hidden="true"
                >
                  <Building2 className="h-4 w-4" />
                </div>
              </div>

              {savedBank ? (
                <dd className="mt-3">
                  <div className="truncate text-base font-bold text-slate-900 dark:text-white">
                    {savedBank.bankName}
                  </div>
                  <div className="mt-1 font-mono text-xs font-medium text-slate-600 dark:text-slate-400">
                    {maskAccountNumber(savedBank.accountNumber)}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {savedBank.accountName}
                  </div>
                </dd>
              ) : (
                <dd className="mt-3">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    No Nigerian bank account linked yet.
                  </p>
                </dd>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-navy-800">
              <Link
                href="/settings?tab=payout"
                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-emerald-600 transition-colors hover:text-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                <span>{savedBank ? "Update Bank Details" : "Link Bank Account"}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </dl>
      </section>

      {/* ── ESCROW & SETTLEMENT GUARANTEE CALLOUT ── */}
      <section
        aria-label="Escrow protection policy"
        className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 sm:p-5 dark:border-navy-800 dark:bg-navy-900/50"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400"
              aria-hidden="true"
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Task4Cash 90% Net Payout Guarantee
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Client funds are held in NDPA-compliant escrow accounts. Once your task completion is
                approved, funds clear immediately to your wallet. Bank payouts process within 15–30
                minutes via NIP.
              </p>
            </div>
          </div>

          <Link
            href="/help"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start sm:self-center text-xs font-bold text-slate-700 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400 transition-colors"
          >
            <span>Payout FAQs</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ── TRANSACTION HISTORY (DOUBLE-ENTRY AUDIT TRAIL) ── */}
      <section
        aria-labelledby="transaction-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-navy-800">
          <div className="flex items-center gap-2">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-400"
              aria-hidden="true"
            >
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="transaction-history-heading"
                className="text-sm font-bold text-slate-900 dark:text-white"
              >
                Ledger Transaction History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Immutable double-entry record of task payouts and bank settlements
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-navy-800 dark:text-slate-300">
            Lagos GMT+1
          </span>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-navy-800 dark:text-slate-500 mb-3"
              aria-hidden="true"
            >
              <Receipt className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              No wallet transactions recorded yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              When you complete assigned tasks and clients approve completion, your cleared payouts
              and bank withdrawal history will appear here.
            </p>
            <Link
              href="/tasks"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              Browse Open Tasks
            </Link>
          </div>
        ) : (
          <ul
            role="list"
            aria-label="Recent wallet transactions"
            className="divide-y divide-slate-100 dark:divide-navy-800"
          >
            {recentTransactions.map((tx) => {
              const isCredit = tx.entryType === "credit";
              const formattedDate = new Intl.DateTimeFormat("en-NG", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Africa/Lagos",
              }).format(new Date(tx.createdAt));

              return (
                <li
                  key={tx.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-navy-800/40 rounded-xl px-2 -mx-2"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold ${
                        isCredit
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-700 dark:bg-navy-800 dark:text-slate-300"
                      }`}
                      aria-hidden="true"
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {tx.description || (isCredit ? "Escrow Task Payout" : "Bank Withdrawal")}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <time dateTime={new Date(tx.createdAt).toISOString()}>
                          {formattedDate}
                        </time>
                        <span aria-hidden="true">•</span>
                        <span className="font-mono text-xs">
                          Ref: {tx.reference || `TX-${tx.id}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center pl-12 sm:pl-0">
                    <span
                      className={`font-mono text-sm sm:text-base font-bold ${
                        isCredit
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {formatMoney(Number(tx.amount || 0), tx.currency || "NGN")}
                    </span>
                    <span
                      className={`mt-0.5 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                        isCredit
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300"
                      }`}
                    >
                      {isCredit ? "Completed" : "Settled"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ── HELP FOOTNOTE ── */}
      <footer className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 pt-2 pb-6">
        <div className="flex items-center gap-1.5">
          <HelpCircle className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>Need assistance with an escrow dispute or bank transfer?</span>
        </div>
        <Link
          href="/contact"
          className="inline-flex min-h-11 items-center font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
        >
          Contact Financial Support Desk
        </Link>
      </footer>
    </div>
  );
}

/**
 * 1:1 Matching Zero-CLS Loading Skeleton
 */
function WalletPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading earnings and wallet details"
      className="mx-auto max-w-5xl px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 animate-pulse"
    >
      {/* Breadcrumb Skeleton */}
      <div className="flex items-center gap-2">
        <div className="h-4 w-24 rounded bg-slate-200 dark:bg-navy-800" />
        <div className="h-4 w-4 rounded bg-slate-200 dark:bg-navy-800" />
        <div className="h-4 w-32 rounded bg-slate-200 dark:bg-navy-800" />
      </div>

      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6 dark:border-navy-800">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-200 dark:bg-navy-800" />
        </div>
        <div className="h-11 w-44 rounded-xl bg-slate-200 dark:bg-navy-800" />
      </div>

      {/* 3 Bento Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-36 rounded-2xl border border-slate-200 bg-slate-100 p-5 dark:border-navy-800 dark:bg-navy-900" />
        <div className="h-36 rounded-2xl border border-slate-200 bg-slate-100 p-5 dark:border-navy-800 dark:bg-navy-900" />
        <div className="h-36 rounded-2xl border border-slate-200 bg-slate-100 p-5 dark:border-navy-800 dark:bg-navy-900" />
      </div>

      {/* Escrow Banner Skeleton */}
      <div className="h-20 rounded-2xl border border-slate-200 bg-slate-100 dark:border-navy-800 dark:bg-navy-900" />

      {/* Transaction History Skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-navy-800 dark:bg-navy-900 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-navy-800">
          <div className="h-5 w-48 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="h-5 w-20 rounded bg-slate-200 dark:bg-navy-800" />
        </div>
        <div className="space-y-4 pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-slate-200 dark:bg-navy-800" />
                <div className="space-y-1.5">
                  <div className="h-4 w-40 rounded bg-slate-200 dark:bg-navy-800" />
                  <div className="h-3 w-28 rounded bg-slate-200 dark:bg-navy-800" />
                </div>
              </div>
              <div className="h-6 w-20 rounded bg-slate-200 dark:bg-navy-800" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TaskerWalletPage() {
  return (
    <Suspense fallback={<WalletPageSkeleton />}>
      <WalletContent />
    </Suspense>
  );
}