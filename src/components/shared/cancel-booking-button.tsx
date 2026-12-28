"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelBookingAction } from "@/modules/bookings/actions";
import { AlertTriangle, Loader2, X, Ban, ShieldAlert } from "lucide-react";

interface CancelBookingButtonProps {
  bookingId: string;
  className?: string;
  buttonLabel?: string;
}

const CANCEL_REASONS = [
  "Schedule conflict / Change of date",
  "tasker did not show up or respond",
  "Agreed scope or pricing changed",
  "Found an alternative solution",
  "Emergency / No longer needed",
  "Other reasons",
];

export function CancelBookingButton({
  bookingId,
  className = "",
  buttonLabel = "Cancel Booking",
}: CancelBookingButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
  const [customNotes, setCustomNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleOpen = () => {
    setError(null);
    setIsOpen(true);
  };

  const handleClose = () => {
    if (isPending) return;
    setIsOpen(false);
    setError(null);
  };

  const handleConfirmCancel = () => {
    setError(null);

    const fullReason =
      selectedReason === "Other reasons" && customNotes.trim()
        ? `Other: ${customNotes.trim()}`
        : customNotes.trim()
          ? `${selectedReason} - ${customNotes.trim()}`
          : selectedReason;

    startTransition(async () => {
      const result = await cancelBookingAction(bookingId, fullReason);

      if (result.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(result.error || "Failed to cancel booking. Please try again.");
      }
    });
  };

  return (
    <>
      {/* ── Trigger Button ── */}
      <button
        type="button"
        onClick={handleOpen}
        className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 hover:border-rose-300 active:scale-[0.98] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60 cursor-pointer ${className}`}
      >
        <Ban className="h-3.5 w-3.5" />
        <span>{buttonLabel}</span>
      </button>

      {/* ── Accessible Confirmation Modal ── */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          {/* Backdrop click dismiss */}
          <div
            className="fixed inset-0"
            onClick={handleClose}
            aria-hidden="true"
          />

          <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-10 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="cancel-modal-title"
                    className="text-base sm:text-lg font-black text-slate-900 dark:text-white"
                  >
                    Cancel Booking?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    This action will terminate the booking workspace.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                aria-label="Close dialog"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Escrow Refund Notice */}
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/30">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                If payment was already funded into escrow, the refund will be
                credited back to your original payment method in accordance with
                Casaora policy.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mt-3.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            {/* Reason Selector Form */}
            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="cancel-reason-select"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Reason for Cancellation
                </label>
                <select
                  id="cancel-reason-select"
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  disabled={isPending}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base sm:text-xs font-medium text-slate-800 transition focus:border-rose-500 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 min-h-11"
                >
                  {CANCEL_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cancel-notes"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Additional Details{" "}
                  <span className="text-slate-400 font-normal lowercase">
                    (optional)
                  </span>
                </label>
                <textarea
                  id="cancel-notes"
                  rows={3}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Provide any details for our mediation and review team..."
                  disabled={isPending}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-base sm:text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-rose-500 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                Keep Booking
              </button>

              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isPending}
                className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs shadow-rose-950/20 transition hover:bg-rose-700 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Cancellation...</span>
                  </>
                ) : (
                  <span>Confirm Cancellation</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
