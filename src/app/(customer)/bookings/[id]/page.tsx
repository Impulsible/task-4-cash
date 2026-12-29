import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getBookingDetail } from "@/modules/bookings/service";
import { formatMoney } from "@/lib/payments/money";
import { CancelBookingButton } from "@/components/shared/cancel-booking-button";
import {
  ShieldCheck,
  Calendar,
  Phone,
  CheckCircle2,
  ArrowLeft,
  Lock,
  Wallet,
  BadgeCheck,
  AlertTriangle,
  ChevronRight,
  Shield,
  Info,
} from "lucide-react";

export const metadata = {
  title: "Booking Workspace | TASK 4 CASH Lagos",
  description:
    "Manage booking timeline, fund escrow, and communicate with your assigned tasker.",
};

interface BookingPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_MAP: Record<
  string,
  { label: string; badge: string; step: number; description: string }
> = {
  awaiting_payment: {
    label: "Awaiting Escrow Deposit",
    badge:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    step: 1,
    description:
      "Deposit agreed funds into escrow so the tasker can begin work safely.",
  },
  confirmed: {
    label: "Escrow Funded & Secured",
    badge:
      "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    step: 2,
    description:
      "Funds are securely locked in escrow. Tasker is authorized to commence work.",
  },
  in_progress: {
    label: "Work in Progress",
    badge:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    step: 2,
    description:
      "Tasker is currently on the job. Track milestones and communicate directly.",
  },
  completed: {
    label: "Completed & Paid",
    badge:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800",
    step: 3,
    description:
      "Escrow funds released to the tasker. Job closed successfully.",
  },
  cancelled: {
    label: "Cancelled",
    badge:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    step: 0,
    description: "This booking has been cancelled.",
  },
  disputed: {
    label: "Dispute in Review",
    badge:
      "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    step: 2,
    description: "Mediation team is resolving this booking within 48 hours.",
  },
};

