"use client";

import * as React from "react";
import { useState, useId, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  AlertCircle,
  ShieldCheck,
  Banknote,
  Clock,
  Sparkles,
} from "lucide-react";
import * as applicationActions from "@/modules/applications/actions";

export interface ApplicationFormProps {
  taskId: string;
  taskBudgetMax?: number | null;
  currency?: string;
  onSuccess?: () => void;
}

// Resilient Server Action resolver (supports direct and named exports)
type ApplicationActionFn = (
  formData: FormData
) => Promise<{ success: boolean; error?: string }>;

const resolvedApplyAction: ApplicationActionFn | undefined =
  (applicationActions as Record<string, unknown>).applyToTaskAction as ApplicationActionFn ||
  (applicationActions as Record<string, unknown>).createApplicationAction as ApplicationActionFn ||
  (applicationActions as Record<string, unknown>).submitApplicationAction as ApplicationActionFn ||
  Object.entries(applicationActions).find(
    ([name, action]) =>
      /apply|application/i.test(name) && typeof action === "function"
  )?.[1] as ApplicationActionFn | undefined;

const PROPOSAL_STARTERS = [
  "I have 5+ years of verified experience and can complete this today.",
  "Equipped with all industrial tools and technical equipment.",
  "LASG / Trade certified professional with 100% completion rate.",
];

export function ApplicationForm({
  taskId,
  taskBudgetMax,
  currency = "NGN",
  onSuccess,
}: ApplicationFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form states for dynamic take-home fee calculation
  const initialAmount = taskBudgetMax ? Math.round(taskBudgetMax / 100) : "";
  const [proposedPrice, setProposedPrice] = useState<number | "">(initialAmount);
  const [proposalText, setProposalText] = useState<string>("");

  const priceInputId = useId();
  const durationInputId = useId();
  const proposalInputId = useId();

  // Financial Ledger Calculations (90% Net Tasker Take-Home, 10% Platform Fee)
  const numericPrice = typeof proposedPrice === "number" ? proposedPrice : 0;
  const platformFee = Math.round(numericPrice * 0.1);
  const netEarnings = Math.max(0, numericPrice - platformFee);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(val);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    const amountVal = Number(formData.get("proposedPrice"));
    const proposalVal = String(formData.get("proposal") || "").trim();

    if (isNaN(amountVal) || amountVal < 500) {
      setError("Please propose a minimum price of at least ₦500.");
      return;
    }

    if (proposalVal.length < 20) {
      setError("Please write at least 20 characters explaining your approach and qualifications.");
      return;
    }

    startTransition(async () => {
      try {
        if (!resolvedApplyAction) {
          setError("Application service is temporarily unavailable. Please refresh.");
          return;
        }

        const result = await resolvedApplyAction(formData);

        if (!result?.success) {
          setError(result?.error || "Failed to submit quote proposal. Please try again.");
          return;
        }

        if (onSuccess) {
          onSuccess();
        } else {
          router.refresh();
        }
      } catch (err: unknown) {
        console.error("[APPLICATION_SUBMIT_ERROR]:", err);
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while submitting your proposal."
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="taskId" value={taskId} />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Proposed Price & Duration Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={priceInputId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Your Quote ({currency}) <span className="text-emerald-600 dark:text-emerald-400">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              ₦
            </span>
            <input
              id={priceInputId}
              name="proposedPrice"
              type="number"
              min={500}
              step={100}
              required
              disabled={isPending}
              value={proposedPrice}
              onChange={(e) => {
                const val = e.target.value;
                setProposedPrice(val === "" ? "" : Number(val));
              }}
              placeholder="e.g. 15000"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3.5 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 disabled:opacity-60"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={durationInputId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Estimated Duration <span className="font-normal text-slate-400">(Optional)</span>
          </label>
          <div className="relative">
            <Clock
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id={durationInputId}
              name="estimatedDuration"
              type="text"
              disabled={isPending}
              placeholder="e.g. 2 hours, 1 day"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 disabled:opacity-60"
            />
          </div>
        </div>
      </div>

      {/* Dynamic Payout Breakdown Box */}
      {numericPrice > 0 && (
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Client Proposed Total</span>
            <span className="font-mono">{formatCurrency(numericPrice)}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Platform Service Fee (10%)</span>
            <span className="font-mono">- {formatCurrency(platformFee)}</span>
          </div>
          <div className="border-t border-emerald-200 dark:border-emerald-900/80 pt-2 flex items-center justify-between text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-300">
            <span className="flex items-center gap-1.5">
              <Banknote className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Your Estimated Payout (90%)</span>
            </span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400">
              {formatCurrency(netEarnings)}
            </span>
          </div>
        </div>
      )}

      {/* Pitch Starters */}
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Quick Pitch Suggestions:</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PROPOSAL_STARTERS.map((starter, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isPending}
              onClick={() =>
                setProposalText((prev) =>
                  prev ? `${prev} ${starter}` : starter
                )
              }
              className="text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-lg transition-colors cursor-pointer text-left"
            >
              + &ldquo;{starter.slice(0, 38)}...&rdquo;
            </button>
          ))}
        </div>
      </div>

      {/* Proposal Pitch Textarea */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor={proposalInputId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Proposal Pitch <span className="text-emerald-600 dark:text-emerald-400">*</span>
          </label>
          <span className="text-xs text-slate-400" aria-live="polite">
            {proposalText.length} / min 20 chars
          </span>
        </div>
        <textarea
          id={proposalInputId}
          name="proposal"
          required
          rows={4}
          value={proposalText}
          onChange={(e) => setProposalText(e.target.value)}
          disabled={isPending}
          placeholder="Explain your approach, technical experience, equipment, and why you are the best fit for this task..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900 disabled:opacity-60"
        />
      </div>

      {/* Escrow Guarantee Trust Banner */}
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          Task4Cash Escrow Shield: Funds are safely locked before you travel or start work.
        </span>
      </div>

      {/* Action Button */}
      <button
        type="submit"
        disabled={isPending || !numericPrice || proposalText.trim().length < 20}
        aria-busy={isPending}
        className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-emerald-700 active:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Submitting Proposal...</span>
          </>
        ) : (
          <span>Submit Quote Proposal</span>
        )}
      </button>
    </form>
  );
}