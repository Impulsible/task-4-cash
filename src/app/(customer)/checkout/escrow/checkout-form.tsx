// src/app/(customer)/checkout/escrow/checkout-form.tsx
"use client";

import { useState, useTransition } from "react";
import { CreditCard, Building2, Smartphone, ShieldCheck, Loader2, ArrowRight } from "lucide-react";
import { initiateEscrowPaymentAction } from "@/modules/payments/actions";

interface CheckoutFormProps {
  bookingId: string;
  formattedTotal: string;
}

export function EscrowCheckoutForm({ bookingId, formattedTotal }: CheckoutFormProps) {
  const [provider, setProvider] = useState<"paystack" | "flutterwave">("paystack");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const result = await initiateEscrowPaymentAction({
          bookingId,
          provider,
        });

        if (result.redirectUrl) {
          window.location.href = result.redirectUrl;
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Payment initialization failed.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* PAYSTACK OPTION */}
        <label
          onClick={() => setProvider("paystack")}
          className={`flex cursor-pointer items-center justify-between rounded-2xl border-2 p-3.5 transition ${
            provider === "paystack"
              ? "border-[#087F5B] bg-emerald-50/60 dark:bg-emerald-950/20"
              : "border-slate-200 hover:border-slate-300 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white font-black text-xs">
              P
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Paystack</p>
              <p className="text-[10px] text-slate-500">Cards, Transfer, USSD</p>
            </div>
          </div>
          <input
            type="radio"
            name="provider"
            checked={provider === "paystack"}
            onChange={() => setProvider("paystack")}
            className="accent-[#087F5B] h-4 w-4"
          />
        </label>

        {/* FLUTTERWAVE OPTION */}
        <label
          onClick={() => setProvider("flutterwave")}
          className={`flex cursor-pointer items-center justify-between rounded-2xl border-2 p-3.5 transition ${
            provider === "flutterwave"
              ? "border-[#087F5B] bg-emerald-50/60 dark:bg-emerald-950/20"
              : "border-slate-200 hover:border-slate-300 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white font-black text-xs">
              FLW
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Flutterwave</p>
              <p className="text-[10px] text-slate-500">Cards, Mobile Money</p>
            </div>
          </div>
          <input
            type="radio"
            name="provider"
            checked={provider === "flutterwave"}
            onChange={() => setProvider("flutterwave")}
            className="accent-[#087F5B] h-4 w-4"
          />
        </label>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#087F5B] px-6 text-sm font-black text-white shadow-md transition hover:bg-[#066347] active:scale-[0.99] disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Connecting Secure Gateway...</span>
          </>
        ) : (
          <>
            <span>Proceed to Pay {formattedTotal}</span>
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}