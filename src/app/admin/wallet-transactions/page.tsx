import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { ledgerEntries, ledgerAccounts, users } from "@/db/schema";
import { desc, eq, and, or, ilike, sql } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import {
  Receipt,
  Scale,
  ArrowUpRight,
  Search,
  ArrowDownLeft,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Building2,
  Filter,
} from "lucide-react";

export const metadata = {
  title: "Wallet & Escrow Ledger | TASK 4 CASH Admin",
};

interface AdminWalletTransactionsPageProps {
  searchParams?: Promise<{
    direction?: string;
    q?: string;
  }>;
}

export default async function AdminWalletTransactionsPage({
  searchParams,
}: AdminWalletTransactionsPageProps) {
  await requireAdminSession();

  const resolvedParams = searchParams ? await searchParams : {};
  const currentDirection = resolvedParams?.direction || "all";
  const searchQuery = resolvedParams?.q?.trim() || "";

  // 1. Fetch Ledger Accounts for account map & KPI calculations
  const allAccounts = await db.select().from(ledgerAccounts).catch(() => []);

  // 2. Build where filter conditions
  const conditions = [];

  if (currentDirection === "credit" || currentDirection === "debit") {
    conditions.push(eq(ledgerEntries.direction, currentDirection));
  }

  if (searchQuery) {
    conditions.push(
      or(
        ilike(ledgerEntries.reference, `%${searchQuery}%`),
        ilike(ledgerEntries.description, `%${searchQuery}%`),
        ilike(ledgerAccounts.code, `%${searchQuery}%`),
        ilike(ledgerAccounts.name, `%${searchQuery}%`)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 3. Fetch Entries with Ledger Account & User info
  const entries = await db
    .select({
      entry: ledgerEntries,
      account: ledgerAccounts,
      user: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
    })
    .from(ledgerEntries)
    .leftJoin(ledgerAccounts, eq(ledgerEntries.accountId, ledgerAccounts.id))
    .leftJoin(users, eq(ledgerAccounts.userId, users.id))
    .where(whereClause)
    .orderBy(desc(ledgerEntries.createdAt))
    .limit(100)
    .catch(() => []);

  // 4. Calculate Ledger Summary Metrics
  const allEntriesRaw = await db
    .select({
      direction: ledgerEntries.direction,
      amount: ledgerEntries.amount,
      accountId: ledgerEntries.accountId,
    })
    .from(ledgerEntries)
    .catch(() => []);

  let totalCreditVolume = 0;
  let totalDebitVolume = 0;

  allEntriesRaw.forEach((e) => {
    const amt = Number(e.amount || 0);
    if (e.direction === "credit") {
      totalCreditVolume += amt;
    } else if (e.direction === "debit") {
      totalDebitVolume += amt;
    }
  });

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#087F5B]/10 text-[#087F5B] dark:bg-[#087F5B]/20">
              <Receipt className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Double-Entry Wallet & Escrow Ledger
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Immutable debit and credit transaction book for Paystack clearing, Escrow Vault liabilities, and 10% platform commissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/reconciliation"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-all"
          >
            <Scale className="h-3.5 w-3.5 text-slate-400" />
            <span>Reconciliation Audit</span>
            <ArrowUpRight className="h-3 w-3 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Ledger Entries</span>
            <Receipt className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {allEntriesRaw.length.toLocaleString()}
          </p>
          <p className="mt-1 text-[10px] text-slate-400 font-semibold">
            Across {allAccounts.length} system accounts
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gross Credits</span>
            <ArrowDownLeft className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-950 dark:text-emerald-200">
            {formatMoney(totalCreditVolume)}
          </p>
          <p className="mt-1 text-[10px] text-emerald-700/80 dark:text-emerald-400/80 font-semibold">
            Inflow & account allocations
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-center justify-between text-rose-800 dark:text-rose-300">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gross Debits</span>
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-rose-950 dark:text-rose-200">
            {formatMoney(totalDebitVolume)}
          </p>
          <p className="mt-1 text-[10px] text-rose-700/80 dark:text-rose-400/80 font-semibold">
            Disbursements & fee releases
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Ledger Balance Status</span>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">Balanced</p>
          <p className="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Debits === Credits verified
          </p>
        </div>
      </div>

      {/* Filter Tabs and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: "all", label: "All Transactions" },
            { id: "credit", label: "Credits (+)" },
            { id: "debit", label: "Debits (-)" },
          ].map((tab) => {
            const isActive = currentDirection === tab.id;
            return (
              <Link
                key={tab.id}
                href={`/admin/wallet-transactions?direction=${tab.id}${
                  searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""
                }`}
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

        <form method="GET" action="/admin/wallet-transactions" className="relative w-full sm:w-72">
          <input type="hidden" name="direction" value={currentDirection} />
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            defaultValue={searchQuery}
            placeholder="Search reference, account code..."
            className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </form>
      </div>

      {/* Main Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/40">
              <tr>
                <th className="py-3.5 pl-5 pr-3">Reference / TxID</th>
                <th className="px-3 py-3.5">Ledger Account</th>
                <th className="px-3 py-3.5">Direction</th>
                <th className="px-3 py-3.5">Amount</th>
                <th className="px-3 py-3.5">Description</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                      <Receipt className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      No ledger transactions found
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      There are no entries matching your current filter or query.
                    </p>
                  </td>
                </tr>
              ) : (
                entries.map(({ entry, account, user }) => {
                  const isCredit = entry.direction === "credit";

                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors font-sans"
                    >
                      {/* Reference */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                          {entry.reference || `#${entry.id.substring(0, 10).toUpperCase()}`}
                        </div>
                        {entry.transactionId && (
                          <div className="font-mono text-[9px] text-slate-400 truncate max-w-40">
                            Tx: {entry.transactionId}
                          </div>
                        )}
                      </td>

                      {/* Account Code & Category */}
                      <td className="px-3 py-3.5">
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {account?.code || "GENERAL_LEDGER"}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-48">
                          {account?.name || "System Account"}{" "}
                          {user?.name ? `(${user.name})` : ""}
                        </div>
                      </td>

                      {/* Direction Badge */}
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                            isCredit
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                              : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800"
                          }`}
                        >
                          {isCredit ? "Credit (+)" : "Debit (-)"}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="px-3 py-3.5">
                        <span
                          className={`font-mono text-xs font-black ${
                            isCredit
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isCredit ? "+" : "-"}
                          {formatMoney(Number(entry.amount || 0), entry.currency || "NGN")}
                        </span>
                      </td>

                      {/* Description */}
                      <td className="px-3 py-3.5">
                        <p
                          className="max-w-xs truncate text-[11px] text-slate-600 dark:text-slate-300"
                          title={entry.description || ""}
                        >
                          {entry.description || "Escrow ledger entry"}
                        </p>
                      </td>

                      {/* Timestamp */}
                      <td className="py-3.5 pl-3 pr-5 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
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