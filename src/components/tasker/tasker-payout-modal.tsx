// src/components/tasker/tasker-payout-modal.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  X,
  Building2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { formatMoney } from "@/lib/payments/money";

interface TaskerPayoutModalProps {
  availableBalance: number;
  savedBank?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  } | null;
}

export function TaskerPayoutModal({
  availableBalance,
  savedBank,
}: TaskerPayoutModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState(
    availableBalance > 0 ? String(availableBalance) : ""
  );
  const [bankName, setBankName] = useState(savedBank?.bankName || "");
  const [accountNumber, setAccountNumber] = useState(
    savedBank?.accountNumber || ""
  );
  const [accountName, setAccountName] = useState(savedBank?.accountName || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const numericAmount = Number(amount) || 0;
  const isSufficientBalance =
    numericAmount >= 1000 && numericAmount <= availableBalance;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount < 1000) {
      setError("Minimum withdrawal amount is ₦1,000.");
      return;
    }
    if (numericAmount > availableBalance) {
      setError("Withdrawal amount exceeds your available cleared balance.");
      return;
    }
    if (!bankName || !accountNumber || accountNumber.length < 10) {
      setError("Please provide a valid 10-digit Nigerian NUBAN account number and bank.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const res = await fetch("/api/payouts/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          bankName,
          accountNumber,
          accountName: accountName || "Tasker Account",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Payout request failed. Please try again.");
      }

      setIsSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsSuccess(false);
        router.refresh();
      }, 2000);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={availableBalance < 1000}
        onClick={() => {
          setIsOpen(true);
          setError(null);
          setIsSuccess(false);
        }}
        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Wallet className="h-4 w-4" />
        <span>Request Bank Transfer</span>
        <ArrowUpRight className="h-4 w-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-900/10 dark:bg-slate-900 dark:ring-slate-800"
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Withdraw Earnings
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Instant settlement to your Nigerian bank
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Available Pill */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50/70 p-3 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
              <span>Cleared Available Balance:</span>
              <span className="font-mono text-sm font-black">
                {formatMoney(availableBalance, "NGN")}
              </span>
            </div>

            {isSuccess ? (
              <div className="my-8 flex flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-8 w-8 animate-bounce" />
                </div>
                <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  Transfer Initiated!
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  ₦{numericAmount.toLocaleString()} is processing via Paystack/Flutterwave
                  direct bank disbursement.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Amount */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Withdrawal Amount (₦) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3.5 top-2.5 font-bold text-slate-400">
                      ₦
                    </span>
                    <input
                      type="number"
                      min={1000}
                      max={availableBalance}
                      step={500}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 25000"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-bold text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Min: ₦1,000</span>
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableBalance))}
                      className="font-bold text-[#087F5B] hover:underline"
                    >
                      Withdraw All
                    </button>
                  </div>
                </div>

                {/* Bank Name */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Select Bank <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. GTBank, Kuda, Zenith, OPay, Access"
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {/* Account Number */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      NUBAN Account <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                      placeholder="0123456789"
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Account Name
                    </label>
                    <input
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      placeholder="Account Name"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#087F5B]" />
                  <span>Zero transfer charges applied for Task4Cash taskers.</span>
                </div>

                {/* Actions */}
                <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || !isSufficientBalance}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347] disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Processing Transfer...</span>
                      </>
                    ) : (
                      <>
                        <Wallet className="h-3.5 w-3.5" />
                        <span>Withdraw ₦{numericAmount.toLocaleString()}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}