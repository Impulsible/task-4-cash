/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Banknote,
  Clock,
  ShieldCheck,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { applyToTaskAction } from '@/modules/applications/actions';

interface MakeOfferFormProps {
  taskId: string;
  taskTitle: string;
  defaultPrice: number;
}

export function MakeOfferForm({
  taskId,
  taskTitle,
  defaultPrice,
}: MakeOfferFormProps) {
  const router = useRouter();
  const [proposedPrice, setProposedPrice] = useState<number | string>(
    defaultPrice > 0 ? defaultPrice : ''
  );
  const [estimatedDuration, setEstimatedDuration] = useState('1 day');
  const [proposal, setProposal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const priceNum = Number(proposedPrice) || 0;
  // Platform fee (e.g. 10%)
  const platformFee = Math.round(priceNum * 0.1);
  const netEarnings = Math.max(0, priceNum - platformFee);

  function formatNaira(val: number) {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(val);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    if (priceNum < 1000) {
      setError('Please enter a quote of at least ₦1,000.');
      return;
    }

    if (proposal.trim().length < 20) {
      setError('Please provide a brief proposal (at least 20 characters) explaining your experience and approach.');
      return;
    }

    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.set('taskId', taskId);
      formData.set('proposedPrice', String(priceNum));
      formData.set('estimatedDuration', estimatedDuration);
      formData.set('proposal', proposal.trim());

      const result = await applyToTaskAction(formData);

      if (!result.success) {
        setError(result.error ?? 'Failed to submit quote. Please try again.');
        setIsLoading(false);
        return;
      }

      setIsSuccess(true);
      setTimeout(() => {
        router.push('/tasker/dashboard');
        router.refresh();
      }, 1500);
    } catch (err: unknown) {
      console.error('[Make Offer Error]:', err);
      setError('A connection error occurred. Please try again.');
      setIsLoading(false);
    }
  }

  if (isSuccess) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center text-white">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <h3 className="mt-4 text-xl font-bold">Quote Submitted Successfully!</h3>
        <p className="mt-2 text-sm text-slate-300">
          The task owner will be notified of your proposal. Redirecting to your dashboard...
        </p>
        <Link
          href="/tasker/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
        >
          Go to Dashboard Now
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* Proposed Price Field */}
      <div className="space-y-2">
        <label
          htmlFor="proposedPrice"
          className="block text-xs font-bold uppercase tracking-wider text-slate-300"
        >
          Your Proposed Price (₦ Naira)
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 font-bold text-slate-400 select-none">
            ₦
          </span>
          <input
            id="proposedPrice"
            type="number"
            min={1000}
            step={500}
            required
            value={proposedPrice}
            onChange={(e) => {
              setProposedPrice(e.target.value);
              if (error) setError(null);
            }}
            placeholder="12000"
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-3 pl-10 pr-4 text-lg font-bold text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <p className="text-[11px] text-slate-400">
          Enter total price for your labor and service for this task.
        </p>
      </div>

      {/* Real-time Payout Breakdown */}
      {priceNum > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>Customer quote</span>
            <span className="font-semibold text-white">{formatNaira(priceNum)}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span className="flex items-center gap-1">
              Platform Service Fee (10%)
              <Info className="h-3 w-3 text-slate-500" />
            </span>
            <span className="text-slate-400">- {formatNaira(platformFee)}</span>
          </div>
          <div className="border-t border-slate-800 pt-2 flex justify-between font-bold">
            <span className="text-emerald-400">Your Take-Home Pay</span>
            <span className="text-base text-emerald-400">{formatNaira(netEarnings)}</span>
          </div>
        </div>
      )}

      {/* Estimated Duration Field */}
      <div className="space-y-2">
        <label
          htmlFor="estimatedDuration"
          className="block text-xs font-bold uppercase tracking-wider text-slate-300"
        >
          Estimated Completion Time
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Clock className="h-4 w-4" />
          </div>
          <select
            id="estimatedDuration"
            value={estimatedDuration}
            onChange={(e) => setEstimatedDuration(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-3 pl-10 pr-4 text-sm font-medium text-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="1 to 2 hours">1 to 2 hours</option>
            <option value="Half Day (3-4 hours)">Half Day (3–4 hours)</option>
            <option value="1 day">1 day</option>
            <option value="2 to 3 days">2 to 3 days</option>
            <option value="1 week+">1 week+</option>
            <option value="Flexible">Flexible / Depends on inspection</option>
          </select>
        </div>
      </div>

      {/* Proposal Note Textarea */}
      <div className="space-y-2">
        <label
          htmlFor="proposal"
          className="block text-xs font-bold uppercase tracking-wider text-slate-300"
        >
          Your Cover Note & Approach
        </label>
        <textarea
          id="proposal"
          rows={5}
          required
          value={proposal}
          onChange={(e) => {
            setProposal(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Describe your relevant experience, tools you will bring, and why you are the best fit for this job in Lagos..."
          className="w-full rounded-xl border border-slate-700 bg-slate-900/80 p-4 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p className="text-[11px] text-slate-400">
          Pro-tip: Clear, respectful proposals with proof of tools or experience win 80% more jobs.
        </p>
      </div>

      {/* Escrow Guarantee Box */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-slate-300">
        <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-white">Escrow Payment Protection</p>
          <p className="mt-0.5 text-slate-400">
            Once hired, the customer funds the escrow before you start. Your payment is guaranteed upon completion.
          </p>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 px-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Sending Quote to Customer...</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            <span>Submit Quote for {formatNaira(priceNum || defaultPrice)}</span>
          </>
        )}
      </button>
    </form>
  );
}