"use client";

import { useState, useId, useTransition } from "react";
import {
  Star,
  MessageSquare,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Clock,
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

const RATING_LABELS: Record<number, string> = {
  1: "Poor experience",
  2: "Fair, room for improvement",
  3: "Good, satisfied",
  4: "Very good, highly recommended",
  5: "Exceptional, 5-star service",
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

  // 1. Existing or just-submitted review view
  if (submitted && reviewData) {
    const formattedDate = reviewData.createdAt
      ? new Intl.DateTimeFormat("en-NG", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(reviewData.createdAt))
      : null;

    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs dark:border-emerald-900/60 dark:bg-slate-900 space-y-3.5 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Client Feedback
            </h3>
          </div>

          <div
            className="flex items-center gap-1"
            aria-label={`Rated ${reviewData.rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 shrink-0 ${
                  star <= reviewData.rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-200 dark:text-slate-700"
                }`}
                aria-hidden="true"
              />
            ))}
            <span className="ml-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              {reviewData.rating}.0
            </span>
          </div>
        </div>

        {reviewData.comment ? (
          <p className="text-xs text-slate-700 dark:text-slate-300 italic leading-relaxed">
            &ldquo;{reviewData.comment}&rdquo;
          </p>
        ) : (
          <p className="text-xs text-slate-400 italic">
            5-star rating recorded with no written note.
          </p>
        )}

        {formattedDate && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800/60">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reviewed on {formattedDate}</span>
          </div>
        )}
      </div>
    );
  }

  // 2. Tasker-facing placeholder while awaiting client feedback
  if (!isClient) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="flex items-center gap-1 text-amber-400">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className="w-4 h-4 fill-current opacity-60" />
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Awaiting client review and rating
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            Once the client rates this completed booking, the feedback and performance metrics will be added to your profile.
          </p>
        </div>
      </div>
    );
  }

  // 3. Client rating and feedback submission form
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Rate Your Experience
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            How was your service with <span className="font-semibold text-slate-700 dark:text-slate-200">{taskerName}</span>?
          </p>
        </div>

        {/* WAI-ARIA Star Rating Group */}
        <fieldset
          role="radiogroup"
          aria-label={`Rate your experience with ${taskerName} from 1 to 5 stars`}
          className="flex items-center gap-0.5"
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
                aria-label={`${star} star${star > 1 ? "s" : ""} - ${RATING_LABELS[star]}`}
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
                className="min-h-11 min-w-11 flex items-center justify-center p-1 rounded-xl transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 cursor-pointer"
              >
                <Star
                  className={`h-5 w-5 transition-colors ${
                    isFilled
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300 dark:text-slate-600"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </fieldset>
      </header>

      {/* Active Rating Descriptor */}
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-500 dark:text-slate-400">
          Rating score:
        </span>
        <span className="font-bold text-amber-600 dark:text-amber-400">
          {activeRating} / 5 &bull; {RATING_LABELS[activeRating]}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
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
                    : null) || "Unable to submit review. Please try again."
                );
              }
            } catch (err) {
              console.error("[SUBMIT_REVIEW_ERROR]:", err);
              setError("Network error while submitting review. Please try again.");
            }
          });
        }}
        className="space-y-3"
      >
        <div className="space-y-1.5">
          <label
            htmlFor={commentInputId}
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Review Comment <span className="font-normal text-slate-400">(Optional)</span>
          </label>
          <textarea
            id={commentInputId}
            rows={3}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={isPending}
            placeholder={`Share feedback on ${taskerName}'s punctuality, professionalism, and quality of work...`}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs leading-relaxed text-slate-900 placeholder-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-800/50 dark:text-white dark:placeholder-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
          />
          <div className="flex justify-end text-xs text-slate-400" aria-live="polite">
            {comment.length} / 1000 characters
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-emerald-700 active:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting Review...</span>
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