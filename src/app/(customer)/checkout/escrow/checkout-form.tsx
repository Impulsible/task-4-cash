// src/app/(customer)/checkout/escrow/checkout-form.tsx
"use client";

import { useState, useTransition } from "react";
import {
  CreditCard,
  Building2,
  Smartphone,
  ShieldCheck,
  Loader2,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { initiateEscrowPaymentAction } from "@/modules/payments/actions";

interface CheckoutFormProps {
  bookingId: string;
  formattedTotal: string;
}

type PaymentProvider = "paystack" | "flutterwave";

export function EscrowCheckoutForm({
  bookingId,
  formattedTotal,
}: CheckoutFormProps) {
  const [provider, setProvider] = useState<PaymentProvider>("paystack");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      try {
        const result = await initiateEscrowPaymentAction({
          bookingId,
          provider,
        });

        if (result?.redirectUrl) {
          window.location.href = result.redirectUrl;
        } else {
          throw new Error("Unable to generate payment link. Please try again.");
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Payment initialization failed. Please try again or switch provider."
        );
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* ── PAYMENT GATEWAY SELECTION ── */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Select Secure Payment Channel
        </legend>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* PAYSTACK OPTION */}
          <label
            htmlFor="provider-paystack"
            className={`group relative flex cursor-pointer items-start justify-between rounded-2xl border-2 p-4 transition-all duration-150 focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 dark:focus-within:ring-offset-slate-900 ${
              provider === "paystack"
                ? "border-[#087F5B] bg-emerald-50/70 shadow-xs dark:border-emerald-500 dark:bg-emerald-950/30"
                : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <input
                id="provider-paystack"
                type="radio"
                name="paymentProvider"
                value="paystack"
                checked={provider === "paystack"}
                onChange={() => setProvider("paystack")}
                className="sr-only"
              />

              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-black text-sm transition-colors ${
                  provider === "paystack"
                    ? "bg-[#087F5B] text-white"
                    : "bg-slate-900 text-white dark:bg-slate-800"
                }`}
              >
                P
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Paystack
                  </span>
                  {provider === "paystack" && (
                    <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      Popular
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Instant Debit Cards, Transfer & USSD
                </p>

                {/* Micro Channel Icons */}
                <div className="flex items-center gap-2 pt-1 text-slate-400 dark:text-slate-500">
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="shrink-0 pt-0.5">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                  provider === "paystack"
                    ? "border-[#087F5B] bg-[#087F5B] text-white"
                    : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800"
                }`}
              >
                {provider === "paystack" && (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
            </div>
          </label>

          {/* FLUTTERWAVE OPTION */}
          <label
            htmlFor="provider-flutterwave"
            className={`group relative flex cursor-pointer items-start justify-between rounded-2xl border-2 p-4 transition-all duration-150 focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 dark:focus-within:ring-offset-slate-900 ${
              provider === "flutterwave"
                ? "border-[#087F5B] bg-emerald-50/70 shadow-xs dark:border-emerald-500 dark:bg-emerald-950/30"
                : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <input
                id="provider-flutterwave"
                type="radio"
                name="paymentProvider"
                value="flutterwave"
                checked={provider === "flutterwave"}
                onChange={() => setProvider("flutterwave")}
                className="sr-only"
              />

              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-black text-xs transition-colors ${
                  provider === "flutterwave"
                    ? "bg-[#087F5B] text-white"
                    : "bg-amber-500 text-white"
                }`}
              >
                FLW
              </div>

              <div className="space-y-1">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Flutterwave
                </span>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cards, Mobile Money & Bank Payout
                </p>

                {/* Micro Channel Icons */}
                <div className="flex items-center gap-2 pt-1 text-slate-400 dark:text-slate-500">
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="shrink-0 pt-0.5">
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                  provider === "flutterwave"
                    ? "border-[#087F5B] bg-[#087F5B] text-white"
                    : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800"
                }`}
              >
                {provider === "flutterwave" && (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
            </div>
          </label>
        </div>
      </fieldset>

      {/* ── ERROR ALERT ── */}
      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {/* ── ACTION CTA BUTTON ── */}
      <div className="space-y-2.5 pt-1">
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="relative inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#087F5B] px-6 text-sm font-black text-white shadow-md transition-all hover:bg-[#066347] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F5B]"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Connecting Secure Gateway...</span>
            </>
          ) : (
            <>
              <span>Proceed to Pay {formattedTotal}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        {/* ── TRUST & SECURITY FOOTER ── */}
        <div className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>256-bit SSL Encrypted • 10% Escrow Protection</span>
        </div>
      </div>
    </form>
  );
}