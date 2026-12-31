// src/components/booking/dispute-modal.tsx
"use client";

import { useState, useEffect, useId, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  X,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Info,
  Plus,
  Trash2,
  Link as LinkIcon,
} from "lucide-react";
import { createDisputeAction } from "@/modules/disputes/actions";

export interface DisputeModalProps {
  bookingId: string;
  taskTitle?: string;
  triggerClassName?: string;
  variant?: "outline" | "destructive" | "default";
  buttonLabel?: string;
}

interface DisputeReasonOption {
  value: string;
  label: string;
}

const DISPUTE_REASONS: readonly DisputeReasonOption[] = [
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
] as const;

export function DisputeModal({
  bookingId,
  taskTitle,
  triggerClassName,
  variant = "outline",
  buttonLabel = "Raise Escrow Dispute",
}: DisputeModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [reason, setReason] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [evidenceUrlInput, setEvidenceUrlInput] = useState<string>("");
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const titleId = useId();
  const descId = useId();
  const reasonSelectId = useId();
  const descriptionTextareaId = useId();
  const evidenceInputId = useId();

  // Lock body scroll and register Escape key listener when modal is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting]);

  const handleAddEvidence = useCallback(() => {
    const trimmed = evidenceUrlInput.trim();
    if (!trimmed) return;

    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      setErrorMessage("Please enter a valid web URL starting with https://");
      return;
    }

    if (evidenceUrls.includes(trimmed)) {
      setErrorMessage("This evidence link has already been added.");
      return;
    }

    setEvidenceUrls((prev) => [...prev, trimmed]);
    setEvidenceUrlInput("");
    setErrorMessage(null);
  }, [evidenceUrlInput, evidenceUrls]);

  const handleRemoveEvidence = (index: number) => {
    setEvidenceUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!reason) {
      setErrorMessage("Please select a valid dispute reason.");
      return;
    }
    if (description.trim().length < 20) {
      setErrorMessage(
        "Please provide a detailed description (at least 20 characters) for our resolution tribunal to review."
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
    } catch (err: unknown) {
      console.error("[DISPUTE_SUBMISSION_ERROR]:", err);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while raising the dispute."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Determine trigger button styling based on variant if no custom class is supplied
  const getTriggerStyles = () => {
    if (triggerClassName) return triggerClassName;

    switch (variant) {
      case "destructive":
        return "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-rose-700 active:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2";
      case "default":
        return "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2";
      case "outline":
      default:
        return "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-700 transition-colors hover:bg-rose-100 active:bg-rose-200 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2";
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
        className={`${getTriggerStyles()} cursor-pointer select-none`}
      >
        <AlertTriangle className="h-4 w-4 shrink-0 text-current" aria-hidden="true" />
        <span>{buttonLabel}</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descId}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 dark:bg-slate-900">
            {/* Header */}
            <header className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800 gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400">
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id={titleId}
                    className="text-base sm:text-lg font-bold text-slate-900 dark:text-white"
                  >
                    Raise Escrow Dispute
                  </h2>
                  <p
                    id={descId}
                    className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1"
                  >
                    {taskTitle ? `Task: ${taskTitle}` : "Task4Cash Resolution Tribunal"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !isSubmitting && setIsOpen(false)}
                aria-label="Close dispute dialog"
                className="min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            {/* Escrow Freeze Warning */}
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <p>
                Opening a dispute immediately <strong>freezes all escrow vault funds</strong>. Dual payouts and automatic completions are paused until the Task4Cash Resolution Tribunal reviews evidence and delivers a binding resolution.
              </p>
            </div>

            {isSuccess ? (
              <div className="my-8 flex flex-col items-center justify-center text-center space-y-3 py-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-9 w-9 animate-bounce" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Dispute Registered Successfully
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                  The escrow funds are secured in freeze status. Both parties will receive an official arbitration notice by email.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Dispute Reason */}
                <div className="space-y-1.5">
                  <label
                    htmlFor={reasonSelectId}
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  >
                    Primary Dispute Category <span className="text-rose-500" aria-hidden="true">*</span>
                  </label>
                  <select
                    id={reasonSelectId}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-900 transition-colors focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 cursor-pointer disabled:opacity-60"
                  >
                    <option value="">-- Select dispute category --</option>
                    {DISPUTE_REASONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Statement of Facts */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={descriptionTextareaId}
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    >
                      Statement of Facts <span className="text-rose-500" aria-hidden="true">*</span>
                    </label>
                    <span className="text-xs text-slate-400 dark:text-slate-500" aria-live="polite">
                      {description.length} / min 20 chars
                    </span>
                  </div>
                  <textarea
                    id={descriptionTextareaId}
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    disabled={isSubmitting}
                    placeholder="Provide specific dates, agreed deliverables, what went wrong, and the resolution you are requesting..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-900 placeholder-slate-400 transition-colors focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-900 disabled:opacity-60"
                  />
                </div>

                {/* Evidence Links */}
                <div className="space-y-2">
                  <label
                    htmlFor={evidenceInputId}
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  >
                    Evidence URLs &amp; Cloud Drive Links <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={evidenceInputId}
                      type="url"
                      value={evidenceUrlInput}
                      onChange={(e) => setEvidenceUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddEvidence();
                        }
                      }}
                      disabled={isSubmitting}
                      placeholder="https://drive.google.com/... or image link"
                      className="flex-1 min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder-slate-400 transition-colors focus:border-rose-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={handleAddEvidence}
                      disabled={isSubmitting || !evidenceUrlInput.trim()}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs font-bold uppercase tracking-wider text-slate-700 transition-colors hover:bg-slate-200 active:bg-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </div>

                  {evidenceUrls.length > 0 && (
                    <ul className="space-y-1.5 pt-1" aria-label="Attached evidence links">
                      {evidenceUrls.map((url, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/80 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <LinkIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                            <span className="truncate font-mono">{url}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveEvidence(idx)}
                            aria-label={`Remove link ${url}`}
                            className="min-h-8 min-w-8 flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-500 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Modal Footer Actions */}
                <div className="mt-6 flex flex-col-reverse sm:flex-row items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsOpen(false)}
                    className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-xs font-bold uppercase tracking-wider text-slate-700 transition-colors hover:bg-slate-100 active:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-rose-700 active:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Locking Escrow &amp; Submitting...</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        <span>Lock Escrow &amp; Submit Dispute</span>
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