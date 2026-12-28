/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import { updateBidAction, withdrawBidAction } from "@/actions/bid.actions";
import {
  Banknote,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Lock,
} from "lucide-react";

export interface ExistingBid {
  id: string;
  amount: number; // In Kobo
  message: string;
  status: "pending" | "accepted" | "rejected" | "withdrawn";
  createdAt: string | Date;
}

interface TaskBidManagerProps {
  taskId: string;
  taskStatus: string;
  existingBid?: ExistingBid | null;
  isTaskOwner: boolean;
}

export function TaskBidManager({
  taskId,
  taskStatus,
  existingBid,
  isTaskOwner,
}: TaskBidManagerProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Form State
  const initialNaira = existingBid?.amount
    ? Math.round(existingBid.amount / 100)
    : 5000;
  const [amount, setAmount] = React.useState<number>(initialNaira);
  const [message, setMessage] = React.useState<string>(
    existingBid?.message || "",
  );

  // Task owner cannot bid on their own task
  if (isTaskOwner) {
    return null;
  }

  // If bid was already accepted by Client
  if (existingBid && existingBid.status === "accepted") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 space-y-2 text-left">
        <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span>Your Bid Was Accepted!</span>
        </div>
        <p className="text-xs text-emerald-900 leading-relaxed">
          The Client accepted your quote of{" "}
          <strong>₦{(existingBid.amount / 100).toLocaleString()}</strong>.
          Payment has been placed into Escrow. The budget is locked to protect
          the contract.
        </p>
      </div>
    );
  }

  // Handle Edit Submit
  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!existingBid) return;

    const formData = new FormData();
    formData.append("bidId", existingBid.id);
    formData.append("taskId", taskId);
    formData.append("amount", String(amount));
    formData.append("message", message);

    startTransition(async () => {
      const res = await updateBidAction(formData);
      if (!res.success) {
        setError(res.error || "Failed to update bid.");
        return;
      }
      setSuccess("Your bid was updated successfully!");
      setIsEditing(false);
    });
  };

  // Handle Withdraw
  const handleWithdraw = () => {
    if (!existingBid) return;
    if (!confirm("Are you sure you want to withdraw this quote?")) return;

    startTransition(async () => {
      const res = await withdrawBidAction(existingBid.id, taskId);
      if (!res.success) {
        setError(res.error || "Failed to withdraw bid.");
        return;
      }
      setSuccess("Your quote has been withdrawn.");
    });
  };

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-6 shadow-xs space-y-4">
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Existing Bid Display */}
      {existingBid && !isEditing ? (
        <div className="space-y-4 text-left">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              Your Current Bid
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 uppercase">
              Pending Client Review
            </span>
          </div>

          <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-navy-800 pb-3">
            <div className="text-2xl sm:text-3xl font-black font-heading text-navy-950 dark:text-white">
              ₦{(existingBid.amount / 100).toLocaleString()}
            </div>
            <div className="text-xs text-slate-400 font-medium">Your offer</div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Your Message
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-navy-800/50 p-3 rounded-xl">
              {existingBid.message}
            </p>
          </div>

          {taskStatus === "open" && (
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-bold text-navy-950 dark:text-white hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Modify Bid / Price</span>
              </button>

              <button
                type="button"
                onClick={handleWithdraw}
                disabled={isPending}
                className="inline-flex items-center justify-center p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                title="Withdraw bid"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      ) : isEditing ? (
        /* Edit Form */
        <form onSubmit={handleUpdate} className="space-y-4 text-left">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black font-heading text-navy-950 dark:text-white">
              Edit Your Quote
            </h3>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="text-xs font-bold text-slate-400 hover:text-navy-950"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Revised Offer Amount (₦)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">
                ₦
              </span>
              <input
                type="number"
                min={1000}
                step={500}
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 pl-8 pr-3 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Updated Pitch / Note
            </label>
            <textarea
              required
              rows={3}
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 p-3 text-xs font-medium text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              placeholder="Explain any change in scope or price..."
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            {isPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save New Offer</span>
            )}
          </button>
        </form>
      ) : null}
    </div>
  );
}
