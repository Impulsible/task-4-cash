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
      "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    step: 1,
    description: "Deposit funds into escrow so the tasker can begin safely.",
  },
  confirmed: {
    label: "Escrow Funded",
    badge:
      "bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    step: 2,
    description: "Funds securely locked. Tasker is authorized to commence work.",
  },
  in_progress: {
    label: "In Progress",
    badge:
      "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800",
    step: 2,
    description: "Tasker is currently executing the agreed job scope.",
  },
  completed: {
    label: "Completed & Paid",
    badge:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800",
    step: 3,
    description: "Escrow payout released to tasker. Job closed successfully.",
  },
  cancelled: {
    label: "Cancelled",
    badge:
      "bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300 dark:border-rose-800",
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
      <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 shadow-sm dark:bg-amber-950/80 dark:text-amber-400">
          <Clock className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-black text-slate-900 dark:text-white">
          Awaiting Client Escrow Deposit
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          The client has booked this task, but escrow payment is pending. For
          your protection, do not travel to the site or begin work until deposit
          confirmation.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          Return to Dashboard
        </Link>
      </main>
    );
  }

  // Check for active dispute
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

  // Check for existing review
  const [existingReview] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.bookingId, booking.id))
    .limit(1);

  const currentStatus = STATUS_MAP[booking.status] ?? {
    label: booking.status.replace(/_/g, " "),
    badge: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200",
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

  // Counterpart Profile Data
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
    <div className="space-y-4 sm:space-y-6">
      {/* ── BREADCRUMB & HEADER ── */}
      <header className="space-y-3">
        <div>
          <Link
            href="/dashboard"
            className="group inline-flex min-h-11 items-center gap-2 text-xs font-bold text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white sm:min-h-0 sm:py-1"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to {isClient ? "Client" : "Tasker"} Dashboard</span>
          </Link>
        </div>

        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                #{booking.id.slice(0, 8).toUpperCase()}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${currentStatus.badge}`}
              >
                {currentStatus.label}
              </span>
              {!isCancelled && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>10% Escrow Protected</span>
                </span>
              )}
            </div>

            <h1 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl lg:text-3xl line-clamp-2 sm:line-clamp-none">
              {booking.taskTitle ?? "Task Booking"}
            </h1>
          </div>

          {/* Pricing Box */}
          <div
            className={`flex flex-col justify-center rounded-2xl border p-3.5 sm:p-4 md:min-w-60 md:text-right ${
              isCancelled
                ? "border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20"
                : "border-emerald-500/30 bg-emerald-50/70 dark:border-emerald-800/50 dark:bg-emerald-950/20"
            }`}
          >
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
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
              className={`mt-0.5 text-xl font-black sm:text-2xl ${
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
              className={`mt-1 text-xs font-medium ${
                isCancelled
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-800/80 dark:text-emerald-300/80"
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
      </header>

      {/* ── ESCROW LIFECYCLE BAR ── */}
      <nav
        aria-label="Escrow Lifecycle Progress"
        className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4.5"
      >
        <ol className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {lifecycleSteps.map((s) => (
            <li
              key={s.step}
              aria-current={s.isCurrent ? "step" : undefined}
              className="space-y-1.5"
            >
              <div
                className={`h-2 rounded-full transition-colors ${
                  isCancelled
                    ? "bg-slate-200 dark:bg-slate-800"
                    : s.isPassed
                      ? "bg-emerald-600 dark:bg-emerald-500"
                      : s.isCurrent
                        ? hasDisputeOpen
                          ? "bg-amber-500"
                          : "bg-indigo-600"
                        : "bg-slate-100 dark:bg-slate-800"
                }`}
              />
              <div className="flex flex-col">
                <span
                  className={`text-xs font-bold leading-tight ${
                    isCancelled
                      ? "text-slate-400 dark:text-slate-500"
                      : s.isPassed
                        ? "text-emerald-700 dark:text-emerald-400"
                        : s.isCurrent
                          ? hasDisputeOpen
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-indigo-600 dark:text-indigo-400"
                          : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {s.title}
                </span>
                <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:inline mt-0.5">
                  {s.desc}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </nav>

      {/* ── ACTIVE DISPUTE BANNER (Vault Frozen) ── */}
      {hasDisputeOpen && (
        <section
          role="alert"
          className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 shadow-xs dark:border-amber-800/80 dark:bg-amber-950/40 sm:p-5 space-y-2"
        >
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 animate-pulse dark:text-amber-400" />
            <h2 className="text-xs font-black uppercase tracking-wider sm:text-sm">
              Escrow Vault Frozen — Under Admin Review
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90 sm:text-sm">
            A dispute has been raised for reason:{" "}
            <strong className="underline underline-offset-2">
              &quot;{activeDispute?.category}&quot;
            </strong>
            . Payout releases and cancellations are temporarily suspended while
            support at <strong>admin@task4cash.com.ng</strong> reviews the
            evidence and issues a binding resolution.
          </p>
        </section>
      )}

      {/* ── WORKSPACE RESPONSIVE 2-COL GRID ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Task Specifications & Actions */}
        <main className="space-y-4 lg:col-span-7 min-w-0">
          {/* CANCELLED BANNER */}
          {isCancelled && (
            <section
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-rose-900 shadow-xs dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
            >
              <div className="flex items-start gap-3">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div>
                  <h2 className="text-xs font-bold sm:text-sm">
                    This Booking Has Been Cancelled
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-rose-800/90 dark:text-rose-300/90">
                    {booking.cancellationReason
                      ? `Reason: "${booking.cancellationReason}"`
                      : "This task was cancelled before completion. Escrow funds will not be disbursed."}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* TASKER DUAL-CONFIRMATION ACTION */}
          {isTasker && isActive && !hasDisputeOpen && (
            <section className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 shadow-xs dark:border-indigo-800/80 dark:bg-indigo-950/40 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-indigo-950 dark:text-indigo-200 sm:text-base">
                    {hasTaskerConfirmed
                      ? "You marked this task as complete"
                      : "Finished with the job?"}
                  </h2>
                  <p className="text-xs leading-relaxed text-indigo-800 dark:text-indigo-300">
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
                    className="w-full sm:w-auto shrink-0"
                  >
                    <button
                      type="submit"
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:w-auto cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>Confirm Done</span>
                    </button>
                  </form>
                ) : (
                  <div className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-100 px-4 text-xs font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300 sm:w-auto shrink-0">
                    <Hourglass className="h-4 w-4 animate-spin" />
                    <span>Awaiting Client</span>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* CLIENT DUAL-CONFIRMATION ACTION */}
          {isClient && isActive && !hasDisputeOpen && (
            <section className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/90 p-4 shadow-xs dark:bg-emerald-950/40 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-100 sm:text-base">
                    {hasClientConfirmed
                      ? "You approved task completion"
                      : "Inspect & Release Payout"}
                  </h2>
                  <p className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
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
                    className="w-full sm:w-auto shrink-0"
                  >
                    <button
                      type="submit"
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:w-auto cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve ({formattedNetPayout})</span>
                    </button>
                  </form>
                ) : (
                  <div className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-100 px-4 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 sm:w-auto shrink-0">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Approved by You</span>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* COMPLETED BANNER + WITHDRAW ACTION FOR TASKER */}
          {isWorkCompleted && (
            <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs dark:border-emerald-800 dark:bg-emerald-950/40 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  Job Completed & Escrow Payout Released Successfully!
                </h2>
              </div>

              {isTasker && (
                <div className="flex flex-col gap-3 border-t border-emerald-200/60 pt-3 dark:border-emerald-800/60 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs text-emerald-800 dark:text-emerald-300 sm:text-sm">
                    <strong>{formattedNetPayout}</strong> has been credited to
                    your available earnings.
                  </span>
                  <Link
                    href="/dashboard/wallet"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:w-auto shrink-0"
                  >
                    <Wallet className="h-4 w-4" />
                    <span>Withdraw to Bank</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </section>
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

          {/* Scope & Metadata Card */}
          <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 space-y-4">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Agreed Scope of Work
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
                {booking.agreedScope ||
                  "Standard task specification agreed during quote acceptance."}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-3.5 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Schedule
                  </dt>
                  <dd className="text-xs font-bold text-slate-800 dark:text-white sm:text-sm truncate">
                    {scheduledDateFormatted}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Net Take-Home (90%)
                  </dt>
                  <dd className="text-xs font-bold text-slate-800 dark:text-white sm:text-sm truncate">
                    {formattedNetPayout}
                  </dd>
                </div>
              </div>
            </dl>

            {/* ACTION BAR: Cancel & Dispute Triggers */}
            {isActive && !hasDisputeOpen && (
              <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <DisputeModal bookingId={booking.id} />
                <CancelBookingButton bookingId={booking.id} />
              </div>
            )}
          </article>

          {/* Escrow Guarantee Card */}
          <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/20 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 sm:text-sm">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>10% Escrow Protection Guarantee</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-800/90 dark:text-emerald-300/90 sm:text-sm">
              Funds stay securely in escrow until both parties confirm
              completion. Full refund protection applies if the task is
              abandoned or unresolved.
            </p>
          </section>
        </main>

        {/* Right Column: Counterpart Details & Embedded Chat */}
        <aside className="space-y-4 lg:col-span-5 min-w-0 lg:sticky lg:top-6">
          {/* Counterpart Card */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {isClient ? "Assigned Tasker" : "Task Client"}
            </h2>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {counterpartImage ? (
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 shadow-2xs dark:border-slate-700">
                    <Image
                      src={counterpartImage}
                      alt={counterpartName}
                      width={44}
                      height={44}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold text-white shadow-2xs">
                    {counterpartInitial}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {counterpartName}
                    </h3>
                    {isCounterpartVerified && (
                      <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {counterpartHeadline}
                  </p>
                </div>
              </div>

              {counterpartPhone && (
                <a
                  href={`tel:${counterpartPhone}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 shadow-xs transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  aria-label={`Call ${counterpartName}`}
                >
                  <Phone className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="hidden sm:inline">Call</span>
                </a>
              )}
            </div>
          </section>

          {/* Embedded Real-Time Chat Workspace */}
          <section
            aria-label="Workspace Chat"
            className="rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
          >
            <BookingWorkspaceChat
              bookingId={booking.id}
              currentUserId={user.id}
              isEscrowFunded={isEscrowFunded}
              counterpartName={counterpartName}
              counterpartImage={counterpartImage}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}

function BookingSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-busy="true" aria-label="Loading booking workspace">
      {/* Back button skeleton */}
      <div className="h-5 w-36 rounded-md bg-slate-200 dark:bg-slate-800" />

      {/* Header skeleton */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="h-6 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
            <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-8 w-64 rounded-md bg-slate-200 dark:bg-slate-800 sm:w-96" />
        </div>
        <div className="h-20 w-full rounded-2xl bg-slate-200 dark:bg-slate-800 md:w-60" />
      </div>

      {/* Lifecycle bar skeleton */}
      <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-800" />

      {/* 2-col Grid skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export default function BookingPage({ params }: BookingPageProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}