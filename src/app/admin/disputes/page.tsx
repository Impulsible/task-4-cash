// src/app/admin/disputes/page.tsx
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { disputes, bookings, tasks } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { resolveDisputeAction } from "@/modules/disputes/actions";
import { formatMoney } from "@/lib/payments/money";
import { ShieldAlert, CheckCircle2, RotateCcw } from "lucide-react";

export const metadata = {
  title: "Disputes Tribunal | TASK 4 CASH Admin",
};

export default async function AdminDisputesPage() {
  await requireAdminSession();

  const allDisputes = await db
    .select({
      dispute: disputes,
      booking: bookings,
      task: tasks,
    })
    .from(disputes)
    .leftJoin(bookings, eq(disputes.bookingId, bookings.id))
    .leftJoin(tasks, eq(bookings.taskId, tasks.id))
    .orderBy(desc(disputes.createdAt));

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          Escrow Dispute Tribunal
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review evidence, freeze/unfreeze escrow, and enforce binding settlements.
        </p>
      </div>

      {allDisputes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900">
          No dispute cases recorded on the platform.
        </div>
      ) : (
        <div className="space-y-4">
          {allDisputes.map(({ dispute, booking, task }) => {
            const isResolved =
              dispute.status.startsWith("resolved") ||
              dispute.status === "closed";
            const agreedPrice = Number(booking?.agreedPrice || 0);

            return (
              <div
                key={dispute.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <ShieldAlert
                      className={`h-4 w-4 ${isResolved ? "text-slate-400" : "text-rose-500"}`}
                    />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      Case #{dispute.id.slice(0, 8)} •{" "}
                      {dispute.category.replace(/_/g, " ")}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                      isResolved
                        ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                    }`}
                  >
                    {dispute.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      Task
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {task?.title || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      Vault Held
                    </span>
                    <span className="font-black text-amber-600 dark:text-amber-400">
                      {formatMoney(agreedPrice, booking?.currency || "NGN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      Date Raised
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {new Date(dispute.createdAt).toLocaleDateString("en-NG")}
                    </span>
                  </div>
                </div>

                {/* Evidence & Description */}
                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800/40 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {dispute.description}
                </div>

                {/* Tribunal Action Form (If not yet resolved) */}
                {!isResolved && (
                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800 flex flex-wrap items-center gap-2">
                    {/* Option 1: 100% Client Refund */}
                    <form
                      action={async () => {
                        "use server";
                        await resolveDisputeAction({
                          disputeId: dispute.id,
                          resolutionType: "client_refund",
                          adminNotes: "100% refund ruled by tribunal.",
                        });
                      }}
                    >
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 transition cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Rule 100% Client Refund</span>
                      </button>
                    </form>

                    {/* Option 2: 90/10 Tasker Settlement */}
                    <form
                      action={async () => {
                        "use server";
                        await resolveDisputeAction({
                          disputeId: dispute.id,
                          resolutionType: "tasker_payout",
                          adminNotes:
                            "Work verified complete. 90/10 payout released to Tasker.",
                        });
                      }}
                    >
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F5B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#066347] transition shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Rule Tasker Payout (90%)</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}