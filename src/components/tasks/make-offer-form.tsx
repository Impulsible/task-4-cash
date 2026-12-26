/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitQuoteAction } from "@/actions/quote.actions";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/payments/money";
import {
  Send,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Sparkles,
  Info,
  DollarSign,
  ArrowRight,
} from "lucide-react";

type SubmitQuoteState = Awaited<ReturnType<typeof submitQuoteAction>>;

interface MakeOfferFormProps {
  taskId: string;
  defaultPrice?: number;
  initialMessage?: string;
  initialDuration?: string;
  isExistingOffer?: boolean;
}

export function MakeOfferForm({
  taskId,
  defaultPrice = 10000,
  initialMessage = "",
  initialDuration = "1 Day",
  isExistingOffer = false,
}: MakeOfferFormProps) {
  const router = useRouter();
  const [priceInput, setPriceInput] = useState<string>(defaultPrice.toString());
  const [duration, setDuration] = useState<string>(initialDuration);
  const [message, setMessage] = useState<string>(initialMessage);

  const numericPrice = parseInt(priceInput.replace(/[^0-9]/g, ""), 10) || 0;
  const platformFee = Math.round(numericPrice * 0.1); // 10% platform fee
  const netEarnings = Math.max(0, numericPrice - platformFee);

  const [state, formAction, isPending] = useActionState<
    SubmitQuoteState | null,
    FormData
  >(async (prevState, formData) => {
    const res = await submitQuoteAction(prevState, formData);
    if (res?.success) {
      setTimeout(() => {
        router.push(`/tasks/${taskId}`);
      }, 1200);
    }
    return res;
  }, null);

  const durationOptions = [
    "Under 4 Hours",
    "Same Day",
    "1 Day",
    "2-3 Days",
    "1 Week",
    "2 Weeks+",
  ];

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="taskId" value={taskId} />

      {/* Success Notification */}
      {state?.success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 shadow-sm animate-in fade-in">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-emerald-900">
              {isExistingOffer
                ? "Offer updated successfully!"
                : "Offer submitted successfully!"}
            </p>
            <p className="text-xs text-emerald-700 mt-0.5">
              The customer has been notified. Redirecting back to task
              details...
            </p>
          </div>
        </div>
      )}

      {/* Error Notification */}
      {state?.error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 shadow-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-red-900">Submission Error</p>
            <p className="text-xs text-red-700 mt-0.5">{state.error}</p>
          </div>
        </div>
      )}

      {/* Offer Price Input */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="price"
          className="block text-sm font-semibold text-slate-900"
        >
          Your Quoted Price (₦) <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-slate-500 mt-0.5">
          Enter the full amount the customer will pay for this entire job.
        </p>

        <div className="relative mt-3">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-base font-bold text-slate-500">
            ₦
          </span>
          <input
            id="price"
            name="price"
            type="number"
            min="500"
            step="500"
            required
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            className="block w-full rounded-lg border border-slate-300 py-3 pl-9 pr-4 text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            placeholder="e.g. 15000"
          />
        </div>

        {/* Real-time Payout Breakdown */}
        {numericPrice > 0 && (
          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-100 p-3.5 text-xs text-slate-600 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span>Customer total charge:</span>
              <span className="font-medium text-slate-800">
                {formatNaira(numericPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-500">
              <span>Task4Cash escrow & guarantee fee (10%):</span>
              <span className="font-medium text-slate-800">
                -{formatNaira(platformFee)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 font-semibold text-emerald-800 text-sm">
              <span>Your Net Payout (Direct to Bank):</span>
              <span>{formatNaira(netEarnings)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Estimated Duration */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="estimatedDuration"
          className="block text-sm font-semibold text-slate-900"
        >
          Estimated Completion Time <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-slate-500 mt-0.5">
          How quickly can you realistically complete this task?
        </p>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {durationOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDuration(opt)}
              className={`flex items-center justify-center rounded-lg border py-2.5 px-3 text-xs font-semibold transition-all cursor-pointer ${
                duration === opt
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-600"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
        <input type="hidden" name="estimatedDuration" value={duration} />
      </div>

      {/* Cover Pitch & Explanation */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="message"
          className="block text-sm font-semibold text-slate-900"
        >
          Pitch & Cover Note <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-slate-500 mt-0.5">
          Introduce yourself, mention your relevant tools/experience, and
          explain how you will get the job done right.
        </p>

        <textarea
          id="message"
          name="message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Hello! I have over 4 years of hands-on experience with this exact type of job in Lagos. I come fully equipped with my own professional tools and can start on schedule..."
          className="mt-3 block w-full rounded-lg border border-slate-300 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
          <span>Be professional, polite, and specific.</span>
          <span>{message.length} characters</span>
        </div>
      </div>

      {/* Escrow Guarantee Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-950">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
        <div>
          <span className="font-semibold text-emerald-900">
            Task4Cash Escrow Shield
          </span>
          <p className="mt-0.5 leading-relaxed text-emerald-800">
            Once the customer accepts your offer, their funds are locked safely
            in escrow before you begin work. Upon customer satisfaction, your
            net payout is transferred directly into your verified Nigerian bank
            account.
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <Button
          asChild
          type="button"
          variant="outline"
          className="h-11 border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Link href={`/tasks/${taskId}`}>Cancel</Link>
        </Button>

        <Button
          type="submit"
          disabled={
            isPending || numericPrice <= 0 || message.trim().length < 10
          }
          className="h-11 flex-1 bg-emerald-600 px-6 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer transition-colors"
        >
          {isPending ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Submitting Offer...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <Send className="h-4 w-4" />
              <span>
                {isExistingOffer
                  ? "Update My Offer"
                  : "Submit Quote to Customer"}
              </span>
            </span>
          )}
        </Button>
      </div>
    </form>
  );
}
