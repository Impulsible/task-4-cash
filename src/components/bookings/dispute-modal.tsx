// src/components/booking/dispute-modal.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  X,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Info,
} from "lucide-react";
import { createDisputeAction } from "@/modules/disputes/actions";

interface DisputeModalProps {
  bookingId: string;
  taskTitle?: string;
  triggerClassName?: string;
  variant?: "outline" | "destructive" | "default";
}

const DISPUTE_REASONS = [
  { value: "incomplete_work", label: "Work is incomplete or abandoned" },
  { value: "poor_quality", label: "Quality does not meet agreed standards" },
  { value: "unresponsive_tasker", label: "Tasker is unresponsive / no-show" },
  {
    value: "client_refusal_to_confirm",
    label: "Client refuses to confirm completed work",
  },
  {
    value: "unauthorized_extra_charge",
    label: "Disagreement over offline pricing or unauthorized charges",
  },
  {
    value: "safety_or_conduct",
    label: "Safety, harassment, or unprofessional conduct",
  },
  { value: "other", label: "Other dispute reason" },
];

export function DisputeModal({
  bookingId,
  taskTitle,
  triggerClassName,
}: DisputeModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceUrlInput, setEvidenceUrlInput] = useState("");
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleAddEvidence = () => {
    const trimmed = evidenceUrlInput.trim();
    if (!trimmed) return;
    if (evidenceUrls.includes(trimmed)) return;
    setEvidenceUrls((prev) => [...prev, trimmed]);
    setEvidenceUrlInput("");
  };

  const handleRemoveEvidence = (index: number) => {
    setEvidenceUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) {
      setErrorMessage("Please select a valid dispute reason.");
      return;
    }
    if (description.trim().length < 20) {
      setErrorMessage(
        "Please provide a detailed description (at least 20 characters) for our admin tribunal to review."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const formData = new FormData();
      formData.append("bookingId", bookingId);
      formData.append("reason", reason);
      formData.append("description", description.trim());
      evidenceUrls.forEach((url) => formData.append("evidenceUrls", url));

      const result = await createDisputeAction(formData);

      if (!result.success) {
        setErrorMessage(
          result.error || "Failed to raise dispute. Please try again."
        );
        return;
      }

      setIsSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setIsSuccess(false);
        router.refresh();
      }, 1800);
    } catch (err: any) {
      setErrorMessage(
        err?.message || "An unexpected error occurred while raising the dispute."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setErrorMessage(null);
          setIsSuccess(false);
        }}
        className={
          triggerClassName ||
          "inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2 text-sm font-semibold text-rose-700 transition-all hover:bg-rose-100 hover:text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/40"
        }
      >
        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <span>Raise Escrow Dispute</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-900/10 dark:bg-slate-900 dark:ring-slate-800"
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Raise Escrow Dispute
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {taskTitle ? `Task: ${taskTitle}` : "Admin Tribunal Review"}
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

            {/* Escrow Notice */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p>
                Opening a dispute immediately <strong>freezes all escrow funds</strong>.
                Dual payouts and auto-confirmations will be locked until the Task4Cash
                Resolution Tribunal (admin@task4cash.com.ng) reviews evidence and
                issues a binding decision.
              </p>
            </div>

            {isSuccess ? (
              <div className="my-8 flex flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-8 w-8 animate-bounce" />
                </div>
                <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  Dispute Case Registered
                </h4>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Escrow has been frozen. You will be notified when admin reviews the
                  case.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {errorMessage && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400">
                    {errorMessage}
                  </div>
                )}

                {/* Reason Selection */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Primary Dispute Reason <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">-- Select dispute category --</option>
                    {DISPUTE_REASONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Detailed Statement of Facts <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    placeholder="Provide specific dates, agreed deliverables, what went wrong, and what resolution you are requesting..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <span className="text-[11px] text-slate-400">
                    Minimum 20 characters ({description.length}/20)
                  </span>
                </div>

                {/* Evidence links */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Evidence URLs / Document Links (Optional)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="url"
                      value={evidenceUrlInput}
                      onChange={(e) => setEvidenceUrlInput(e.target.value)}
                      placeholder="https://drive.google.com/... or image link"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 transition focus:border-rose-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddEvidence}
                      className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Add Link
                    </button>
                  </div>

                  {evidenceUrls.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {evidenceUrls.map((url, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <span className="truncate max-w-85 font-mono">
                            {url}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEvidence(idx)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Submitting to Tribunal...</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4" />
                        <span>Lock Escrow & Submit Dispute</span>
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