// src/app/admin/disputes/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { disputes, bookings, tasks, users, taskerProfiles } from "@/db/schema";
import { eq, aliasedTable } from "drizzle-orm";
import { resolveDisputeAction } from "@/modules/disputes/actions";
import { formatMoney } from "@/lib/payments/money";
import {
  ArrowLeft,
  ShieldAlert,
  Scale,
  CheckCircle2,
  RotateCcw,
  User,
  Briefcase,
  Calendar,
  ExternalLink,
  ShieldCheck,
  Lock,
} from "lucide-react";

export const metadata = {
  title: "Dispute Tribunal Case Review | TASK 4 CASH Admin",
};

interface AdminDisputeDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminDisputeDetailsPage({
  params,
}: AdminDisputeDetailsPageProps) {
  await requireAdminSession();
  const { id: disputeId } = await params;

  const customerUser = aliasedTable(users, "customer_user");
  const taskerUser = aliasedTable(users, "tasker_user");
  const raisedByUser = aliasedTable(users, "raised_by_user");

  // Fetch dispute with booking, task, customer, tasker profile and claimant
  const [disputeData] = await db
    .select({
      dispute: disputes,
      booking: bookings,
      task: tasks,
      customer: {
        id: customerUser.id,
        name: customerUser.name,
        email: customerUser.email,
        phone: customerUser.phone,
      },
      tasker: {
        id: taskerUser.id,
        name: taskerUser.name,
        email: taskerUser.email,
        phone: taskerUser.phone,
      },
      taskerProfile: taskerProfiles,
      raisedBy: {
        id: raisedByUser.id,
        name: raisedByUser.name,
        email: raisedByUser.email,
      },
    })
    .from(disputes)
    .leftJoin(bookings, eq(disputes.bookingId, bookings.id))
    .leftJoin(tasks, eq(bookings.taskId, tasks.id))
    .leftJoin(customerUser, eq(bookings.customerId, customerUser.id))
    .leftJoin(taskerUser, eq(bookings.taskerId, taskerUser.id))
    .leftJoin(taskerProfiles, eq(bookings.taskerId, taskerProfiles.userId))
    .leftJoin(raisedByUser, eq(disputes.raisedBy, raisedByUser.id))
    .where(eq(disputes.id, disputeId))
    .limit(1)
    .catch(() => []);

  if (!disputeData || !disputeData.dispute) {
    notFound();
  }

  const { dispute, booking, task, customer, tasker, taskerProfile, raisedBy } =
    disputeData;

  const isResolved =
    dispute.status.startsWith("resolved") || dispute.status === "closed";

  const agreedPrice = Number(booking?.agreedPrice || 0);
  const taskerShare = agreedPrice * 0.9; // 90% net payout
  const platformFee = agreedPrice * 0.1; // 10% platform commission

  const isClaimantCustomer = raisedBy?.id === customer?.id;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/admin/disputes"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#087F5B] dark:text-slate-400 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dispute Tribunal</span>
          </Link>
          <div className="flex items-center gap-2.5 pt-1">
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Case #{dispute.id.slice(0, 8)}
            </h1>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                isResolved
                  ? "bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400"
              }`}
            >
              {dispute.status.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        {booking?.id && (
          <div className="flex items-center gap-2">
            <Link
              href={`/bookings/${booking.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition"
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Workspace</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </Link>
            {task?.id && (
              <Link
                href={`/admin/tasks/${task.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#066347] transition"
              >
                <span>Task File</span>
                <ExternalLink className="h-3 w-3 opacity-80" />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Escrow Vault & Financial Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
            <Lock className="h-4 w-4" />
            <span className="text-[10px] font-black uppercase tracking-wider">
              Escrow Vault Held
            </span>
          </div>
          <p className="mt-2 text-xl font-black text-amber-700 dark:text-amber-300 font-mono">
            {formatMoney(agreedPrice, booking?.currency || "NGN")}
          </p>
          <span className="text-[10px] text-amber-600 dark:text-amber-500 font-medium">
            Locked pending resolution
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
            90% Tasker Share
          </span>
          <p className="mt-2 text-xl font-black text-slate-900 dark:text-white font-mono">
            {formatMoney(taskerShare, booking?.currency || "NGN")}
          </p>
          <span className="text-[10px] text-slate-500 font-medium">
            Net disbursement if ruled
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
            10% Platform Fee
          </span>
          <p className="mt-2 text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {formatMoney(platformFee, booking?.currency || "NGN")}
          </p>
          <span className="text-[10px] text-slate-500 font-medium">
            Task4Cash yield
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
            Dispute Category
          </span>
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white capitalize">
            {dispute.category.replace(/_/g, " ")}
          </p>
          <span className="text-[10px] text-slate-500 font-medium flex items-center gap-1 mt-1">
            <Calendar className="h-3 w-3" />
            {new Date(dispute.createdAt).toLocaleDateString("en-NG")}
          </span>
        </div>
      </div>

      {/* Parties Involved: Claimant, Customer & Tasker */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Customer / Client Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-slate-400" />
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Customer (Client)
              </h2>
            </div>
            {isClaimantCustomer && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                Claimant
              </span>
            )}
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Full Name:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {customer?.name || "Client"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {customer?.email || "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Phone:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {customer?.phone || "Not provided"}
              </span>
            </div>
          </div>
        </div>

        {/* Tasker Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#087F5B]" />
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Assigned Tasker
              </h2>
            </div>
            {!isClaimantCustomer && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                Claimant
              </span>
            )}
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Full Name:</span>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900 dark:text-white">
                  {tasker?.name || "Tasker"}
                </span>
                {taskerProfile?.isVerified && (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#087F5B]" />
                )}
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {tasker?.email || "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Phone:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {tasker?.phone || "Not provided"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Task & Dispute Evidence Details */}
      <div className="space-y-4">
        {/* Task Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Task Context
          </h2>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              {task?.title || "Task Specification Unavailable"}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {task?.description}
            </p>
          </div>
        </div>

        {/* Dispute Statement */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-500" />
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
              Dispute Statement
            </h2>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-700 dark:bg-slate-800/40 dark:text-slate-300 leading-relaxed whitespace-pre-line border border-slate-100 dark:border-slate-800">
            {dispute.description || "No detailed statement provided."}
          </div>
        </div>
      </div>

      {/* Tribunal Binding Arbitration Action Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <Scale className="h-5 w-5 text-[#087F5B]" />
          <div>
            <h2 className="text-sm font-black text-slate-900 dark:text-white">
              Official Tribunal Ruling
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Admin rulings immediately disburse or refund held escrow vault capital.
            </p>
          </div>
        </div>

        {isResolved ? (
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <CheckCircle2 className="h-4 w-4 text-[#087F5B]" />
              <span>
                Case Ruled:{" "}
                <span className="capitalize">
                  {dispute.resolution?.replace(/_/g, " ") || dispute.status}
                </span>
              </span>
            </div>
            {dispute.resolutionNotes && (
              <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                &ldquo;{dispute.resolutionNotes}&rdquo;
              </p>
            )}
            {dispute.resolvedAt && (
              <span className="text-[10px] text-slate-400 block">
                Settled on {new Date(dispute.resolvedAt).toLocaleString("en-NG")}
              </span>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Action 1: 100% Client Refund */}
            <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4 dark:border-rose-950 dark:bg-rose-950/20 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-black text-rose-800 dark:text-rose-300 block">
                  Rule 100% Customer Refund
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-tight">
                  Cancels booking and unlocks full escrow amount (
                  {formatMoney(agreedPrice)}) back to the customer&apos;s wallet.
                </p>
              </div>

              <form
                action={async (formData: FormData) => {
                  "use server";
                  const notes =
                    (formData.get("notes") as string) ||
                    "100% refund ruled by Task4Cash tribunal.";
                  await resolveDisputeAction({
                    disputeId: dispute.id,
                    resolutionType: "client_refund",
                    adminNotes: notes,
                  });
                }}
              >
                <input
                  type="text"
                  name="notes"
                  placeholder="Arbitration notes / reason..."
                  className="mb-3 w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-400 dark:border-rose-900 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Enforce Full Client Refund</span>
                </button>
              </form>
            </div>

            {/* Action 2: 90/10 Tasker Settlement */}
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 dark:border-emerald-950 dark:bg-emerald-950/20 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-black text-emerald-800 dark:text-emerald-300 block">
                  Rule Tasker Payout (90% Net Take)
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-tight">
                  Settles work as delivered. Releases {formatMoney(taskerShare)}{" "}
                  to Tasker wallet and retains {formatMoney(platformFee)} platform fee.
                </p>
              </div>

              <form
                action={async (formData: FormData) => {
                  "use server";
                  const notes =
                    (formData.get("notes") as string) ||
                    "Task verified complete by Task4Cash tribunal. 90/10 released.";
                  await resolveDisputeAction({
                    disputeId: dispute.id,
                    resolutionType: "tasker_payout",
                    adminNotes: notes,
                  });
                }}
              >
                <input
                  type="text"
                  name="notes"
                  placeholder="Arbitration notes / reason..."
                  className="mb-3 w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 dark:border-emerald-900 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#066347] transition shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Enforce Tasker Payout ({formatMoney(taskerShare)})</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}