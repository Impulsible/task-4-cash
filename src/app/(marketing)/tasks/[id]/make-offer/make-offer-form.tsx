/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Calculator,
} from "lucide-react";
import { submitQuoteAction } from "@/actions/quote.actions";

interface MakeOfferFormProps {
  taskId: string;
  taskTitle: string;
  budgetMin?: string | null;
  budgetMax?: string | null;
  budgetType?: string | null;
  isOwner?: boolean;
}

function toNaira(amount: number | string | null | undefined): number {
  if (amount == null) return 0;
  if (typeof amount === "number") {
    if (isNaN(amount) || amount <= 0) return 0;
    if (amount > 0 && amount <= 500) return Math.round(amount * 100);
    if (amount >= 500000) return Math.round(amount / 100);
    return Math.round(amount);
  }
  const str = String(amount).trim().toLowerCase().replace(/[₦$£€,\s]/g, "");
  if (!str) return 0;
  if (str.endsWith("k")) {
    const base = parseFloat(str.replace(/k/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }
  if (str.endsWith("m")) {
    const base = parseFloat(str.replace(/m/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }
  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return 0;
  if (num > 0 && num <= 500) return Math.round(num * 100);
  if (num >= 500000) return Math.round(num / 100);
  return Math.round(num);
}

function parseInputNaira(val: string): number {
  const clean = val.replace(/[₦,A-Za-z\s]/g, "");
  const num = parseInt(clean, 10);
  return isNaN(num) || num < 0 ? 0 : num;
}

function formatNairaDisplay(num: number): string {
  if (num <= 0) return "";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(num);
}

export function MakeOfferForm({
  taskId,
  taskTitle,
  budgetMin,
  budgetMax,
  budgetType,
  isOwner = false,
}: MakeOfferFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Form State
  const [amountStr, setAmountStr] = useState<string>("");
  const [estimatedDays, setEstimatedDays] = useState<string>("1");
  const [coverLetter, setCoverLetter] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const numericAmount = parseInputNaira(amountStr);
  const platformFee = Math.round(numericAmount * 0.1); // 10% platform fee
  const taskerTakeHome = Math.max(0, numericAmount - platformFee);

  const minNum = budgetMin ? toNaira(budgetMin) : 0;
  const maxNum = budgetMax ? toNaira(budgetMax) : 0;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, "");
    if (!raw) {
      setAmountStr("");
      return;
    }
    const val = parseInt(raw, 10);
    setAmountStr(val.toLocaleString("en-NG"));
  };

  const handleQuickBudgetFill = (amount: number) => {
    setAmountStr(amount.toLocaleString("en-NG"));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (isOwner) {
      setErrorMsg("You cannot submit an offer on your own task.");
      return;
    }

    if (numericAmount < 500) {
      setErrorMsg("Minimum offer amount is ₦500.");
      return;
    }

    if (coverLetter.trim().length < 15) {
      setErrorMsg(
        "Please write at least 15 characters explaining how you will complete this task."
      );
      return;
    }

    const formData = new FormData();
    formData.append("taskId", taskId);
    formData.append("amount", numericAmount.toString());
    formData.append("estimatedDays", estimatedDays);
    formData.append("coverLetter", coverLetter.trim());

    startTransition(async () => {
      try {
        const result = await submitQuoteAction(null, formData);
        if (result?.error) {
          setErrorMsg(result.error);
        } else if (result?.success) {
          setSuccessMsg(
            "Your offer has been submitted! Redirecting to task..."
          );
          setTimeout(() => {
            router.push(`/tasks/${taskId}?offerSubmitted=true`);
            router.refresh();
          }, 1500);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred. Please try again.";
        setErrorMsg(message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Alert Banners */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-300 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Offer Price Input */}
      <div>
        <label
          htmlFor="offer-amount"
          className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200"
        >
          <span>Your Total Bid / Price (₦)</span>
          <span className="text-[11px] font-medium text-slate-500">
            Whole Naira (Min ₦500)
          </span>
        </label>

        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 font-bold text-slate-500">
            ₦
          </span>
          <input
            id="offer-amount"
            type="text"
            inputMode="numeric"
            disabled={isPending || isOwner}
            placeholder="e.g. 15,000"
            value={amountStr}
            onChange={handleAmountChange}
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-4 pl-8 text-sm font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden disabled:bg-slate-100 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
            required
          />
        </div>

        {/* Quick Budget Chips */}
        {minNum > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-medium text-slate-500">
              Quick Match:
            </span>
            <button
              type="button"
              onClick={() => handleQuickBudgetFill(minNum)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 cursor-pointer"
            >
              ₦{minNum.toLocaleString()} (Min)
            </button>
            {maxNum > 0 && maxNum !== minNum && (
              <button
                type="button"
                onClick={() => handleQuickBudgetFill(maxNum)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 cursor-pointer"
              >
                ₦{maxNum.toLocaleString()} (Max)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dynamic Payout Calculator Breakdown */}
      {numericAmount >= 500 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 text-xs dark:border-navy-700 dark:bg-navy-950/60">
          <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
            <Calculator className="h-3.5 w-3.5 text-emerald-600" />
            <span>Earnings & Fee Breakdown</span>
          </div>

          <div className="mt-2 space-y-1.5 border-t border-slate-200/80 pt-2 dark:border-navy-800">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Customer total charge</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {formatNairaDisplay(numericAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Platform service fee (10%)</span>
              <span className="font-mono text-slate-600 dark:text-slate-400">
                - {formatNairaDisplay(platformFee)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-1.5 font-bold text-emerald-700 dark:border-navy-700 dark:text-emerald-400">
              <span>Your net payout</span>
              <span className="font-mono text-sm font-extrabold">
                {formatNairaDisplay(taskerTakeHome)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Timeline Selector */}
      <div>
        <label
          htmlFor="estimated-days"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
        >
          <Clock className="h-3.5 w-3.5 text-emerald-600" />
          <span>Delivery Timeline</span>
        </label>
        <select
          id="estimated-days"
          disabled={isPending || isOwner}
          value={estimatedDays}
          onChange={(e) => setEstimatedDays(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden disabled:bg-slate-100 dark:border-navy-700 dark:bg-navy-950 dark:text-white cursor-pointer"
        >
          <option value="1">Within 24 Hours (1 Day)</option>
          <option value="2">2 Days</option>
          <option value="3">3 Days</option>
          <option value="5">Within 5 Days</option>
          <option value="7">1 Week (7 Days)</option>
          <option value="14">2 Weeks</option>
          <option value="30">Within 1 Month</option>
        </select>
      </div>

      {/* Cover Letter / Pitch Textarea */}
      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="cover-letter"
            className="text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            Your Pitch & Approach
          </label>
          <span className="text-[11px] font-medium text-slate-500">
            {coverLetter.length} chars
          </span>
        </div>

        <textarea
          id="cover-letter"
          rows={4}
          disabled={isPending || isOwner}
          placeholder="Introduce yourself, your relevant experience, and what materials or steps you will use to finish this job safely..."
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden disabled:bg-slate-100 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
          required
        />

        <p className="mt-1 text-[11px] text-slate-500">
          Tip: Mention past similar tasks, tools you own, and when you can start.
        </p>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isPending || isOwner || numericAmount < 500}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Submitting Offer...</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            <span>
              Send Offer of{" "}
              {numericAmount > 0 ? formatNairaDisplay(numericAmount) : "₦0"}
            </span>
          </>
        )}
      </button>
    </form>
  );
}