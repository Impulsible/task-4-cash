"use client";

import { useState, useId, useTransition } from "react";
import {
  Star,
  MessageSquare,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Clock,
  Quote,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { submitBookingReviewAction } from "@/modules/reviews/actions";

export interface BookingReviewCardProps {
  bookingId: string;
  taskerName: string;
  isClient: boolean;
  existingReview?: {
    rating: number;
    comment: string | null;
    createdAt?: Date | string;
  } | null;
}

const RATING_LABELS: Record<number, { label: string; tone: string }> = {
  1: { label: "Poor experience", tone: "text-rose-600 dark:text-rose-400" },
  2: { label: "Fair, room for improvement", tone: "text-amber-600 dark:text-amber-400" },
  3: { label: "Good, satisfied", tone: "text-blue-600 dark:text-blue-400" },
  4: { label: "Very good, highly recommended", tone: "text-emerald-600 dark:text-emerald-400" },
  5: { label: "Exceptional 5-star service", tone: "text-emerald-600 dark:text-emerald-400" },
};

export function BookingReviewCard({
  bookingId,
  taskerName,
  isClient,
  existingReview,
}: BookingReviewCardProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState<boolean>(Boolean(existingReview));
  const [reviewData, setReviewData] = useState(existingReview);
  const [error, setError] = useState<string | null>(null);

  const commentInputId = useId();
  const activeRating = hoveredRating || rating;
  const ratingDescriptor = RATING_LABELS[activeRating] || RATING_LABELS[5];

  // 1. EXISTING OR RECENTLY SUBMITTED REVIEW STATE
  if (submitted && reviewData) {
    const formattedDate = reviewData.createdAt
      ? new Intl.DateTimeFormat("en-NG", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(reviewData.createdAt))
      : null;

    return (
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-emerald-500/30 bg-linear-to-br from-white via-white to-emerald-50/30 p-4.5 sm:p-6 shadow-xs dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/20 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Verified Client Review
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Performance recorded on Task4Cash Nigeria
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-300 shadow-2xs"
            aria-label={`Rated ${reviewData.rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-3.5 w-3.5 shrink-0 ${
                  star <= reviewData.rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-200 dark:text-slate-700"
                }`}
                aria-hidden="true"
              />
            ))}
            <span className="ml-1 tabular-nums">{reviewData.rating}.0</span>
          </div>
        </div>

        <div className="relative pl-6 sm:pl-7 pr-2 py-1">
          <Quote className="absolute left-0 top-1 h-4 w-4 text-emerald-500/40 dark:text-emerald-400/30" />
          {reviewData.comment ? (
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed italic">
              &ldquo;{reviewData.comment}&rdquo;
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-slate-400 italic">
              5.0 star rating registered without written notes.
            </p>
          )}
        </div>

        {formattedDate && (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800/60">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Verified submission on {formattedDate}</span>
          </div>
        )}
      </div>
    );
  }

  // 2. TASKER VIEW: AWAITING CLIENT FEEDBACK
  if (!isClient) {
    return (
      <div className="rounded-2xl sm:rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 p-5 sm:p-6 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-amber-500 shadow-2xs dark:bg-slate-800">
          <Sparkles className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
          Awaiting Client Review &amp; Rating
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Once the client submits feedback, verified stars and metrics will automatically update your public profile ranking.
        </p>
      </div>
    );
  }

  // 3. CLIENT RATING SUBMISSION FORM
  return (
    <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4.5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Rate Your Experience
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            How was the quality of work delivered by{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{taskerName}</span>?
          </p>
        </div>

        {/* WAI-ARIA Responsive Star Selector */}
        <fieldset
          role="radiogroup"
          aria-label={`Rate your service experience from 1 to 5 stars`}
          className="flex items-center gap-1"
        >
          <legend className="sr-only">Service rating (1 to 5 stars)</legend>
          {[1, 2, 3, 4, 5].map((star) => {
            const isFilled = star <= activeRating;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} star${star > 1 ? "s" : ""} - ${RATING_LABELS[star]?.label}`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                    e.preventDefault();
                    setRating((prev) => Math.min(5, prev + 1));
                  } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                    e.preventDefault();
                    setRating((prev) => Math.max(1, prev - 1));
                  }
                }}
                className="min-h-11 min-w-11 flex items-center justify-center rounded-xl transition-all hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
              >
                <Star
                  className={`h-6 w-6 transition-colors ${
                    isFilled
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-200 dark:text-slate-700"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </fieldset>
      </header>

      {/* Dynamic Feedback Descriptor */}
      <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs dark:bg-slate-800/50">
        <span className="font-medium text-slate-500 dark:text-slate-400">
          Selected Rating:
        </span>
        <span className={`font-bold ${ratingDescriptor.tone}`}>
          {activeRating}.0 / 5.0 • {ratingDescriptor.label}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);

          startTransition(async () => {
            try {
              const result = await submitBookingReviewAction({
                bookingId,
                rating,
                comment: comment.trim(),
              });

              if (result && "success" in result && result.success) {
                setReviewData({
                  rating,
                  comment: comment.trim() || null,
                  createdAt: new Date(),
                });
                setSubmitted(true);
              } else {
                setError(
                  (result && "error" in result && typeof result.error === "string"
                    ? result.error
                    : null) || "Unable to save review. Please try again."
                );
              }
            } catch {
              setError("Network connectivity error. Please check your signal and try again.");
            }
          });
        }}
        className="space-y-3"
      >
        <div className="space-y-1.5">
          <label
            htmlFor={commentInputId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Review Feedback <span className="font-normal text-slate-400">(Optional)</span>
          </label>
          <textarea
            id={commentInputId}
            rows={3}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={isPending}
            placeholder={`Comment on ${taskerName}'s punctuality, communication, and craft quality...`}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-900 placeholder-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-800/50 dark:text-white dark:placeholder-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
          />
          <div className="flex justify-end text-[11px] font-mono text-slate-400" aria-live="polite">
            {comment.length} / 1000
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting Verified Rating...</span>
            </>
          ) : (
            <>
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Submit Honest Review</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}