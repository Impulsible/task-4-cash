// src/app/admin/content/page.tsx
import { requireAdminSession } from "@/modules/admin/guard";
import { FileText, ShieldCheck } from "lucide-react";

export const metadata = { title: "Content & FAQs | TASK 4 CASH Admin" };

export default async function AdminContentPage() {
  await requireAdminSession();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          Platform Content & Trust Guidelines
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage escrow protection notices, tribunal terms, and community policies.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          Standard Lagos Escrow Notice (Active)
        </h2>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed rounded-xl bg-slate-50 p-4 dark:bg-slate-800/40">
          &ldquo;Payment must be made into Task4Cash escrow before direct phone or chat details are unlocked. Both the hiring client and the tasker must indicate work is complete for funds to disburse. A 10% platform fee is retained on dual confirmation.&rdquo;
        </p>
      </div>
    </div>
  );
}