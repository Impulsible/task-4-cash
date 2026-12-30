import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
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
  const { bookingId, error } = await searchParams;
  if (!bookingId) {
    redirect("/dashboard");
  }

  const user = await getCurrentUser();
  if (!user || !user.id) {
    redirect(`/login?callbackUrl=/checkout/escrow?bookingId=${bookingId}`);
  }

  const booking = await getBookingDetail(bookingId);
  if (!booking) notFound();

  // Validate only the client who created the booking can checkout
  if (booking.customerId !== user.id) {
    redirect("/dashboard");
  }

  // If already funded, send directly to workspace
  if (["confirmed", "in_progress", "completed"].includes(booking.status)) {
    redirect(`/bookings/${booking.id}`);
  }

  const currency = booking.currency || "NGN";
  const rawAgreedPrice = Math.max(0, Number(booking.agreedPrice || 0));

  // 10% Platform Escrow Fee Breakdown (Retained for customer protection & insurance)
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
    <div className="mx-auto max-w-4xl px-3 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* ── BREADCRUMB & HEADER ── */}
      <div>
        <Link
          href={`/bookings/${booking.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Booking</span>
        </Link>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Escrow Checkout
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-400">
                #{booking.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Fund Escrow Deposit
            </h1>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-[#087F5B] dark:text-emerald-400">
            <Lock className="h-4 w-4" />
            <span>256-Bit Encrypted Escrow Vault</span>
          </div>
        </div>
      </div>

      {/* ── ERROR BANNER (IF ANY) ── */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-bold text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>Payment initialization failed: {decodeURIComponent(error)}</span>
        </div>
      )}

      {/* ── MAIN 2-COLUMN LAYOUT ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column (7 cols): Payment Breakdown & Payment Gateway Selection */}
        <div className="space-y-5 lg:col-span-7">
          {/* How Escrow Works Banner */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/80 dark:bg-emerald-950/30">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                  How Escrow Protects Your Money
                </h3>
                <p className="text-[11px] leading-relaxed text-emerald-800/90 dark:text-emerald-300/90">
                  Your funds are held securely in the double-entry escrow vault. Money is{" "}
                  <strong>only released</strong> after you inspect the finished work and both you and{" "}
                  {taskerName} confirm completion.
                </p>
              </div>
            </div>
          </div>

          {/* Payment Gateways Form */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Select Payment Gateway
            </h2>

            <form
              action={async (formData: FormData) => {
                "use server";
                const selectedGateway = String(formData.get("gateway") || "paystack");
                const provider: "paystack" | "flutterwave" =
                  selectedGateway === "flutterwave" ? "flutterwave" : "paystack";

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
                    err instanceof Error ? err.message : "Could not start payment";
                }

                if (redirectUrl) {
                  redirect(redirectUrl);
                } else {
                  redirect(
                    `/checkout/escrow?bookingId=${booking.id}&error=${encodeURIComponent(
                      errorMessage || "Could not start payment"
                    )}`
                  );
                }
              }}
              className="space-y-4"
            >
              <div className="space-y-2.5">
                {/* Paystack Option */}
                <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-emerald-600 bg-emerald-50/40 p-3.5 transition hover:bg-emerald-50/80 dark:bg-emerald-950/20 dark:border-emerald-700">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="gateway"
                      value="paystack"
                      defaultChecked
                      className="accent-[#087F5B] h-4 w-4"
                    />
                    <div>
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <CreditCard className="h-3.5 w-3.5 text-[#087F5B]" />
                        <span>Paystack</span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                          Recommended
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Debit Card (Visa / Mastercard / Verve), Bank Transfer & USSD
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    Instant
                  </span>
                </label>

                {/* Flutterwave Option */}
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="gateway"
                      value="flutterwave"
                      className="accent-[#087F5B] h-4 w-4"
                    />
                    <div>
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <Smartphone className="h-3.5 w-3.5 text-amber-600" />
                        <span>Flutterwave</span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Card, Bank Account, Barter & Mobile Money
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">Instant</span>
                </label>

                {/* Instant Sandbox / Demo Card Option */}
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="gateway"
                      value="sandbox"
                      className="accent-[#087F5B] h-4 w-4"
                    />
                    <div>
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-700 dark:text-slate-300">
                        <Zap className="h-3.5 w-3.5 text-indigo-500" />
                        <span>Direct Escrow Deposit (Sandbox / Demo)</span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Simulate instant vault funding without external gateway
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    Test
                  </span>
                </label>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="w-full inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#087F5B] px-6 text-sm font-black text-white shadow-md transition hover:bg-[#066347] active:scale-[0.99] cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>Pay {formattedTotal} into Escrow</span>
              </button>
            </form>

            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/50">
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                💬 <strong>Direct communication & contact exchange</strong> will be unlocked in your booking workspace as soon as payment is confirmed.
              </p>
            </div>
          </div>

          {/* Guarantee Badges */}
          <div className="grid grid-cols-2 gap-3 text-slate-600 dark:text-slate-300">
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#087F5B] shrink-0" />
              <span className="text-[11px] font-bold">100% Refund Guarantee</span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 flex items-center gap-2.5">
              <BadgeCheck className="h-4 w-4 text-[#087F5B] shrink-0" />
              <span className="text-[11px] font-bold">Dual-Confirmation Release</span>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Order Summary & Task Details */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Booking Summary
            </h2>

            {/* Task Title & Schedule */}
            <div className="border-b border-slate-100 pb-3.5 dark:border-slate-800 space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {booking.taskTitle ?? "Task Booking"}
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>{scheduledDateFormatted}</span>
              </div>
            </div>

            {/* Assigned Tasker Card */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
              {taskerImage ? (
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 shadow-2xs dark:border-slate-700">
                  <Image
                    src={taskerImage}
                    alt={taskerName}
                    width={40}
                    height={40}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-sm font-bold text-white shadow-2xs">
                  {taskerInitial}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {taskerName}
                  </span>
                  {isTaskerVerified && (
                    <BadgeCheck className="h-3.5 w-3.5 text-[#087F5B] shrink-0" />
                  )}
                </div>
                <span className="text-[10px] text-slate-400">
                  {isTaskerVerified ? "Verified Tasker" : "Assigned Tasker"}
                </span>
              </div>
            </div>

            {/* Price Calculations */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Tasker Net Payout (90%)</span>
                <span className="font-bold">{formattedNet}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>10% Escrow Protection Fee</span>
                <span className="font-bold">{formattedFee}</span>
              </div>
              <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800 flex justify-between text-sm font-black text-slate-900 dark:text-white">
                <span>Total Escrow Deposit</span>
                <span className="text-base text-emerald-700 dark:text-emerald-400">
                  {formattedTotal}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function EscrowCheckoutPage({
  searchParams,
}: EscrowCheckoutPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 text-center animate-pulse space-y-4">
          <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl mx-auto" />
        </div>
      }
    >
      <CheckoutContent searchParams={searchParams} />
    </Suspense>
  );
}