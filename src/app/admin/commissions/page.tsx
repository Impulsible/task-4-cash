// src/app/(admin)/admin/commissions/page.tsx
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { ledgerAccounts, ledgerEntries } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  CODE_PLATFORM_REVENUE,
  CODE_ESCROW_LIABILITY,
  CODE_PAYSTACK_ASSET,
  CODE_FLUTTERWAVE_ASSET,
  getAccountBalance,
} from "@/modules/ledger/service";
import { formatMoney } from "@/lib/payments/money";
import { AdminCommissionPayoutModal } from "@/components/admin/admin-commission-payout-modal";
import {
  Landmark,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
  Wallet,
  Calendar,
  Layers,
  Banknote,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Platform Commission & Escrow Treasury | Admin Dashboard",
  description:
    "Manage 10% platform revenue commissions, escrow liabilities, and gateway bank disbursements.",
};

export default async function AdminCommissionPage() {
  const session = await auth();
  const user = session?.user;

  if (!user || !user.roles?.includes("admin")) {
    redirect("/sign-in");
  }

  // 1. Fetch Key System Balances
  const [
    commissionBalance,
    escrowVaultBalance,
    paystackAssetBalance,
    flutterwaveAssetBalance,
  ] = await Promise.all([
    getAccountBalance(CODE_PLATFORM_REVENUE),
    getAccountBalance(CODE_ESCROW_LIABILITY),
    getAccountBalance(CODE_PAYSTACK_ASSET),
    getAccountBalance(CODE_FLUTTERWAVE_ASSET),
  ]);

  // 2. Fetch Platform Commission Account ID
  const [platformAccount] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, CODE_PLATFORM_REVENUE))
    .limit(1);

  let commissionEntries: any[] = [];
  let lifetimeCommissionEarned = 0;
  let lifetimeCommissionWithdrawn = 0;

  if (platformAccount) {
    const entries = await db
      .select({
        id: ledgerEntries.id,
        direction: ledgerEntries.direction,
        amount: ledgerEntries.amount,
        reference: ledgerEntries.reference,
        description: ledgerEntries.description,
        createdAt: ledgerEntries.createdAt,
        transactionId: ledgerEntries.transactionId,
      })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.accountId, platformAccount.id))
      .orderBy(desc(ledgerEntries.createdAt))
      .limit(50);

    commissionEntries = entries;

    for (const entry of entries) {
      if (entry.direction === "credit") {
        lifetimeCommissionEarned += entry.amount;
      } else if (entry.direction === "debit") {
        lifetimeCommissionWithdrawn += entry.amount;
      }
    }
  }

  const totalGatewayLiquidity = paystackAssetBalance + flutterwaveAssetBalance;

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 dark:bg-slate-950 sm:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Top Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Treasury & Revenue Engine
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Platform Commission Revenue
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Real-time audit of the 10% platform commission split, escrow
              liabilities, and admin bank disbursements.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <AdminCommissionPayoutModal
              availableCommission={commissionBalance}
            />
          </div>
        </div>

        {/* Treasury Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Available Commission Revenue */}
          <div className="relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-linear-to-br from-emerald-500 to-emerald-700 p-6 text-white shadow-lg dark:border-emerald-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                Available Commission
              </span>
              <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-xs">
                <Landmark className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="mt-4">
              <p className="font-mono text-3xl font-black">
                {formatMoney(commissionBalance, "NGN")}
              </p>
              <p className="mt-1 text-xs text-emerald-100">
                10% platform revenue ready for withdrawal
              </p>
            </div>
          </div>

          {/* Card 2: Escrow Locked Vault Liability */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Escrow Vault Locked
              </span>
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                <Lock className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="font-mono text-2xl font-black text-slate-900 dark:text-white">
                {formatMoney(escrowVaultBalance, "NGN")}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Active booking deposits awaiting release
              </p>
            </div>
          </div>

          {/* Card 3: Total Lifetime Commission Earned */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Lifetime Revenue Split
              </span>
              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="font-mono text-2xl font-black text-slate-900 dark:text-white">
                {formatMoney(lifetimeCommissionEarned, "NGN")}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Total 10% splits collected across all completed tasks
              </p>
            </div>
          </div>

          {/* Card 4: Gateway Asset Liquidity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Gateway Liquidity
              </span>
              <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400">
                <Banknote className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="font-mono text-2xl font-black text-slate-900 dark:text-white">
                {formatMoney(totalGatewayLiquidity, "NGN")}
              </p>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Paystack: {formatMoney(paystackAssetBalance, "NGN")}
                </span>
                <span>•</span>
                <span>FW: {formatMoney(flutterwaveAssetBalance, "NGN")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Double-Entry Ledger Breakdown & Payout Log */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 p-6 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#087F5B] dark:bg-emerald-950/40 dark:text-emerald-400">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Commission Ledger & Disbursements
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Double-entry entries recorded in{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {CODE_PLATFORM_REVENUE}
                  </code>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                {commissionEntries.length} Transactions
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            {commissionEntries.length === 0 ? (
              <div className="p-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                  <Wallet className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  No Commission Transactions Yet
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  When clients approve completed jobs, the 10% platform
                  commission is automatically credited here.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                    <th className="px-6 py-3.5">Type & Direction</th>
                    <th className="px-6 py-3.5">Description</th>
                    <th className="px-6 py-3.5">Reference</th>
                    <th className="px-6 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {commissionEntries.map((tx) => {
                    const isCredit = tx.direction === "credit";
                    return (
                      <tr
                        key={tx.id}
                        className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
                      >
                        <td className="px-6 py-4 font-semibold">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              isCredit
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                            }`}
                          >
                            {isCredit ? (
                              <>
                                <ArrowDownLeft className="h-3.5 w-3.5" />
                                <span>Commission Credit (+10%)</span>
                              </>
                            ) : (
                              <>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                                <span>Admin Withdrawal</span>
                              </>
                            )}
                          </span>
                        </td>

                        <td className="px-6 py-4 font-medium text-slate-800 dark:text-slate-200">
                          {tx.description || "Platform Revenue Transfer"}
                        </td>

                        <td className="px-6 py-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {tx.reference || "N/A"}
                        </td>

                        <td
                          className={`px-6 py-4 text-right font-mono text-sm font-bold ${
                            isCredit
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isCredit ? "+" : "-"}
                          {formatMoney(tx.amount, "NGN")}
                        </td>

                        <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>
                              {new Date(tx.createdAt).toLocaleDateString(
                                "en-NG",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
