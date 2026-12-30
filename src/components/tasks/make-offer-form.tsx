/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { submitQuoteAction } from "@/actions/quote.actions";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/payments/money";
import {
  Send,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Clock,
  Wallet,
  Coins,
  Check,
  RotateCcw,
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
  const [priceInput, setPriceInput] = useState<string>(defaultPrice.toString());
  const [duration, setDuration] = useState<string>(initialDuration);
  const [message, setMessage] = useState<string>(initialMessage);
  const [submittedOffer, setSubmittedOffer] = useState<{
    price: number;
    duration: string;
    message: string;
  } | null>(null);

  // Pure integer digits
  const numericPrice = parseInt(priceInput.replace(/[^0-9]/g, ""), 10) || 0;
  const platformFee = Math.round(numericPrice * 0.1); // 10% platform escrow fee
  const netEarnings = Math.max(0, numericPrice - platformFee); // 90% net payout

  const [state, formAction, isPending] = useActionState<
    SubmitQuoteState | null,
    FormData
  >(async (prevState, formData) => {
    formData.set("price", numericPrice.toString());
    formData.set("amount", numericPrice.toString());
    formData.set("proposedPrice", numericPrice.toString());
    formData.set("proposal", message);
    formData.set("message", message);
    formData.set("estimatedDuration", duration);

    const res = await submitQuoteAction(prevState, formData);
    if (res?.success) {
      setSubmittedOffer({
        price: numericPrice,
        duration,
        message,
      });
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

  // Dedicated Success Screen (No automatic redirect)
  if (state?.success && submittedOffer) {
    const fee = Math.round(submittedOffer.price * 0.1);
    const takeHome = submittedOffer.price - fee;

    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-sm dark:border-emerald-800/40 dark:bg-navy-900 animate-in fade-in duration-300">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 shadow-inner dark:bg-emerald-950 dark:text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            {isExistingOffer ? "Offer Updated" : "Offer Submitted"}
          </span>

          <h2 className="mt-2 text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
            {isExistingOffer
              ? "Your Offer Was Successfully Updated!"
              : "Your Offer Has Been Sent to the Client!"}
          </h2>

          <p className="mt-2 max-w-md text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            The client has been notified of your proposal. You will receive an
            instant alert as soon as they accept or review your offer.
          </p>
        </div>

        {/* Offer Summary Card */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 dark:border-navy-700 dark:bg-navy-950/60 space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-600 dark:text-slate-400">
              Quoted Client Price:
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white text-base">
              {formatNaira(submittedOffer.price)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Coins className="h-3.5 w-3.5 text-slate-400" />
              Platform Escrow Fee (10%):
            </span>
            <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
              -{formatNaira(fee)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Estimated Timeline:
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {submittedOffer.duration}
            </span>
          </div>

          <div className="border-t border-slate-200 pt-3 flex items-center justify-between font-bold text-sm sm:text-base dark:border-navy-700">
            <span className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
              <Wallet className="h-4 w-4" />
              Your Net Take-Home (90%):
            </span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400">
              {formatNaira(takeHome)}
            </span>
          </div>
        </div>

        {/* Escrow Assurance Note */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
          <p className="leading-relaxed">
            Funds will be held in Paystack escrow prior to work commencement.
            Never accept cash or off-platform transfers.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
          <Button
            asChild
            className="w-full sm:flex-1 h-11 bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer shadow-xs"
          >
            <Link href={`/tasks/${taskId}`}>
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Return to Task Details
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            className="w-full sm:flex-1 h-11 border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800 cursor-pointer"
          >
            <Link href="/tasks">Browse Other Tasks</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="amount" value={numericPrice} />
      <input type="hidden" name="proposedPrice" value={numericPrice} />
      <input type="hidden" name="proposal" value={message} />
      <input type="hidden" name="estimatedDuration" value={duration} />

      {/* Error Notification */}
      {state?.error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 shadow-sm dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5 dark:text-red-400" />
          <div className="text-sm">
            <p className="font-semibold text-red-900 dark:text-red-200">
              Submission Error
            </p>
            <p className="text-xs text-red-700 mt-0.5 dark:text-red-300">
              {state.error}
            </p>
          </div>
        </div>
      )}

      {/* Offer Price Input */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-navy-800 dark:bg-navy-900">
        <label
          htmlFor="price"
          className="block text-sm font-semibold text-slate-900 dark:text-white"
        >
          Your Quoted Price (₦) <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Enter the full amount the Client will pay for this entire job.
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
            className="block w-full rounded-lg border border-slate-300 py-3 pl-9 pr-4 text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
            placeholder="e.g. 15000"
          />
        </div>

        {/* Real-time Payout Breakdown */}
        {numericPrice > 0 && (
          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-100 p-3.5 text-xs text-slate-600 space-y-1.5 dark:border-navy-800 dark:bg-navy-950/60 dark:text-slate-300">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Client total charge:</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {formatNaira(numericPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Task4Cash escrow & guarantee fee (10%):</span>
              <span className="font-medium text-rose-600 dark:text-rose-400">
                -{formatNaira(platformFee)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 font-semibold text-emerald-800 text-sm dark:border-navy-700 dark:text-emerald-300">
              <span>Your Net Payout (Direct to Bank):</span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                {formatNaira(netEarnings)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Estimated Duration */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-navy-800 dark:bg-navy-900">
        <label
          htmlFor="estimatedDuration"
          className="block text-sm font-semibold text-slate-900 dark:text-white"
        >
          Estimated Completion Time <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-600 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:bg-navy-750"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Cover Pitch & Explanation */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-navy-800 dark:bg-navy-900">
        <label
          htmlFor="message"
          className="block text-sm font-semibold text-slate-900 dark:text-white"
        >
          Pitch &amp; Cover Note <span className="text-red-500">*</span>
        </label>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
          className="mt-3 block w-full rounded-lg border border-slate-300 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
        />
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
          <span>Be professional, polite, and specific.</span>
          <span>{message.length} characters</span>
        </div>
      </div>

      {/* Escrow Guarantee Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5 dark:text-emerald-400" />
        <div>
          <span className="font-semibold text-emerald-900 dark:text-emerald-100">
            Task4Cash 10% Escrow Shield
          </span>
          <p className="mt-0.5 leading-relaxed text-emerald-800 dark:text-emerald-300">
            Once the Client accepts your offer, their funds are locked safely in
            escrow before you begin work. Upon Client satisfaction, your 90% net
            payout is transferred directly into your verified Nigerian bank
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
          className="h-11 border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800 cursor-pointer"
        >
          <Link href={`/tasks/${taskId}`}>Cancel</Link>
        </Button>

        <Button
          type="submit"
          disabled={
            isPending || numericPrice < 500 || message.trim().length < 10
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
                {isExistingOffer ? "Update My Offer" : "Submit Quote to Client"}
              </span>
            </span>
          )}
        </Button>
      </div>
    </form>
  );
}