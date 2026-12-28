"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Calculator,
  ShieldCheck,
  TrendingUp,
  Zap,
  ArrowLeft,
} from "lucide-react";
import { submitApplicationAction } from "@/actions/applications.actions";

export interface MakeOfferFormProps {
  taskId: string;
  taskTitle?: string;
  budgetMin?: string | number | null;
  budgetMax?: string | number | null;
  budgetType?: string | null;
  isOwner?: boolean;
  initialAmount?: number;
  initialDays?: string;
  initialPitch?: string;
  isUpdate?: boolean;
}

function parseInputNaira(val: string): number {
  const clean = val.replace(/[₦,A-Za-z\s]/g, "");
  const num = parseInt(clean, 10);
  return isNaN(num) || num < 0 ? 0 : num;
}

function formatNairaDisplay(num: number): string {
  if (num <= 0) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(num);
}

const PITCH_STARTERS = [
  "⚡ Available to start immediately upon acceptance",
  "🔧 Fully equipped with all professional tools required",
  "⭐ Certified tasker with 4+ years of verified industry experience",
  "📍 Located close to the project area for fast delivery",
];

export function MakeOfferForm({
  taskId,
  budgetMin,
  budgetMax,
  isOwner = false,
  initialAmount,
  initialDays = "1",
  initialPitch = "",
  isUpdate = false,
}: MakeOfferFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [amountStr, setAmountStr] = useState<string>(
    initialAmount && initialAmount > 0
      ? initialAmount.toLocaleString("en-NG")
      : "",
  );
  const [estimatedDays, setEstimatedDays] = useState<string>(
    initialDays.replace(/[^0-9]/g, "") || "1",
  );
  const [coverLetter, setCoverLetter] = useState<string>(initialPitch);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const numericAmount = parseInputNaira(amountStr);
  const platformFee = Math.round(numericAmount * 0.1); // 10% platform escrow fee
  const taskerTakeHome = Math.max(0, numericAmount - platformFee);

  const minNum =
    typeof budgetMin === "number" ? budgetMin : Number(budgetMin) || 0;
  const maxNum =
    typeof budgetMax === "number" ? budgetMax : Number(budgetMax) || 0;
  const midNum =
    minNum > 0 && maxNum > minNum ? Math.round((minNum + maxNum) / 2) : 0;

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

  const handleAddStarter = (snippet: string) => {
    if (coverLetter.includes(snippet)) return;
    setCoverLetter((prev) => (prev ? `${prev}\n• ${snippet}` : `• ${snippet}`));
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

    if (coverLetter.trim().length < 10) {
      setErrorMsg(
        "Please write at least 10 characters explaining how you will complete this task.",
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
        const result = await submitApplicationAction(formData);
        if (result?.error) {
          setErrorMsg(result.error);
        } else if (result?.success) {
          setSuccessMsg(
            result.message ||
              (isUpdate
                ? "Your proposal has been updated! Refreshing..."
                : "Your proposal has been submitted! Redirecting to task..."),
          );
          setTimeout(() => {
            router.push(`/tasks/${taskId}?offerSubmitted=true`);
            router.refresh();
          }, 1200);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected network error occurred. Please try again.";
        setErrorMsg(message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Alert Notifications */}
      {errorMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-semibold text-rose-900 dark:text-rose-200 animate-in fade-in duration-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="flex-1 leading-relaxed">{errorMsg}</div>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-xs font-semibold text-emerald-900 dark:text-emerald-200 animate-in fade-in duration-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="flex-1 leading-relaxed">{successMsg}</div>
        </div>
      )}

      {/* STEP 1: Financial Terms */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#087F5B] text-xs font-bold text-white">
              1
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Financial Terms & Proposed Price
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">
            Min Bid: ₦500
          </span>
        </div>

        <div>
          <label
            htmlFor="offer-amount"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
          >
            Your Total Proposed Price (NGN){" "}
            <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 font-black text-slate-400 text-lg sm:text-xl">
              ₦
            </span>
            <input
              id="offer-amount"
              type="text"
              inputMode="numeric"
              disabled={isPending || isOwner}
              placeholder="e.g. 500,000"
              value={amountStr}
              onChange={handleAmountChange}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 py-3.5 pr-4 pl-10 text-lg sm:text-xl font-black text-slate-900 dark:text-white placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none transition-all disabled:opacity-50"
              required
            />
          </div>
        </div>

        {/* Quick Budget Match */}
        {(minNum > 0 || maxNum > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Quick Match:
            </span>
            {minNum > 0 && (
              <button
                type="button"
                onClick={() => handleQuickBudgetFill(minNum)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
              >
                Min: ₦{minNum.toLocaleString()}
              </button>
            )}
            {midNum > 0 && (
              <button
                type="button"
                onClick={() => handleQuickBudgetFill(midNum)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
              >
                Mid: ₦{midNum.toLocaleString()}
              </button>
            )}
            {maxNum > 0 && maxNum !== minNum && (
              <button
                type="button"
                onClick={() => handleQuickBudgetFill(maxNum)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-300 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
              >
                Max: ₦{maxNum.toLocaleString()}
              </button>
            )}
          </div>
        )}

        {/* Structured Escrow Fee Schedule */}
        {numericAmount >= 500 && (
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-xs">
            <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 px-4 py-2.5 font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                <Calculator className="h-3.5 w-3.5 text-[#087F5B] dark:text-emerald-400" />
                Escrow Breakdown
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded">
                10% Platform Fee
              </span>
            </div>

            <table className="w-full text-left">
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                <tr>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 font-medium">
                    Customer Escrow Deposit (Gross Bid)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                    {formatNairaDisplay(numericAmount)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 font-medium">
                    Platform & Payment Escrow Protection (-10%)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-500 dark:text-slate-400">
                    - {formatNairaDisplay(platformFee)}
                  </td>
                </tr>
                <tr className="bg-emerald-50/80 dark:bg-emerald-950/40 font-bold">
                  <td className="px-4 py-3 text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#087F5B] dark:text-emerald-400" />
                    <span>Your Net Take-Home Bank Payout</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-sm sm:text-base font-black text-[#087F5B] dark:text-emerald-400">
                    {formatNairaDisplay(taskerTakeHome)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* STEP 2: Execution Timeline */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#087F5B] text-xs font-bold text-white">
            2
          </span>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Estimated Delivery Timeline
          </h3>
        </div>

        <div>
          <label
            htmlFor="estimated-days"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
          >
            How fast can you finish this errand?{" "}
            <span className="text-rose-500">*</span>
          </label>
          <select
            id="estimated-days"
            disabled={isPending || isOwner}
            value={estimatedDays}
            onChange={(e) => setEstimatedDays(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 py-3 px-3.5 text-sm font-semibold text-slate-900 dark:text-white focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none transition-all disabled:opacity-50 cursor-pointer"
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
      </div>

      {/* STEP 3: Proposal Pitch */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#087F5B] text-xs font-bold text-white">
              3
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Your Pitch & Execution Strategy
            </h3>
          </div>
          <span
            className={`text-xs font-semibold ${
              coverLetter.trim().length >= 10
                ? "text-[#087F5B] dark:text-emerald-400"
                : "text-slate-400"
            }`}
          >
            {coverLetter.trim().length} / 10 min chars
          </span>
        </div>

        <div>
          <label
            htmlFor="cover-letter"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
          >
            Cover Note & Experience Summary{" "}
            <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="cover-letter"
            rows={4}
            disabled={isPending || isOwner}
            placeholder="Introduce yourself, mention your relevant tools or experience, and explain how you will get the job done right..."
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none transition-all disabled:opacity-50 resize-y leading-relaxed"
            required
          />
        </div>

        {/* Talking points snippet pills */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Suggested Talking Points:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PITCH_STARTERS.map((snippet, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAddStarter(snippet)}
                className="text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-400 text-slate-600 dark:text-slate-400 rounded-lg px-2.5 py-1 transition-colors border border-transparent hover:border-emerald-200 dark:hover:border-emerald-800"
              >
                + {snippet}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SUBMISSION BAR */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-3">
          {isUpdate && (
            <Link
              href={`/tasks/${taskId}/make-offer`}
              className="px-4 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Cancel</span>
            </Link>
          )}

          <button
            type="submit"
            disabled={isPending || isOwner || numericAmount < 500}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#087F5B] hover:bg-[#066347] active:scale-[0.99] py-3.5 px-6 text-sm sm:text-base font-bold text-white shadow-md shadow-emerald-950/10 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>
                  {isUpdate ? "Updating Proposal..." : "Submitting Proposal..."}
                </span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>
                  {isUpdate ? "Update Offer to " : "Submit Offer of "}
                  {numericAmount > 0 ? formatNairaDisplay(numericAmount) : "₦0"}
                </span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-xl border border-emerald-100 dark:border-emerald-950 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 text-xs text-emerald-900 dark:text-emerald-300 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[#087F5B] dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-emerald-800/90 dark:text-emerald-400/90 leading-relaxed">
            <strong>Errands.ng Escrow Shield:</strong> When the client accepts
            your proposal, their funds are locked in secure escrow before you
            start. Once you deliver and the client confirms, payout transfers to
            your verified bank account.
          </p>
        </div>
      </div>
    </form>
  );
}
