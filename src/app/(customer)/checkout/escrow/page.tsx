import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect, RedirectType } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getBookingDetail } from "@/modules/bookings/service";
import { formatMoney } from "@/lib/payments/money";
import { initiateEscrowPaymentAction } from "@/modules/payments/actions";
import {
  ShieldCheck,
  Lock,
  ArrowLeft,
  Calendar,
  CreditCard,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  BadgeCheck,
  Zap,
} from "lucide-react";

export const metadata = {
  title: "Fund Escrow Deposit | TASK 4 CASH Lagos",
  description: "Secure escrow deposit for your task booking.",
};

interface EscrowCheckoutPageProps {
  searchParams: Promise<{ bookingId?: string; error?: string }>;
}

async function CheckoutContent({
  searchParams,
}: {
  searchParams: Promise<{ bookingId?: string; error?: string }>;
}) {
  // Signal dynamic request context to Next.js 15 App Router
  await connection();

  const { bookingId, error } = await searchParams;
  if (!bookingId) {
    redirect("/dashboard", RedirectType.replace);
  }

  const user = await getCurrentUser();
  if (!user?.id) {
    const returnPath = `/checkout/escrow?bookingId=${encodeURIComponent(bookingId)}`;
    redirect(`/login?callbackUrl=${encodeURIComponent(returnPath)}`, RedirectType.replace);
  }

  let booking: Awaited<ReturnType<typeof getBookingDetail>> | null = null;
  try {
    booking = await getBookingDetail(bookingId);
  } catch (err) {
    console.error("[EscrowCheckout] Failed to load booking details:", err);
    notFound();
  }

  if (!booking) notFound();

  // Validate only the client who created the booking can checkout
  if (booking.customerId !== user.id) {
    redirect("/dashboard", RedirectType.replace);
  }

  // If already funded, send directly to workspace
  if (["confirmed", "in_progress", "completed"].includes(booking.status)) {
    redirect(`/bookings/${booking.id}`, RedirectType.replace);
  }

  const currency = booking.currency || "NGN";
  const rawAgreedPrice = Math.max(0, Number(booking.agreedPrice || 0));

  // 10% Platform Escrow Fee Breakdown
  const ESCROW_FEE_RATE = 0.1;
  const escrowFeeAmount = Math.round(rawAgreedPrice * ESCROW_FEE_RATE);
  const netTaskerPayout = Math.max(0, rawAgreedPrice - escrowFeeAmount);

  const formattedTotal = formatMoney(rawAgreedPrice, currency);
  const formattedFee = formatMoney(escrowFeeAmount, currency);
  const formattedNet = formatMoney(netTaskerPayout, currency);

  const scheduledDateFormatted = booking.scheduledDate
    ? new Intl.DateTimeFormat("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Lagos",
      }).format(new Date(booking.scheduledDate))
    : "Flexible schedule";

  const taskerName = booking.tasker?.name || "Assigned Tasker";
  const taskerImage = booking.tasker?.image;
  const taskerInitial = (taskerName.charAt(0) || "T").toUpperCase();
  const isTaskerVerified = Boolean(booking.tasker?.isVerified);

  return (
    <div className="space-y-6">
      {/* ── BREADCRUMB & HEADER ── */}
      <header className="space-y-3">
        <div>
          <Link
            href={`/bookings/${booking.id}`}
            className="group inline-flex min-h-11 items-center gap-2 text-xs font-bold text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Booking Workspace</span>
          </Link>
        </div>

        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                Escrow Checkout
              </span>
              <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                #{booking.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-black text-slate-900 dark:text-white sm:text-2xl lg:text-3xl">
              Fund Escrow Deposit
            </h1>
          </div>

          <div className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 self-start sm:self-auto">
            <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>256-Bit Encrypted Vault</span>
          </div>
        </div>
      </header>

      {/* ── ERROR BANNER (IF ANY) ── */}
      {error && (
        <section
          role="alert"
          aria-live="polite"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs font-bold text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <p className="leading-relaxed">
            Payment initialization failed: {decodeURIComponent(error)}
          </p>
        </section>
      )}

      {/* ── MAIN RESPONSIVE 2-COLUMN GRID (NO NESTED <MAIN>) ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column (7 cols): Payment Breakdown & Gateway Selection */}
        <div className="space-y-5 lg:col-span-7 min-w-0">
          {/* How Escrow Works Banner */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs dark:border-emerald-800/80 dark:bg-emerald-950/30 sm:p-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  How Escrow Protects Your Money
                </h2>
                <p className="text-xs leading-relaxed text-emerald-800/90 dark:text-emerald-300/90 sm:text-sm">
                  Your funds are held securely in the double-entry escrow vault.
                  Money is <strong>only released</strong> after you inspect the
                  finished work and both you and {taskerName} confirm
                  satisfaction.
                </p>
              </div>
            </div>
          </section>

          {/* Payment Gateways Form */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 space-y-5">
            <form
              action={async (formData: FormData) => {
                "use server";
                const selectedGateway = String(
                  formData.get("gateway") || "paystack",
                );
                const provider: "paystack" | "flutterwave" =
                  selectedGateway === "flutterwave"
                    ? "flutterwave"
                    : "paystack";

                let redirectUrl = "";
                let errorMessage = "";

                try {
                  const result = await initiateEscrowPaymentAction({
                    bookingId: booking.id,
                    provider,
                  });
                  redirectUrl = result.redirectUrl;
                } catch (err) {
                  errorMessage =
                    err instanceof Error
                      ? err.message
                      : "Could not start payment";
                }

                if (redirectUrl) {
                  redirect(redirectUrl);
                } else {
                  redirect(
                    `/checkout/escrow?bookingId=${encodeURIComponent(booking.id)}&error=${encodeURIComponent(
                      errorMessage || "Could not start payment",
                    )}`,
                  );
                }
              }}
              className="space-y-5"
            >
              <fieldset className="space-y-3">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Select Secure Gateway
                </legend>

                <div className="space-y-3">
                  {/* Paystack Option */}
                  <label className="group relative flex cursor-pointer items-start justify-between rounded-2xl border-2 p-4 transition-all duration-150 has-checked:border-emerald-600 has-checked:bg-emerald-50/70 border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:has-checked:border-emerald-500 dark:has-checked:bg-emerald-950/30 focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 dark:focus-within:ring-offset-slate-900">
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="gateway"
                        value="paystack"
                        defaultChecked
                        className="mt-1 h-4 w-4 accent-emerald-600"
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Paystack
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                            Recommended
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Debit Card (Visa / Mastercard / Verve), Bank Transfer & USSD
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Instant
                    </span>
                  </label>

                  {/* Flutterwave Option */}
                  <label className="group relative flex cursor-pointer items-start justify-between rounded-2xl border-2 p-4 transition-all duration-150 has-checked:border-emerald-600 has-checked:bg-emerald-50/70 border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:has-checked:border-emerald-500 dark:has-checked:bg-emerald-950/30 focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 dark:focus-within:ring-offset-slate-900">
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="gateway"
                        value="flutterwave"
                        className="mt-1 h-4 w-4 accent-emerald-600"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Flutterwave
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Cards, Bank Account, Barter & Mobile Money
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-slate-400">
                      Instant
                    </span>
                  </label>

                  {/* Sandbox / Demo Option */}
                  <label className="group relative flex cursor-pointer items-start justify-between rounded-2xl border-2 p-4 transition-all duration-150 has-checked:border-indigo-600 has-checked:bg-indigo-50/70 border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:has-checked:border-indigo-500 dark:has-checked:bg-indigo-950/30 focus-within:ring-2 focus-within:ring-indigo-600 focus-within:ring-offset-2 dark:focus-within:ring-offset-slate-900">
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="gateway"
                        value="sandbox"
                        className="mt-1 h-4 w-4 accent-indigo-600"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Direct Deposit (Sandbox / Demo)
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Simulate instant vault funding without external gateway
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      Test
                    </span>
                  </label>
                </div>
              </fieldset>

              {/* Submit CTA */}
              <button
                type="submit"
                className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-sm font-black text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>Pay {formattedTotal} into Escrow</span>
              </button>
            </form>

            <div className="rounded-xl bg-slate-50 p-3.5 text-center dark:bg-slate-800/50">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                💬 <strong>Direct communication & contact exchange</strong> will
                be unlocked in your workspace as soon as payment is confirmed.
              </p>
            </div>
          </section>

          {/* Guarantee Badges */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                100% Refund Guarantee
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Dual-Confirmation Release
              </span>
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): Order Summary & Task Details */}
        <aside className="space-y-4 lg:col-span-5 min-w-0 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Booking Summary
            </h2>

            {/* Task Title & Schedule */}
            <div className="border-b border-slate-100 pb-4 dark:border-slate-800 space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {booking.taskTitle ?? "Task Booking"}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{scheduledDateFormatted}</span>
              </div>
            </div>

            {/* Assigned Tasker Card */}
            <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4 dark:border-slate-800">
              {taskerImage ? (
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 shadow-xs dark:border-slate-700">
                  <Image
                    src={taskerImage}
                    alt={taskerName}
                    width={44}
                    height={44}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-xs">
                  {taskerInitial}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {taskerName}
                  </span>
                  {isTaskerVerified && (
                    <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {isTaskerVerified ? "Verified Tasker" : "Assigned Tasker"}
                </span>
              </div>
            </div>

            {/* Semantic Price Calculations */}
            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt>Tasker Net Payout (90%)</dt>
                <dd className="font-bold text-slate-900 dark:text-white">
                  {formattedNet}
                </dd>
              </div>

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt>10% Escrow Protection Fee</dt>
                <dd className="font-bold text-slate-900 dark:text-white">
                  {formattedFee}
                </dd>
              </div>

              <div className="border-t border-slate-100 pt-3 dark:border-slate-800 flex items-center justify-between font-black text-slate-900 dark:text-white">
                <dt className="text-sm">Total Escrow Deposit</dt>
                <dd className="text-lg text-emerald-700 dark:text-emerald-400">
                  {formattedTotal}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

function EscrowCheckoutSkeleton() {
  return (
    <div
      className="animate-pulse space-y-6"
      aria-busy="true"
      aria-label="Loading checkout"
    >
      {/* Back button */}
      <div className="h-5 w-36 rounded-md bg-slate-200 dark:bg-slate-800" />

      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-6 w-28 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-60 rounded-md bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-8 w-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* 2-col Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export default async function EscrowCheckoutPage({
  searchParams,
}: EscrowCheckoutPageProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      <Suspense fallback={<EscrowCheckoutSkeleton />}>
        <CheckoutContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}