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
import {
  confirmWorkDoneAction,
  requestTaskRevisionAction,
} from "@/modules/bookings/actions";
import { DisputeModal } from "@/components/bookings/dispute-modal";
import { BookingReviewCard } from "@/components/bookings/booking-review-card";
import { db } from "@/db";
import { disputes, reviews, bookingEvents } from "@/db/schema";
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
  Lock,
  FileText,
  ChevronRight,
  RotateCcw,
  Send,
} from "lucide-react";

export const metadata = {
  title: "Booking Workspace | Task4Cash Lagos",
  description:
    "Manage booking timeline, fund escrow, and communicate with your assigned tasker.",
};

interface BookingPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_MAP: Record<
  string,
  {
    label: string;
    badge: string;
    step: number;
    description: string;
    dotColor: string;
  }
> = {
  awaiting_payment: {
    label: "Awaiting Escrow Deposit",
    badge:
      "bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80",
    step: 1,
    description: "Deposit funds into escrow so the tasker can begin safely.",
    dotColor: "bg-amber-500",
  },
  confirmed: {
    label: "Escrow Funded & Locked",
    badge:
      "bg-blue-50 text-blue-700 border-blue-200/90 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80",
    step: 2,
    description:
      "Funds securely locked. Tasker is authorized to commence work.",
    dotColor: "bg-blue-500",
  },
  in_progress: {
    label: "Work in Progress",
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80",
    step: 2,
    description: "Tasker is currently executing the agreed job scope.",
    dotColor: "bg-indigo-500",
  },
  completed: {
    label: "Completed & Paid",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80",
    step: 3,
    description: "Escrow payout released to tasker. Job closed successfully.",
    dotColor: "bg-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80",
    step: 0,
    description: "This booking has been cancelled.",
    dotColor: "bg-rose-500",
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
  // 🛡️ ENFORCE "PAY FIRST" BEFORE ACCESSING WORKSPACE
  // ─────────────────────────────────────────────────────────────
  if (isClient && booking.status === "awaiting_payment") {
    redirect(`/checkout/escrow?bookingId=${booking.id}`);
  }

  if (isTasker && booking.status === "awaiting_payment") {
    return (
      <main className="mx-auto flex min-h-[65dvh] max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
        <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-amber-50 text-amber-600 shadow-md ring-8 ring-amber-50/50 dark:bg-amber-950/50 dark:text-amber-400 dark:ring-amber-950/30">
          <Clock
            className="h-8 w-8 sm:h-10 sm:w-10 animate-pulse"
            aria-hidden="true"
          />
          <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs">
            <Lock className="h-3.5 w-3.5" />
          </div>
        </div>

        <h1 className="mt-6 text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          Awaiting Client Escrow Deposit
        </h1>

        <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          The client has accepted your quote, but payment is not secured in
          escrow yet. For your protection,{" "}
          <strong>
            do not travel to the site, buy materials, or begin work
          </strong>{" "}
          until funds are confirmed.
        </p>

        <div className="mt-8 flex w-full flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/tasker/dashboard"
            className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <span>Return to Workspace</span>
            <ChevronRight className="h-4 w-4" />
          </Link>

          <Link
            href="/tasks"
            className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span>Explore Other Tasks</span>
          </Link>
        </div>
      </main>
    );
  }

  // Fetch audit events to determine live confirmation states
  const bookingEventsList = await db
    .select({
      eventType: bookingEvents.eventType,
      description: bookingEvents.description,
      createdAt: bookingEvents.createdAt,
    })
    .from(bookingEvents)
    .where(eq(bookingEvents.bookingId, booking.id))
    .orderBy(desc(bookingEvents.createdAt));

  const taskerSubmittedEvent = bookingEventsList.find(
    (e) =>
      e.eventType === "work.tasker_confirmed" ||
      e.eventType === "booking.tasker_marked_completed",
  );

  const clientConfirmedEvent = bookingEventsList.find(
    (e) =>
      e.eventType === "work.client_confirmed" ||
      e.eventType === "booking.client_confirmed" ||
      e.eventType === "booking.payout_released",
  );

  const latestRevisionEvent = bookingEventsList.find(
    (e) => e.eventType === "work.revision_requested",
  );

  const hasTaskerConfirmed =
    Boolean(booking.hasTaskerConfirmed) || Boolean(taskerSubmittedEvent);
  const hasClientConfirmed =
    Boolean(booking.hasClientConfirmed) || Boolean(clientConfirmedEvent);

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
    badge:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
    step: 1,
    description: "",
    dotColor: "bg-slate-400",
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
      (isCounterpartVerified ? "Verified Lagos Pro" : "Lagos Tasker")
    : "Verified Task Poster";

  const counterpartPhone = isEscrowFunded
    ? isClient
      ? booking.tasker?.phone
      : booking.customer?.phone || booking.customerPhone
    : null;

  const lifecycleSteps = [
    {
      step: 1,
      title: "1. Escrow Lock",
      desc: isEscrowFunded ? "Funds Locked" : "Deposit Pending",
      isPassed: isEscrowFunded,
      isCurrent: booking.status === "awaiting_payment",
    },
    {
      step: 2,
      title: "2. Work in Progress",
      desc: isWorkCompleted
        ? "Work Finished"
        : hasTaskerConfirmed
          ? "Submitted for Review"
          : isCancelled
            ? "Cancelled"
            : hasDisputeOpen
              ? "In Dispute"
              : "Execution",
      isPassed: isWorkCompleted || hasTaskerConfirmed,
      isCurrent: isActive && !hasTaskerConfirmed,
    },
    {
      step: 3,
      title: "3. Payout Release",
      desc: isWorkCompleted
        ? "Earnings Released"
        : isCancelled
          ? "No Payout"
          : hasTaskerConfirmed
            ? "Awaiting Client Approval"
            : "Dual Approval",
      isPassed: isWorkCompleted,
      isCurrent: isActive && hasTaskerConfirmed,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8">
      {/* ── 1. TOP HEADER & BREADCRUMBS ── */}
      <header className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href={isClient ? "/dashboard" : "/tasker/dashboard"}
            className="group inline-flex min-h-11 items-center gap-2 text-xs font-bold text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to {isClient ? "Client" : "Tasker"} Workspace</span>
          </Link>

          <span className="font-mono text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            ID: #{booking.id.slice(0, 8).toUpperCase()}
          </span>
        </div>

        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-7 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15" />
          <div className="pointer-events-none absolute -left-16 -bottom-16 h-60 w-60 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/10" />

          <div className="relative flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] sm:text-xs font-bold ${currentStatus.badge}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${currentStatus.dotColor} ${isActive ? "animate-pulse" : ""}`}
                  />
                  {hasTaskerConfirmed && isActive
                    ? "Work Submitted — Under Client Review"
                    : currentStatus.label}
                </span>

                {!isCancelled && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] sm:text-xs font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>100% Escrow Protected</span>
                  </span>
                )}
              </div>

              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 dark:text-white line-clamp-2">
                {booking.taskTitle ?? "Lagos Task Workspace"}
              </h1>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {hasTaskerConfirmed && isActive
                  ? "Tasker has marked work as complete. Awaiting client inspection to release funds."
                  : currentStatus.description}
              </p>
            </div>

            {/* Elevated Financial Summary Card */}
            <div
              className={`flex flex-col justify-center rounded-2xl border p-3.5 sm:p-5 lg:min-w-64 shrink-0 shadow-2xs ${
                isCancelled
                  ? "border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20"
                  : isWorkCompleted
                    ? "border-emerald-500/40 bg-linear-to-br from-emerald-50/80 to-teal-50/40 dark:border-emerald-800/50 dark:from-slate-900 dark:to-emerald-950/30"
                    : "border-slate-200/90 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50"
              }`}
            >
              <span
                className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider ${
                  isCancelled
                    ? "text-rose-700 dark:text-rose-400"
                    : isWorkCompleted
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {isCancelled
                  ? "Cancelled Amount"
                  : isTasker
                    ? "Your Guaranteed Payout (90%)"
                    : "Total Escrow Locked"}
              </span>

              <div
                className={`mt-1 text-xl sm:text-2xl lg:text-3xl font-black tracking-tight tabular-nums ${
                  isCancelled
                    ? "text-rose-800 dark:text-rose-300"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {isCancelled
                  ? formattedAgreedPrice
                  : isTasker
                    ? formattedNetPayout
                    : formattedAgreedPrice}
              </div>

              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {isCancelled
                  ? "Booking terminated • No payout released"
                  : isTasker
                    ? `Gross: ${formattedAgreedPrice} (10% platform fee: ${formattedEscrowFee})`
                    : `Net to Tasker: ${formattedNetPayout} (10% platform escrow fee: ${formattedEscrowFee})`}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ── 2. ESCROW LIFECYCLE PROGRESS BAR ── */}
      <nav
        aria-label="Escrow Lifecycle Steps"
        className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <ol className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {lifecycleSteps.map((s) => (
            <li
              key={s.step}
              aria-current={s.isCurrent ? "step" : undefined}
              className="space-y-1.5 sm:space-y-2"
            >
              <div
                className={`h-2 sm:h-2.5 rounded-full transition-colors ${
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
                  className={`text-[11px] sm:text-xs font-bold leading-tight ${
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
                <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:inline mt-0.5">
                  {s.desc}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </nav>

      {/* ── 3. ACTIVE DISPUTE BANNER (Escrow Frozen) ── */}
      {hasDisputeOpen && (
        <section
          role="alert"
          className="rounded-2xl sm:rounded-3xl border-2 border-amber-400 bg-amber-50/95 p-4 sm:p-5 shadow-sm dark:border-amber-700 dark:bg-amber-950/50 space-y-2"
        >
          <div className="flex items-center gap-2.5 text-amber-950 dark:text-amber-100">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 animate-pulse" />
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider">
              Escrow Vault Frozen — Under Admin Review
            </h2>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-amber-900/90 dark:text-amber-200/90">
            A formal dispute has been opened for category:{" "}
            <strong className="underline underline-offset-2">
              &quot;{activeDispute?.category}&quot;
            </strong>
            . Payout releases and voluntary cancellations are paused while
            Task4Cash Nigeria support reviews the evidence. For assistance,
            reach out to <strong>admin@task4cash.com.ng</strong>.
          </p>
        </section>
      )}

      {/* ── 4. MAIN WORKSPACE 2-COLUMN GRID ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Actions & Specifications */}
        <main className="space-y-4 sm:space-y-5 lg:col-span-7 min-w-0">
          {/* CANCELLED BANNER */}
          {isCancelled && (
            <section
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 sm:p-5 text-rose-900 shadow-xs dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
            >
              <div className="flex items-start gap-3">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div className="space-y-1">
                  <h2 className="text-xs sm:text-sm font-bold">
                    This Booking Has Been Cancelled
                  </h2>
                  <p className="text-xs leading-relaxed text-rose-800/90 dark:text-rose-300/90">
                    {booking.cancellationReason
                      ? `Reason: "${booking.cancellationReason}"`
                      : "This booking was cancelled before final milestone completion. Escrow funds will not be disbursed."}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* TASKER COMPLETION ACTION CARD */}
          {isTasker && isActive && !hasDisputeOpen && (
            <section className="rounded-2xl sm:rounded-3xl border border-indigo-200 bg-indigo-50/80 p-4 sm:p-6 shadow-xs dark:border-indigo-800/80 dark:bg-indigo-950/40">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Tasker Milestone Action</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-indigo-950 dark:text-indigo-100">
                    {hasTaskerConfirmed
                      ? "You Marked Work as Complete"
                      : "Finished Executing the Job?"}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-indigo-900/80 dark:text-indigo-200/80">
                    {hasTaskerConfirmed
                      ? `Awaiting ${counterpartName}'s inspection to release your ${formattedNetPayout} (90%) payout.`
                      : `Once you have finished the agreed work, submit for client inspection to release your ${formattedNetPayout} payout.`}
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
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] sm:w-auto cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>Mark Work Complete</span>
                    </button>
                  </form>
                ) : (
                  <div className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-100 px-5 text-xs font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200 sm:w-auto shrink-0">
                    <Hourglass className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <span>Awaiting Client</span>
                  </div>
                )}
              </div>

              {/* Revision feedback note if client previously requested adjustments */}
              {latestRevisionEvent && !hasTaskerConfirmed && (
                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  <strong>Client Requested Revision:</strong>{" "}
                  {latestRevisionEvent.description}
                </div>
              )}
            </section>
          )}

          {/* CLIENT APPROVAL & ESCROW RELEASE CARD */}
          {isClient && isActive && !hasDisputeOpen && (
            <section
              className={`rounded-2xl sm:rounded-3xl border-2 p-4 sm:p-6 shadow-xs ${
                hasTaskerConfirmed
                  ? "border-emerald-500 bg-emerald-50/95 dark:bg-emerald-950/40"
                  : "border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-900/40"
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Escrow Release Inspection</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {hasTaskerConfirmed
                      ? "Tasker Submitted Work — Please Inspect"
                      : "Tasker Is Currently Executing the Job"}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {hasTaskerConfirmed
                      ? `Inspect ${counterpartName}'s work. If satisfied, click below to release ${formattedNetPayout} (90%) to their bank account.`
                      : `Once ${counterpartName} completes the job, you will inspect their work here to authorize payout release.`}
                  </p>
                </div>

                {hasTaskerConfirmed && !hasClientConfirmed && (
                  <form
                    action={async () => {
                      "use server";
                      await confirmWorkDoneAction(booking.id);
                    }}
                    className="w-full sm:w-auto shrink-0"
                  >
                    <button
                      type="submit"
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800 active:scale-[0.98] sm:w-auto cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve &amp; Release ({formattedNetPayout})</span>
                    </button>
                  </form>
                )}
              </div>

              {/* REVISION REQUEST OPTION FOR CLIENT */}
              {hasTaskerConfirmed && !hasClientConfirmed && (
                <details className="group mt-4 border-t border-emerald-200/70 pt-3 dark:border-emerald-900/60">
                  <summary className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer select-none">
                    <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
                    <span>
                      Need adjustments? Request a revision from tasker
                    </span>
                  </summary>

                  <form
                    action={async (formData: FormData) => {
                      "use server";
                      const notes = String(
                        formData.get("revisionNotes") || "",
                      ).trim();
                      if (notes) {
                        await requestTaskRevisionAction(booking.id, notes);
                      }
                    }}
                    className="mt-3 space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20"
                  >
                    <label
                      htmlFor="revisionNotes"
                      className="block text-xs font-bold text-amber-950 dark:text-amber-200"
                    >
                      What needs adjustment before payout can be released?
                    </label>
                    <textarea
                      id="revisionNotes"
                      name="revisionNotes"
                      rows={3}
                      required
                      placeholder="E.g., The surface hasn't been properly wiped down, please complete that before I release funds..."
                      className="w-full rounded-lg border border-amber-300 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 dark:border-amber-800 dark:bg-slate-900 dark:text-white"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700 active:scale-[0.98] cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Revision Request</span>
                      </button>
                    </div>
                  </form>
                </details>
              )}
            </section>
          )}

          {/* COMPLETED BANNER + WITHDRAW ACTION FOR TASKER */}
          {isWorkCompleted && (
            <section className="rounded-2xl sm:rounded-3xl border border-emerald-300 bg-emerald-50/90 p-4 sm:p-6 shadow-xs dark:border-emerald-800 dark:bg-emerald-950/40 space-y-3 sm:space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-emerald-950 dark:text-emerald-100">
                    Job Completed &amp; Escrow Payout Released!
                  </h2>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Milestone dual-verified. Escrow funds have been successfully
                    settled.
                  </p>
                </div>
              </div>

              {isTasker && (
                <div className="flex flex-col gap-3 border-t border-emerald-200/80 pt-3 dark:border-emerald-800/80 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <strong>{formattedNetPayout}</strong> has been credited to
                    your verified wallet balance.
                  </span>
                  <Link
                    href="/tasker/dashboard"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 active:scale-[0.98] sm:w-auto shrink-0"
                  >
                    <Wallet className="h-4 w-4" />
                    <span>Withdraw to Bank</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* REVIEW CARD (Rendered on completed tasks) */}
          {isWorkCompleted && (
            <BookingReviewCard
              bookingId={booking.id}
              taskerName={counterpartName}
              isClient={isClient}
              existingReview={existingReview}
            />
          )}

          {/* SCOPE OF WORK & METADATA CARD */}
          <article className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4 sm:space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Agreed Scope &amp; Job Specifications
              </h2>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {booking.agreedScope ||
                "Standard task specification agreed during quote acceptance."}
            </p>

            <dl className="grid grid-cols-1 gap-3 sm:gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50/70 p-3 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-slate-600 shadow-2xs dark:bg-slate-800 dark:text-slate-300">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Scheduled Due Date
                  </dt>
                  <dd className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {scheduledDateFormatted}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-emerald-50/50 p-3 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs dark:bg-emerald-950/80 dark:text-emerald-400">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-emerald-800/70 dark:text-emerald-400/70">
                    Net Take-Home (90%)
                  </dt>
                  <dd className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-300 truncate tabular-nums">
                    {formattedNetPayout}
                  </dd>
                </div>
              </div>
            </dl>

            {/* ACTION BAR: Dispute & Cancellation Trigger Buttons */}
            {isActive && !hasDisputeOpen && (
              <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <DisputeModal bookingId={booking.id} />
                <CancelBookingButton bookingId={booking.id} />
              </div>
            )}
          </article>

          {/* ESCROW GUARANTEE CALLOUT */}
          <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 sm:p-5 dark:border-emerald-800/60 dark:bg-emerald-950/20 space-y-1.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-950 dark:text-emerald-200">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Fintech Escrow Vault Protection</span>
            </div>
            <p className="text-xs leading-relaxed text-emerald-800/90 dark:text-emerald-300/90">
              Funds remain securely locked until work completion is inspected
              and approved. Full refund protection applies if the task cannot be
              delivered as specified.
            </p>
          </section>
        </main>

        {/* RIGHT COLUMN: Counterpart Details & Embedded Chat */}
        <aside className="space-y-4 sm:space-y-5 lg:col-span-5 min-w-0 lg:sticky lg:top-6">
          {/* Counterpart Card */}
          <section className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {isClient ? "Assigned Tasker" : "Task Client"}
            </h2>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {counterpartImage ? (
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-slate-200 shadow-2xs dark:border-slate-700">
                    <Image
                      src={counterpartImage}
                      alt={counterpartName}
                      fill
                      className="object-cover"
                      sizes="48px"
                    />
                  </div>
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-600 to-teal-800 text-base font-black text-white shadow-2xs">
                    {counterpartInitial}
                  </div>
                )}

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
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
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-900 shadow-xs transition hover:bg-emerald-100 active:scale-95 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 shrink-0"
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
            className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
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
    <div
      className="animate-pulse space-y-4 sm:space-y-6"
      aria-busy="true"
      aria-label="Loading booking workspace"
    >
      <div className="h-5 w-40 rounded-md bg-slate-200 dark:bg-slate-800" />
      <div className="h-40 sm:h-48 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-48 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-32 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-28 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-96 rounded-2xl sm:rounded-3xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export default function BookingPage({ params }: BookingPageProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 py-4 sm:py-6 lg:px-8 lg:py-8">
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}
