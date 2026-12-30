"use client";

import { useState } from "react";
import { Star, MessageSquare, CheckCircle2 } from "lucide-react";
import { submitBookingReviewAction } from "@/modules/reviews/actions";

interface BookingReviewCardProps {
  bookingId: string;
  taskerName: string;
  isClient: boolean;
  existingReview?: {
    rating: number;
    comment: string | null;
    createdAt?: Date | string;
  } | null;
}

export function BookingReviewCard({
  bookingId,
  taskerName,
  isClient,
  existingReview,
}: BookingReviewCardProps) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(Boolean(existingReview));
  const [reviewData, setReviewData] = useState(existingReview);
  const [error, setError] = useState<string | null>(null);

  // If a review already exists or was just submitted
  if (submitted && reviewData) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs dark:border-emerald-900/50 dark:bg-slate-900 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#087F5B]" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Client Feedback
            </h3>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= reviewData.rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-200 dark:text-slate-700"
                }`}
              />
            ))}
          </div>
        </div>

        {reviewData.comment ? (
          <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">
            "{reviewData.comment}"
          </p>
        ) : (
          <p className="text-xs text-slate-400 italic">
            5-star rating left with no written note.
          </p>
        )}
      </div>
    );
  }

  // If work is completed, but user is the Tasker waiting for client
  if (!isClient) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          ⭐ Waiting for client review and rating.
        </p>
      </div>
    );
  }

  // Client Review Form
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Rate Your Experience
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            How was your service with {taskerName}?
          </p>
        </div>

        {/* Interactive Star Picker */}
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              className="p-1 transition-transform hover:scale-110 focus:outline-hidden"
            >
              <Star
                className={`h-5 w-5 ${
                  star <= (hoveredRating || rating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300 dark:text-slate-600"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setIsSubmitting(true);
          setError(null);

          const result = await submitBookingReviewAction({
            bookingId,
            rating,
            comment,
          });

          setIsSubmitting(false);
          if (result.success) {
            setReviewData({ rating, comment });
            setSubmitted(true);
          } else {
            setError("Failed to submit review.");
          }
        }}
        className="space-y-3"
      >
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={`Write an honest review about ${taskerName}'s punctuality, skill, and communication...`}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-[#087F5B] focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/50 dark:text-white"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#087F5B] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#066347] disabled:opacity-50"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>{isSubmitting ? "Submitting Review..." : "Submit Review"}</span>
        </button>
      </form>
    </div>
  );
}
