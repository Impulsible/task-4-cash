// src/app/(customer)/bookings/[id]/page.tsx
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getBookingDetail } from "@/modules/bookings/service";
import { formatMoney } from "@/lib/payments/money";
import { CancelBookingButton } from "@/components/shared/cancel-booking-button";
import { BookingWorkspaceChat } from "@/components/bookings/booking-workspace-chat";
import { confirmWorkDoneAction } from "@/modules/bookings/actions";
import { DisputeModal } from "@/components/bookings/dispute-modal";
import { BookingReviewCard } from "@/components/bookings/booking-review-card";
import { db } from "@/db";
import { disputes, reviews } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import {
  ShieldCheck,
  Calendar,
  Phone,
  CheckCircle2,
  ArrowLeft,
  Wallet,
  BadgeCheck,
  Clock,
  Check,
  Hourglass,
  XCircle,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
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
    label: "Awaiting Escrow",
    badge:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    step: 1,
    description: "Deposit funds into escrow so the tasker can begin safely.",
  },
  confirmed: {
    label: "Escrow Funded",
    badge:
      "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    step: 2,
    description: "Funds securely locked. Tasker is authorized to commence work.",
  },
  in_progress: {
    label: "In Progress",
    badge:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    step: 2,
    description: "Tasker is currently executing the agreed job scope.",
  },
  completed: {
    label: "Completed & Paid",
    badge:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800",
    step: 3,
    description: "Escrow payout released to tasker. Job closed successfully.",
  },
  cancelled: {
    label: "Cancelled",
    badge:
      "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    step: 0,
    description: "This booking has been cancelled.",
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

  // ─────────────────────────────────────────────────────────────
  // 🛡️ ENFORCE "PAY FIRST" BEFORE WORKSPACE CHAT
  // ─────────────────────────────────────────────────────────────
  if (isClient && booking.status === "awaiting_payment") {
    redirect(`/checkout/escrow?bookingId=${booking.id}`);
  }

  if (isTasker && booking.status === "awaiting_payment") {
    return (
      <div className="mx-auto max-w-md text-center py-12 px-4 space-y-4">
        <div className="h-12 w-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
          <Clock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          Awaiting Client Escrow Deposit
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          The client has booked this task, but escrow payment is pending. For
          your protection, do not travel to the site or begin work until
          deposit confirmation.
        </p>
        <Link
          href="/dashboard"
          className="inline-block mt-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  // Check for any active or open dispute on this booking
  const [activeDispute] = await db
    .select()
    .from(disputes)
    .where(eq(disputes.bookingId, booking.id))
    .orderBy(desc(disputes.createdAt))
    .limit(1);

  const hasDisputeOpen =
    Boolean(activeDispute) &&
    !activeDispute?.status.startsWith("resolved") &&
    activeDispute?.status !== "dismissed";

  // Check if a review has already been submitted
  const [existingReview] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.bookingId, booking.id))
    .limit(1);

  const currentStatus = STATUS_MAP[booking.status] ?? {
    label: booking.status.replace(/_/g, " "),
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    step: 1,
    description: "",
  };

  const currency = booking.currency || "NGN";
  const rawAgreedPrice = Math.max(0, Number(booking.agreedPrice || 0));

  // 10% Platform Escrow Fee & 90% Net Tasker Payout
  const ESCROW_FEE_RATE = 0.1;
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

  const isEscrowFunded = ["confirmed", "in_progress", "completed"].includes(
    booking.status,
  );
  const isActive = ["confirmed", "in_progress"].includes(booking.status);
  const isCancelled = booking.status === "cancelled";
  const isWorkCompleted = booking.status === "completed";

  const hasTaskerConfirmed = Boolean(booking.hasTaskerConfirmed);
  const hasClientConfirmed = Boolean(booking.hasClientConfirmed);

  // Counterpart Profile & Dynamic Verification
  const counterpartName = isClient
    ? booking.tasker?.name || "Assigned Tasker"
    : booking.customer?.name || booking.customerName || "Client";

  const counterpartImage = isClient
    ? booking.tasker?.image
    : booking.customer?.image || booking.customerImage || null;

  const counterpartInitial = (counterpartName.charAt(0) || "U").toUpperCase();

  const isCounterpartVerified = isClient
    ? Boolean(booking.tasker?.isVerified)
    : false;

  const counterpartHeadline = isClient
    ? booking.tasker?.headline ||
      (isCounterpartVerified ? "Verified Lagos Tasker" : "Lagos Tasker")
    : "Task Client";

  const counterpartPhone = isEscrowFunded
    ? isClient
      ? booking.tasker?.phone
      : booking.customer?.phone || booking.customerPhone
    : null;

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
      desc: isWorkCompleted
        ? "Work finished"
        : isCancelled
          ? "Cancelled"
          : hasDisputeOpen
            ? "In Dispute"
            : "Task execution",
      isPassed: isWorkCompleted,
      isCurrent: isActive,
    },
    {
      step: 3,
      title: "3. Release",
      desc: isWorkCompleted
        ? "Payout released"
        : isCancelled
          ? "No payout"
          : "Dual confirmation",
      isPassed: isWorkCompleted,
      isCurrent: booking.status === "completed",
    },
  ];

  return (
    <div className="space-y-5">
      {/* ── BREADCRUMB & HEADER ── */}
      <div>
        <Link
          href={isClient ? "/dashboard" : "/dashboard"}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to {isClient ? "Client" : "Tasker"} Dashboard</span>
        </Link>

        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                #{booking.id.slice(0, 8).toUpperCase()}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${currentStatus.badge}`}
              >
                {currentStatus.label}
              </span>
              {!isCancelled && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  10% Escrow Protected
                </span>
              )}
            </div>
            <h1 className="mt-1 text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
              {booking.taskTitle ?? "Task Booking"}
            </h1>
          </div>

          <div
            className={`rounded-2xl border p-2.5 sm:p-3 sm:text-right ${
              isCancelled
                ? "border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20"
                : "border-emerald-500/20 bg-emerald-50/70 dark:border-emerald-800/40 dark:bg-emerald-950/20"
            }`}
          >
            <span
              className={`block text-[10px] font-bold uppercase tracking-wider ${
                isCancelled
                  ? "text-rose-700 dark:text-rose-400"
                  : "text-emerald-800 dark:text-emerald-300"
              }`}
            >
              {isCancelled
                ? "Agreed Amount"
                : isTasker
                  ? "Your Take-Home (90%)"
                  : "Total Escrow Protected"}
            </span>
            <span
              className={`text-lg sm:text-xl font-black ${
                isCancelled
                  ? "text-rose-800 dark:text-rose-300"
                  : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {isCancelled
                ? formattedAgreedPrice
                : isTasker
                  ? formattedNetPayout
                  : formattedAgreedPrice}
            </span>
            <span
              className={`block text-[10px] font-medium ${
                isCancelled
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-700/80 dark:text-emerald-400/80"
              }`}
            >
              {isCancelled
                ? "Booking Cancelled • No payout active"
                : isTasker
                  ? `Total: ${formattedAgreedPrice} (-10% Fee)`
                  : `Tasker Net: ${formattedNetPayout} | Fee: ${formattedEscrowFee}`}
            </span>
          </div>
        </div>
      </div>

      {/* ── ESCROW LIFECYCLE BAR ── */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-3 gap-2">
          {lifecycleSteps.map((s) => (
            <div key={s.step} className="space-y-1">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  isCancelled
                    ? "bg-slate-200 dark:bg-slate-800"
                    : s.isPassed
                      ? "bg-[#087F5B]"
                      : s.isCurrent
                        ? hasDisputeOpen
                          ? "bg-amber-500"
                          : "bg-indigo-500"
                        : "bg-slate-100 dark:bg-slate-800"
                }`}
              />
              <div className="flex flex-col">
                <span
                  className={`text-[11px] font-bold ${
                    isCancelled
                      ? "text-slate-400 dark:text-slate-600"
                      : s.isPassed
                        ? "text-[#087F5B] dark:text-emerald-400"
                        : s.isCurrent
                          ? hasDisputeOpen
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-indigo-600 dark:text-indigo-400"
                          : "text-slate-400 dark:text-slate-600"
                  }`}
                >
                  {s.title}
                </span>
                <span className="hidden sm:inline text-[9px] text-slate-400">
                  {s.desc}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── ACTIVE DISPUTE BANNER (Vault Frozen) ── */}
      {hasDisputeOpen && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 sm:p-5 shadow-2xs dark:border-amber-800/80 dark:bg-amber-950/40 space-y-2">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse" />
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider">
              Escrow Vault Frozen — Under Admin Tribunal Review
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90">
            A dispute has been raised for reason:{" "}
            <strong>&quot;{activeDispute?.category}&quot;</strong>. Payout releases
            and cancellations are temporarily suspended while support at{" "}
            <strong>admin@task4cash.com.ng</strong> reviews the evidence and
            issues a binding resolution.
          </p>
        </div>
      )}

      {/* ── WORKSPACE 2-COL GRID ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left Column (7 cols): Task Specs & Actions */}
        <div className="space-y-4 lg:col-span-7 min-w-0">
          {/* CANCELLED BANNER */}
          {isCancelled && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200 shadow-2xs">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs sm:text-sm font-bold">
                    This Booking Has Been Cancelled
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-rose-800/90 dark:text-rose-300/90">
                    {booking.cancellationReason
                      ? `Reason: "${booking.cancellationReason}"`
                      : "This task was cancelled before completion. Escrow funds will not be disbursed."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TASKER DUAL-CONFIRMATION ACTION */}
          {isTasker && isActive && !hasDisputeOpen && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-indigo-950 dark:text-indigo-200">
                    {hasTaskerConfirmed
                      ? "You marked this task as complete"
                      : "Finished with the job?"}
                  </h3>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-0.5 leading-relaxed">
                    {hasTaskerConfirmed
                      ? hasClientConfirmed
                        ? "Both confirmed. Escrow payout has settled."
                        : `Awaiting ${counterpartName}'s inspection to release ${formattedNetPayout}.`
                      : `Confirm completion to request inspection and authorize ${formattedNetPayout} payout.`}
                  </p>
                </div>
                {!hasTaskerConfirmed ? (
                  <form
                    action={async () => {
                      "use server";
                      await confirmWorkDoneAction(booking.id);
                    }}
                  >
                    <button
                      type="submit"
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white transition hover:bg-indigo-700 shadow-xs shrink-0 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirm Done</span>
                    </button>
                  </form>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-indigo-100 px-3 py-1.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300 shrink-0">
                    <Hourglass className="h-3.5 w-3.5 animate-spin" />
                    <span>Awaiting Client</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* CLIENT DUAL-CONFIRMATION ACTION */}
          {isClient && isActive && !hasDisputeOpen && (
            <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 p-4 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-emerald-950 dark:text-emerald-100">
                    {hasClientConfirmed
                      ? "You approved task completion"
                      : "Inspect & Release Payout"}
                  </h3>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-0.5 leading-relaxed">
                    {hasClientConfirmed
                      ? hasTaskerConfirmed
                        ? "Both parties confirmed. Payout has released."
                        : `Awaiting ${counterpartName}'s confirmation.`
                      : `Has ${counterpartName} satisfied all requirements? Approve to release ${formattedNetPayout}.`}
                  </p>
                </div>
                {!hasClientConfirmed ? (
                  <form
                    action={async () => {
                      "use server";
                      await confirmWorkDoneAction(booking.id);
                    }}
                  >
                    <button
                      type="submit"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347] shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve ({formattedNetPayout})</span>
                    </button>
                  </form>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approved by You</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* COMPLETED BANNER + WITHDRAW ACTION FOR TASKER */}
          {isWorkCompleted && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#087F5B]" />
                <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                  Job Completed & Escrow Payout Released Successfully!
                </h3>
              </div>

              {isTasker && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60">
                  <span className="text-xs text-emerald-800 dark:text-emerald-300">
                    <strong>{formattedNetPayout}</strong> has been credited to your available earnings.
                  </span>
                  <Link
                    href="/dashboard/wallet"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#066347] transition shrink-0"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Withdraw to Bank</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* REVIEW CARD (Shown upon completion) */}
          {isWorkCompleted && (
            <BookingReviewCard
              bookingId={booking.id}
              taskerName={counterpartName}
              isClient={isClient}
              existingReview={existingReview}
            />
          )}

          {/* Scope Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Agreed Scope of Work
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {booking.agreedScope ||
                  "Standard task specification agreed during quote acceptance."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    Schedule
                  </p>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                    {scheduledDateFormatted}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Wallet className="h-4 w-4 text-[#087F5B]" />
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    Net Take-Home (90%)
                  </p>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                    {formattedNetPayout}
                  </p>
                </div>
              </div>
            </div>

            {/* ACTION BAR: Cancel & Dispute Triggers */}
            {isActive && !hasDisputeOpen && (
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800 flex items-center justify-between gap-2">
                <DisputeModal bookingId={booking.id} />
                <CancelBookingButton bookingId={booking.id} />
              </div>
            )}
          </div>

          {/* Escrow Guarantee Card */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/20">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-[#087F5B] dark:text-emerald-400 shrink-0" />
              <span>10% Escrow Protection Guarantee</span>
            </div>
            <p className="mt-1 text-[11px] text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed">
              Funds stay securely in escrow until both parties confirm completion.
              Full refund protection applies if the task is abandoned.
            </p>
          </div>
        </div>

        {/* Right Column (5 cols): Sticky Profile & Embedded Chat */}
        <div className="space-y-4 lg:col-span-5 min-w-0 lg:sticky lg:top-6">
          {/* Counterpart Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              {isClient ? "Assigned Tasker" : "Task Client"}
            </span>

            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {counterpartImage ? (
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 shadow-2xs dark:border-slate-700">
                    <Image
                      src={counterpartImage}
                      alt={counterpartName}
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-sm font-bold text-white shadow-2xs">
                    {counterpartInitial}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {counterpartName}
                    </h4>
                    {isCounterpartVerified && (
                      <BadgeCheck className="h-3.5 w-3.5 text-[#087F5B] shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {counterpartHeadline}
                  </p>
                </div>
              </div>

              {counterpartPhone && (
                <a
                  href={`tel:${counterpartPhone}`}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-900 shadow-2xs transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 shrink-0"
                >
                  <Phone className="h-3 w-3 text-[#087F5B]" />
                  <span>Call</span>
                </a>
              )}
            </div>
          </div>

          {/* Embedded Real-Time Chat */}
          <BookingWorkspaceChat
            bookingId={booking.id}
            currentUserId={user.id}
            isEscrowFunded={isEscrowFunded}
            counterpartName={counterpartName}
            counterpartImage={counterpartImage}
          />
        </div>
      </div>
    </div>
  );
}

function BookingSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-16 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      <div className="h-64 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
    </div>
  );
}

export default function BookingPage({ params }: BookingPageProps) {
  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 py-5 sm:py-7">
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}