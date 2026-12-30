import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getSystemReconciliationReport } from "@/modules/admin/reconciliation";
import { formatMoney } from "@/lib/payments/money";
import { db } from "@/db";
import { reconciliations, reconciliationItems, ledgerEntries } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import {
  Scale,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  RefreshCw,
  Building2,
  ShieldCheck,
} from "lucide-react";

export const metadata = {
  title: "Ledger Financial Reconciliation | TASK 4 CASH Admin",
};

export default async function AdminReconciliationPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/login?callbackUrl=/admin/reconciliation");
  }

  const report = await getSystemReconciliationReport();

  // Fetch recent reconciliation batches
  const batches = await db
    .select()
    .from(reconciliations)
    .orderBy(desc(reconciliations.createdAt))
    .limit(10);

  // Fetch open reconciliation exceptions
  const openExceptions = await db
    .select()
    .from(reconciliationItems)
    .where(eq(reconciliationItems.status, "open"))
    .limit(10);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Command Center</span>
        </Link>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Double-Entry Financial Reconciliation
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Audit clearing accounts against escrow vaults, wallet obligations, and platform revenue.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                report.isBalanced
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
              }`}
            >
              {report.isBalanced ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Books Balanced (0.00 Discrepancy)</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
                  <span>Variance Detected: {formatMoney(report.discrepancyNaira, "NGN")}</span>
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* The 4 Core Ledger Buckets */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            1. Gateway Clearing Assets
          </span>
          <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">
            {formatMoney(report.gatewayClearingTotal, "NGN")}
          </p>
          <span className="text-[10px] text-slate-400">Paystack + Flutterwave</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            2. Escrow Vault Liabilities
          </span>
          <p className="mt-2 text-xl font-black text-[#087F5B] dark:text-emerald-400">
            {formatMoney(report.escrowVaultLiability, "NGN")}
          </p>
          <span className="text-[10px] text-slate-400">Active Task Deposits</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            3. User Wallet Obligations
          </span>
          <p className="mt-2 text-xl font-black text-indigo-600 dark:text-indigo-400">
            {formatMoney(report.userWalletsLiability, "NGN")}
          </p>
          <span className="text-[10px] text-slate-400">Available to Withdraw</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            4. Retained Platform Rev.
          </span>
          <p className="mt-2 text-xl font-black text-emerald-600 dark:text-emerald-400">
            {formatMoney(report.platformRevenueTotal, "NGN")}
          </p>
          <span className="text-[10px] text-slate-400">10% Completed Commissions</span>
        </div>
      </div>

      {/* Accounting Formula Equation Card */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
          <div className="font-mono">
            <strong>Formula:</strong> Assets (Clearing) = Liabilities (Escrow + Wallets) + Revenue (Platform)
          </div>
          <div className="font-mono font-bold text-slate-700 dark:text-slate-300">
            ₦{report.gatewayClearingTotal.toLocaleString()} = ₦
            {(report.escrowVaultLiability + report.userWalletsLiability + report.platformRevenueTotal).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Open Settlement Discrepancies (If Any) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Unresolved Settlement Exceptions ({openExceptions.length})
          </h2>
          <span className="text-xs text-slate-400">Gateway mismatch monitoring</span>
        </div>

        {openExceptions.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No unresolved exceptions. All gateway statements reconcile cleanly with internal orders.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {openExceptions.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white uppercase text-[10px]">
                    {item.type}
                  </span>
                  <p className="font-mono text-slate-400 text-[11px]">
                    Internal Ref: {item.internalReference || "N/A"} • Provider Ref: {item.providerReference}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-red-600 font-bold">
                    Diff: ₦{((Number(item.providerAmount || 0) - Number(item.internalAmount || 0)) / 100).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}