async function BookingContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !user.id) redirect("/login");

  const booking = await getBookingDetail(id);
  if (!booking) notFound();

  const isClient = booking.customerId === user.id;
  const isTasker = booking.taskerId === user.id;

  if (!isClient && !isTasker) {
    notFound();
  }

  const currentStatus = STATUS_MAP[booking.status] ?? {
    label: booking.status.replace(/_/g, " "),
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    step: 1,
    description: "",
  };

  const currency = booking.currency || "NGN";
  const rawAgreedPrice = Math.max(0, Number(booking.agreedPrice || 0));

  // 10% Platform Escrow Fee Calculation & 90% Net Tasker Payout
  const ESCROW_FEE_RATE = 0.10;
  const escrowFeeAmount = Math.round(rawAgreedPrice * ESCROW_FEE_RATE);
  const netTaskerPayout = Math.max(0, rawAgreedPrice - escrowFeeAmount);

  const formattedAgreedPrice = formatMoney(rawAgreedPrice, currency);
  const formattedEscrowFee = formatMoney(escrowFeeAmount, currency);
  const formattedNetPayout = formatMoney(netTaskerPayout, currency);

  const scheduledDateFormatted = booking.scheduledDate
    ? new Intl.DateTimeFormat("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Lagos",
      }).format(new Date(booking.scheduledDate))
    : "Flexible schedule";

  // Counterpart display profile
  const counterpartName = isClient
    ? booking.tasker?.name || "Assigned Tasker"
    : booking.customerName || "Client";

  const counterpartImage = isClient ? booking.tasker?.image : null;
  const counterpartPhone = isClient ? booking.tasker?.phone : null;
  const counterpartInitial = (counterpartName.charAt(0) || "C").toUpperCase();

  // Escrow Lifecycle States
  const isEscrowFunded = ["confirmed", "in_progress", "completed"].includes(
    booking.status,
  );
  const isWorkCompleted = booking.status === "completed";

  const lifecycleSteps = [
    {
      step: 1,
      title: "1. Deposit",
      desc: isEscrowFunded ? "Escrow funded" : "Deposit pending",
      isPassed: isEscrowFunded,
      isCurrent: booking.status === "awaiting_payment",
    },
    {
      step: 2,
      title: "2. Work",
      desc: isWorkCompleted ? "Work finished" : "Tasker executes",
      isPassed: isWorkCompleted,
      isCurrent: ["confirmed", "in_progress"].includes(booking.status),
    },
    {
      step: 3,
      title: "3. Release",
      desc: isWorkCompleted ? "Payout released" : "Inspect & payout",
      isPassed: isWorkCompleted,
      isCurrent: booking.status === "completed",
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── BREADCRUMB & HEADER ── */}
      <div>
        <Link
          href={isClient ? "/dashboard" : "/tasker/dashboard"}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            Back to {isClient ? "Client Dashboard" : "Tasker Dashboard"}
          </span>
        </Link>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                BOOKING #{booking.id.slice(0, 8).toUpperCase()}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${currentStatus.badge}`}
              >
                {currentStatus.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                10% Escrow Protected
              </span>
            </div>
            <h1 className="mt-1.5 text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {booking.taskTitle ?? "Task Booking"}
            </h1>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/60 p-3 sm:text-right dark:border-emerald-800/40 dark:bg-emerald-950/20">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              {isTasker ? "Your Net Payout (90%)" : "Agreed Contract Price"}
            </span>
            <span className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400">
              {isTasker ? formattedNetPayout : formattedAgreedPrice}
            </span>
            <span className="block text-[10px] text-emerald-700/80 dark:text-emerald-400/80 font-medium">
              {isTasker
                ? `Contract: ${formattedAgreedPrice} (-10% Escrow Fee: ${formattedEscrowFee})`
                : `10% Escrow Fee: ${formattedEscrowFee} | Tasker Net: ${formattedNetPayout}`}
            </span>
          </div>
        </div>
      </div>

      {/* ── ESCROW LIFECYCLE PROGRESS BAR ── */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Escrow Security Progress
          </h2>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
            <Shield className="h-3.5 w-3.5" />
            100% Money-Back Guarantee
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {lifecycleSteps.map((s) => (
            <div key={s.step} className="space-y-1.5">
              <div
                className={`h-2 rounded-full transition-all ${
                  s.isPassed
                    ? "bg-[#087F5B]"
                    : s.isCurrent && booking.status === "awaiting_payment"
                    ? "bg-amber-400 animate-pulse"
                    : s.isCurrent
                    ? "bg-indigo-500"
                    : "bg-slate-100 dark:bg-slate-800"
                }`}
              />
              <div className="flex flex-col">
                <span
                  className={`text-xs font-bold ${
                    s.isPassed
                      ? "text-[#087F5B] dark:text-emerald-400"
                      : s.isCurrent && booking.status === "awaiting_payment"
                      ? "text-amber-700 dark:text-amber-400"
                      : s.isCurrent
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-slate-400 dark:text-slate-600"
                  }`}
                >
                  {s.title}
                </span>
                <span className="hidden sm:inline text-[10px] text-slate-400">
                  {s.desc}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── MAIN WORKSPACE GRID ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column (8 cols): Action Cards, Scope, and Status */}
        <div className="space-y-6 lg:col-span-8 min-w-0">
          {/* Action Card: Awaiting Escrow Deposit */}
          {booking.status === "awaiting_payment" && (
            <div className="space-y-4">
              {/* Tasker Protection Alert */}
              {isTasker && (
                <div className="rounded-2xl border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-5 shadow-xs">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">
                        Payment Notice: Do Not Start Work Yet
                      </p>
                      <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                        The client accepted your quote of{" "}
                        <strong>{formattedAgreedPrice}</strong> (Net Payout:{" "}
                        <strong>{formattedNetPayout}</strong> after 10% escrow fee deduction), but{" "}
                        <strong>escrow deposit has not been funded yet</strong>.
                        For your financial protection, do not travel to the
                        site, purchase materials, or commence work until you
                        receive confirmation that escrow funds are secured.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Client Deposit Action with 10% Escrow Fee Breakdown */}
              {isClient && (
                <div className="rounded-2xl border border-amber-300 dark:border-amber-800/80 bg-linear-to-r from-amber-50 via-white to-amber-50/30 dark:from-amber-950/40 dark:via-slate-900 dark:to-amber-950/20 p-5 sm:p-6 shadow-xs">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
                      <Lock className="h-6 w-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200 uppercase tracking-wide">
                          Deposit Required
                        </span>
                        <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
                          10% Escrow Protection
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                        Fund Escrow Vault ({formattedAgreedPrice})
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Your payment is held securely in the Task4Cash Escrow
                        vault. The tasker will be notified to start work immediately.
                        Funds are only released when you inspect and approve the
                        completed task.
                      </p>

                      {/* Escrow Fee Breakdown Box */}
                      <div className="mt-4 rounded-xl border border-slate-200 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/90 text-xs space-y-2">
                        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                          <span>Agreed Contract Price (Deposit Amount)</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {formattedAgreedPrice}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <span>Platform Escrow Fee (10%)</span>
                            <Info className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                          </span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {formattedEscrowFee}
                          </span>
                        </div>
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-2 flex items-center justify-between font-bold text-slate-900 dark:text-white">
                          <span>Net Tasker Take-Home Payout (90%)</span>
                          <span className="text-sm text-[#087F5B] dark:text-emerald-400">
                            {formattedNetPayout}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Link
                          href={`/checkout/escrow?bookingId=${booking.id}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 text-xs sm:text-sm font-bold text-white shadow-xs shadow-emerald-950/20 transition hover:bg-[#066347] active:scale-[0.98]"
                        >
                          <Wallet className="h-4 w-4" />
                          <span>Deposit {formattedAgreedPrice} to Escrow</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Card: In Progress / Work Underway */}
          {["confirmed", "in_progress"].includes(booking.status) && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-linear-to-r from-indigo-50/70 via-white to-transparent dark:from-indigo-950/30 dark:via-slate-900 p-5 sm:p-6 shadow-xs">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xs">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="rounded-full bg-indigo-100 dark:bg-indigo-900/60 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-200 uppercase tracking-wide">
                    10% Escrow Protected
                  </span>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {formattedAgreedPrice} Locked in Escrow
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Work is underway with 100% Lagos Escrow Guarantee protection.
                    When the task is completed to your satisfaction, release the
                    net payout of {formattedNetPayout} (after 10% platform fee deduction) to the tasker.
                  </p>

                  {isClient && (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/my-tasks/${booking.taskId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white transition hover:bg-[#066347]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Inspect & Release ({formattedNetPayout} Net Payout)</span>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Scope & Scheduling Details Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Agreed Scope of Work
              </h3>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {booking.agreedScope ||
                  "Standard task specification agreed during quote acceptance."}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Scheduled Date
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white">
                    {scheduledDateFormatted}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Wallet className="h-4 w-4 text-[#087F5B]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Net Tasker Take-Home Payout (90%)
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white">
                    {formattedNetPayout} (10% fee deducted)
                  </p>
                </div>
              </div>
            </div>

            {/* Cancellation / Dispute Options */}
            {["awaiting_payment", "confirmed", "in_progress"].includes(
              booking.status,
            )}
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800 flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Need to make changes or have an issue?
              </p>
              <CancelBookingButton bookingId={booking.id} />
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Counterpart Profile & Escrow Guarantee */}
        <aside className="space-y-4 lg:col-span-4 min-w-0">
          {/* Assigned Counterpart Profile */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {isClient ? "Assigned Tasker" : "Client"}
            </span>

            <div className="mt-3 flex items-center gap-3">
              {counterpartImage ? (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-xs dark:border-slate-700">
                  <Image
                    src={counterpartImage}
                    alt={counterpartName}
                    width={48}
                    height={48}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#087F5B] text-base font-bold text-white shadow-xs">
                  {counterpartInitial}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {counterpartName}
                  </h4>
                  {isClient && (
                    <BadgeCheck className="h-4 w-4 text-[#087F5B] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isClient ? "Verified Lagos Tasker" : "Task Client"}
                </p>
              </div>
            </div>

            {/* Direct Contact Actions */}
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              {counterpartPhone && (
                <a
                  href={`tel:${counterpartPhone}`}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Phone className="h-3.5 w-3.5 text-[#087F5B]" />
                  <span>Call {counterpartPhone}</span>
                </a>
              )}

              <Link
                href={`/my-tasks/${booking.taskId}`}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#087F5B] dark:bg-slate-800 dark:hover:bg-[#087F5B]"
              >
                <span>Open Task Workspace</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* 10% Escrow Protection Guarantee Card */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-5 dark:border-emerald-800/60 dark:bg-emerald-950/20">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
              <span>10% Escrow Protection Coverage</span>
            </div>
            <ul className="mt-3 space-y-2 text-[11px] text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>256-Bit Bank Encryption:</strong> Funds held securely until client satisfaction.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>100% Refund Protection:</strong> Instant refund if the task is unfulfilled or abandoned.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Lagos Dispute Mediation:</strong> Rapid resolution team available within 48 hours.</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BookingSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-20 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      <div className="h-48 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
    </div>
  );
}

export default function BookingPage({ params }: BookingPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}