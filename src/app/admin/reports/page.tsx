// src/app/admin/reports/page.tsx
import { requireAdminSession } from "@/modules/admin/guard";
import { formatMoney } from "@/lib/payments/money";
import { FileText, Download } from "lucide-react";

export const metadata = { title: "Accounting Reports | TASK 4 CASH Admin" };

export default async function AdminReportsPage() {
  await requireAdminSession();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          Monthly Accounting & Reconciliation Reports
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Export double-entry balance sheets, 10% commission summaries, and withholding tax records.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Lagos Escrow & Commission Summary (2025)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Includes gross GMV, completed settlements, refunds, and retained commissions.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#066347] transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
}