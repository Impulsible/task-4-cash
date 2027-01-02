"use client";

import * as React from "react";
import { useState, useTransition, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Star,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Eye,
  Loader2,
  ArrowRight,
  Lock,
  X,
  Info,
  RotateCcw,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { rejectApplicationAction } from "@/actions/quote.actions";
import { acceptApplicationAction } from "@/actions/quote.actions";

export interface ReviewData {
  id: string;
  rating: number;
  comment?: string | null;
  authorName?: string | null;
  authorImage?: string | null;
  taskTitle?: string | null;
  createdAt?: string | Date | null;
}

export interface CompletedJobData {
  id: string;
  title: string;
  completedAt?: string | Date | null;
  budgetMax?: number | string | null;
  budgetMin?: number | string | null;
}

export interface ApplicantData {
  id: string;
  taskId: string;
  taskerId: string;
  proposedPrice: number | string;
  currency?: string | null;
  proposal?: string | null;
  estimatedDuration?: string | null;
  status:
    | "pending"
    | "accepted"
    | "rejected"
    | "withdrawn"
    | "expired"
    | string;
  revisionCount?: number | null;
  rejectionReason?: string | null;
  createdAt?: string | Date | null;

  // Real Tasker / User DB fields
  taskerName?: string | null;
  taskerImage?: string | null;
  taskerAvatarUrl?: string | null;
  taskerHeadline?: string | null;
  taskerBio?: string | null;
  taskerCity?: string | null;
  taskerState?: string | null;
  taskerSkills?: string[] | string | null;
  taskerAverageRating?: number | string | null;
  taskerTotalReviews?: number | null;
  taskerCompletedTasks?: number | null;
  taskerHourlyRate?: number | string | null;
  taskerStartingRate?: number | string | null;
  taskerBaseRate?: number | string | null;
  taskerIsVerified?: boolean | null;

  // Reviews & Completed Tasks
  reviews?: ReviewData[];
  completedJobs?: CompletedJobData[];

  tasker?: {
    userId: string;
    name?: string | null;
    avatarUrl?: string | null;
    city?: string | null;
    state?: string | null;
    lga?: string | null;
    bio?: string | null;
    headline?: string | null;
    hourlyRate?: number | string | null;
    startingRate?: number | string | null;
    baseRate?: number | string | null;
    averageRating?: number | string | null;
    totalReviews?: number | null;
    completedTasksCount?: number | null;
    isVerified?: boolean | null;
    skills?: string[] | string | null;
    reviews?: ReviewData[];
    completedJobs?: CompletedJobData[];
  } | null;
}

interface ApplicantCardProps {
  applicant: ApplicantData;
  taskTitle?: string;
  taskBudgetDisplay?: string;
  isTaskAssigned?: boolean;
  isTaskAssignedOrClosed?: boolean;
}

type DeclineReason = "price_too_high" | "timing_mismatch" | "not_a_fit" | "other";

function parseSkills(skills: unknown): string[] {
  if (Array.isArray(skills)) {
    return skills.filter(
      (s): s is string => typeof s === "string" && s.trim().length > 0,
    );
  }
  if (typeof skills === "string") {
    try {
      const parsed = JSON.parse(skills);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (s): s is string => typeof s === "string" && s.trim().length > 0,
        );
      }
    } catch {
      return skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function ModalPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(children, document.body);
}

export function ApplicantCard({
  applicant,
  taskTitle = "Task Request",
  isTaskAssigned = false,
  isTaskAssignedOrClosed = false,
}: ApplicantCardProps) {
  const router = useRouter();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [hireModalOpen, setHireModalOpen] = useState(false);
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [declineReason, setDeclineReason] = useState<DeclineReason>("price_too_high");
  const [declineFeedback, setDeclineFeedback] = useState("");

  const [isPendingAccept, startAcceptTransition] = useTransition();
  const [isPendingDecline, startDeclineTransition] = useTransition();

  const isAssigned = isTaskAssigned || isTaskAssignedOrClosed;

  // Basic Info
  const name =
    applicant.tasker?.name?.trim() ||
    applicant.taskerName?.trim() ||
    "Tasker";

  const initial = name.charAt(0).toUpperCase();

  const avatarSrc =
    applicant.tasker?.avatarUrl ||
    applicant.taskerImage ||
    applicant.taskerAvatarUrl ||
    null;

  const headline =
    applicant.tasker?.headline?.trim() ||
    applicant.taskerHeadline?.trim() ||
    null;

  const bio =
    applicant.tasker?.bio?.trim() || applicant.taskerBio?.trim() || null;

  const rawSkills = applicant.tasker?.skills ?? applicant.taskerSkills ?? [];
  const skills = parseSkills(rawSkills);

  const city = applicant.tasker?.city?.trim() || applicant.taskerCity?.trim();
  const state =
    applicant.tasker?.state?.trim() || applicant.taskerState?.trim();
  const locationParts = [city, state].filter(Boolean);
  const locationDisplay =
    locationParts.length > 0 ? locationParts.join(", ") : null;

  // ── DYNAMIC REVIEWS & RATING CALCULATION (NO DEFAULT 5.0) ──
  const reviewsList = applicant.reviews ?? applicant.tasker?.reviews ?? [];
  const completedJobsList =
    applicant.completedJobs ?? applicant.tasker?.completedJobs ?? [];

  const actualReviewCount =
    reviewsList.length > 0
      ? reviewsList.length
      : Number(applicant.tasker?.totalReviews ?? applicant.taskerTotalReviews ?? 0);

  const calculatedAvgRating =
    reviewsList.length > 0
      ? Math.round(
          (reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) /
            reviewsList.length) *
            10,
        ) / 10
      : null;

  const profileAvgRating =
    applicant.tasker?.averageRating != null
      ? Number(applicant.tasker.averageRating)
      : applicant.taskerAverageRating != null
        ? Number(applicant.taskerAverageRating)
        : null;

  const effectiveRating = calculatedAvgRating ?? profileAvgRating;
  const hasRating =
    effectiveRating != null &&
    !isNaN(effectiveRating) &&
    effectiveRating > 0 &&
    actualReviewCount > 0;

  const completedTasks =
    completedJobsList.length > 0
      ? completedJobsList.length
      : Number(
          applicant.tasker?.completedTasksCount ??
            applicant.taskerCompletedTasks ??
            0,
        );

  const isVerified = Boolean(
    applicant.tasker?.isVerified ?? applicant.taskerIsVerified,
  );

  const baseRateRaw =
    applicant.tasker?.startingRate ??
    applicant.tasker?.baseRate ??
    applicant.tasker?.hourlyRate ??
    applicant.taskerStartingRate ??
    applicant.taskerBaseRate ??
    applicant.taskerHourlyRate;

  const baseRateNum = baseRateRaw ? Number(baseRateRaw) : null;

  const rawProposedPrice = Number(applicant.proposedPrice || 0);
  const priceFormatted = rawProposedPrice.toLocaleString();
  const currencySymbol = applicant.currency === "USD" ? "$" : "₦";

  // 10% Platform Escrow Fee Breakdown
  const ESCROW_FEE_RATE = 0.1;
  const escrowFeeAmount = Math.round(rawProposedPrice * ESCROW_FEE_RATE);
  const netTaskerPayout = Math.max(0, rawProposedPrice - escrowFeeAmount);

  const revisionCount = Number(applicant.revisionCount || 0);
  const isPending = applicant.status === "pending";
  const isAccepted = applicant.status === "accepted";
  const isRejected = applicant.status === "rejected";
  const isWithdrawn = applicant.status === "withdrawn";

  const getRejectionReasonBadge = () => {
    switch (applicant.rejectionReason) {
      case "price_too_high":
        return "Declined: Budget Exceeded";
      case "timing_mismatch":
        return "Declined: Schedule Conflict";
      case "not_a_fit":
        return "Declined: Not a Fit";
      case "competitor_selected":
        return "Another Tasker Hired";
      default:
        return "Declined";
    }
  };

  const handleConfirmHire = () => {
    setActionError(null);
    startAcceptTransition(async () => {
      const formData = new FormData();
      formData.append("taskId", applicant.taskId);
      formData.append("applicationId", applicant.id);

      const res = await acceptApplicationAction(formData);

      if (res.success) {
        setHireModalOpen(false);
        router.refresh();
      } else {
        setActionError(
          res.error || "Failed to accept quote. Please try again.",
        );
      }
    });
  };

  const handleConfirmDecline = () => {
    setActionError(null);
    startDeclineTransition(async () => {
      const formData = new FormData();
      formData.append("taskId", applicant.taskId);
      formData.append("applicationId", applicant.id);
      formData.append("reason", declineReason);
      if (declineFeedback.trim()) {
        formData.append("feedback", declineFeedback.trim());
      }

      const res = await rejectApplicationAction(formData);

      if (res.success) {
        setDeclineModalOpen(false);
        router.refresh();
      } else {
        setActionError(
          res.error || "Failed to decline quote. Please try again.",
        );
      }
    });
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4.5 sm:p-6 shadow-xs transition hover:border-emerald-200 hover:shadow-md dark:border-slate-800/90 dark:bg-slate-900">
        {/* Top Header: Avatar, Name, Badges & Status */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {/* Avatar */}
            <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-2xl overflow-hidden bg-emerald-100/80 text-emerald-800 flex items-center justify-center font-black text-lg border border-emerald-200/80 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800/60">
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt={name}
                  fill
                  className="object-cover"
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  className="text-base sm:text-lg font-black text-slate-900 hover:text-emerald-600 transition dark:text-white dark:hover:text-emerald-400 text-left cursor-pointer"
                >
                  {name}
                </button>

                {isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60">
                    <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
                    <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    Unverified
                  </span>
                )}

                {revisionCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60">
                    <RotateCcw className="h-2.5 w-2.5" />
                    Revised Offer {revisionCount > 1 ? `(${revisionCount})` : ""}
                  </span>
                )}
              </div>

              {headline && (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-1 font-medium">
                  {headline}
                </p>
              )}

              {/* Dynamic Sub-Meta: Location & Rating */}
              <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                {locationDisplay && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    <span>{locationDisplay}</span>
                  </span>
                )}

                {hasRating && effectiveRating != null ? (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{effectiveRating.toFixed(1)}</span>
                    <span className="font-normal text-slate-400 text-[11px]">
                      ({actualReviewCount})
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    No reviews yet
                  </span>
                )}

                {completedTasks > 0 && (
                  <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                    • {completedTasks} task{completedTasks === 1 ? "" : "s"} done
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Proposal Quote Pill */}
          <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-start gap-1 rounded-2xl bg-emerald-50/70 p-3 sm:bg-transparent sm:p-0 dark:bg-emerald-950/20 sm:dark:bg-transparent border border-emerald-100 sm:border-0 dark:border-emerald-900/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:text-right">
              Proposed Quote
            </span>
            <div className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400">
              {currencySymbol}
              {priceFormatted}
            </div>
            {applicant.estimatedDuration && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 sm:justify-end">
                <Clock className="h-3 w-3" />
                {applicant.estimatedDuration}
              </span>
            )}
          </div>
        </div>

        {/* Cover Letter / Proposal Content */}
        <div className="mt-4 rounded-2xl bg-slate-50/80 p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed dark:bg-slate-800/50 dark:text-slate-300 border border-slate-100 dark:border-slate-800/80">
          <p className="font-semibold text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
            Tasker&apos;s Proposal
          </p>
          {applicant.proposal?.trim() ? (
            <p className="whitespace-pre-line italic">
              &ldquo;{applicant.proposal}&rdquo;
            </p>
          ) : (
            <p className="italic text-slate-400 dark:text-slate-500">
              No written cover letter provided with this quote.
            </p>
          )}
        </div>

        {!isVerified && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="text-[11px] font-medium leading-tight">
              <strong className="font-semibold">Escrow Protected:</strong> 10% platform fee held in escrow until you approve the completed task.
            </span>
          </div>
        )}

        {/* Skills Preview */}
        {skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Skills:
            </span>
            {skills.slice(0, 4).map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {skill}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="text-[11px] font-semibold text-slate-400">
                +{skills.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* Action Bar */}
        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500" />
            <span>View Profile &amp; Credentials</span>
          </button>

          <div className="flex items-center gap-2">
            {isPending && !isAssigned && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActionError(null);
                    setDeclineModalOpen(true);
                  }}
                  className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 hover:border-rose-300 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-900/50 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Decline</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionError(null);
                    setHireModalOpen(true);
                  }}
                  className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs shadow-emerald-950/20 transition hover:bg-emerald-700 active:scale-[0.98] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Accept &amp; Hire</span>
                </button>
              </>
            )}

            {isAccepted && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-100 px-4 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Hired for this Task
              </span>
            )}

            {isRejected && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <XCircle className="h-4 w-4 text-slate-400" />
                <span>{getRejectionReasonBadge()}</span>
              </span>
            )}

            {isWithdrawn && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-bold text-slate-400 dark:bg-slate-800">
                Withdrawn by Tasker
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── MODAL 1: In-Context Profile Quick View ── */}
      {profileModalOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-100 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              className="fixed inset-0"
              onClick={() => setProfileModalOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-10 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative h-14 w-14 shrink-0 rounded-2xl overflow-hidden bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xl border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
                    {avatarSrc ? (
                      <Image
                        src={avatarSrc}
                        alt={name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <span>{initial}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
                        {name}
                      </h3>
                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <ShieldCheck className="h-3 w-3 text-emerald-600" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300">
                          <Clock className="h-3 w-3 text-amber-600" />
                          Unverified
                        </span>
                      )}
                    </div>
                    {headline && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium truncate mt-0.5">
                        {headline}
                      </p>
                    )}
                    {locationDisplay && (
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" />
                        {locationDisplay}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Dynamic Metric Grid: Always strictly aligned with actual review count */}
              <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {completedTasks}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                    Tasks Done
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center text-center border-x border-slate-200 dark:border-slate-700">
                  <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1">
                    {hasRating && effectiveRating != null ? (
                      <>
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {effectiveRating.toFixed(1)}
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                    {hasRating
                      ? `${actualReviewCount} ${
                          actualReviewCount === 1 ? "Review" : "Reviews"
                        }`
                      : "No Reviews"}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center text-center">
                  <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    {baseRateNum && baseRateNum > 0
                      ? `From ₦${baseRateNum.toLocaleString()}`
                      : "Custom Quote"}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                    Starting Rate
                  </span>
                </div>
              </div>

              {/* Quote on this Task Box */}
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Bid For This Task:
                  </span>
                  <span className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-400">
                    {currencySymbol}
                    {priceFormatted}
                  </span>
                </div>
                {applicant.estimatedDuration && (
                  <p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400/80">
                    Estimated Timeline:{" "}
                    <strong>{applicant.estimatedDuration}</strong>
                  </p>
                )}
                {applicant.proposal && (
                  <p className="mt-2 text-xs italic text-slate-700 dark:text-slate-300 border-t border-emerald-200/60 pt-2 dark:border-emerald-900/40">
                    &ldquo;{applicant.proposal}&rdquo;
                  </p>
                )}
              </div>

              {/* About / Bio */}
              <div className="mt-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  About the Tasker
                </h4>
                {bio ? (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {bio}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    This tasker has not added a detailed bio yet.
                  </p>
                )}
              </div>

              {/* Skills */}
              <div className="mt-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Skills &amp; Specialties
                </h4>
                {skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60"
                      >
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{skill}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No specific skill tags listed by this tasker.
                  </p>
                )}
              </div>

              {/* ── ACCURATE REVIEWS SECTION (NEVER SHOWS FAKE 5.0 FALLBACK) ── */}
              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Customer Reviews ({reviewsList.length})
                  </h4>
                  {hasRating && effectiveRating != null && (
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>{effectiveRating.toFixed(1)}</span>
                    </span>
                  )}
                </div>

                {reviewsList.length > 0 ? (
                  <div className="space-y-3">
                    {reviewsList.slice(0, 3).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {rev.authorName || "Verified Customer"}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < Number(rev.rating)
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-slate-300 dark:text-slate-700"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {rev.taskTitle && (
                          <p className="mt-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Job: {rev.taskTitle}
                          </p>
                        )}
                        {rev.comment && (
                          <p className="mt-1 text-slate-600 dark:text-slate-300 italic">
                            &ldquo;{rev.comment}&rdquo;
                          </p>
                        )}
                        {rev.createdAt && (
                          <p className="mt-1 text-[10px] text-slate-400">
                            {new Date(rev.createdAt).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    No customer reviews yet. Be the first to review this tasker upon completion.
                  </p>
                )}
              </div>

              {/* Completed Jobs */}
              {completedJobsList.length > 0 && (
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Completed Work ({completedJobsList.length})
                  </h4>
                  <div className="space-y-2">
                    {completedJobsList.slice(0, 3).map((job) => (
                      <div
                        key={job.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white truncate">
                          {job.title}
                        </span>
                        {job.completedAt && (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(job.completedAt).toLocaleDateString("en-GB", {
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link
                  href={`/taskers/${applicant.taskerId}`}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>View Full Public Profile</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="w-full sm:w-auto min-h-11 rounded-xl bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 transition cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* ── MODAL 2: Hire Confirmation Dialog ── */}
      {hireModalOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              className="fixed inset-0"
              onClick={() => !isPendingAccept && setHireModalOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-10">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    Hire {name}?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Accept contract quote for {taskTitle}
                  </p>
                </div>
              </div>

              {/* Financial Breakdown Table */}
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30 text-xs space-y-2">
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Agreed Job Quote (Deposit Amount)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {currencySymbol}{priceFormatted}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span>Platform Escrow Fee (10%)</span>
                    <Info className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {currencySymbol}{escrowFeeAmount.toLocaleString()}
                  </span>
                </div>
                <div className="border-t border-emerald-200/80 dark:border-emerald-900/60 pt-2 flex items-center justify-between font-bold text-slate-900 dark:text-white">
                  <span>Tasker Take-Home Payout (90%)</span>
                  <span className="text-sm text-[#087F5B] dark:text-emerald-400">
                    {currencySymbol}{netTaskerPayout.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Funds will be deposited into Escrow and only released when you inspect and approve the completed job.
                </span>
              </div>

              {actionError && (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold">
                  {actionError}
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setHireModalOpen(false)}
                  disabled={isPendingAccept}
                  className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  Back
                </button>

                <button
                  type="button"
                  onClick={handleConfirmHire}
                  disabled={isPendingAccept}
                  className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {isPendingAccept ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Assigning Tasker...</span>
                    </>
                  ) : (
                    <span>Confirm &amp; Proceed to Escrow</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* ── MODAL 3: Decline Quote Dialog ── */}
      {declineModalOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              className="fixed inset-0"
              onClick={() => !isPendingDecline && setDeclineModalOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-10">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  <XCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    Decline Quote from {name}?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select a reason to guide the tasker or invite a counter-offer.
                  </p>
                </div>
              </div>

              {/* Reason Selection Radio Group */}
              <div className="mt-4 space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Reason for Declining
                </label>

                <div className="space-y-2">
                  <label
                    className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${
                      declineReason === "price_too_high"
                        ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-500"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="declineReason"
                      value="price_too_high"
                      checked={declineReason === "price_too_high"}
                      onChange={() => setDeclineReason("price_too_high")}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Price is too high
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.2 rounded">
                          Allows Counter-Offer
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Invites {name} to submit a lower counter-offer that fits your budget.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${
                      declineReason === "timing_mismatch"
                        ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-500"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="declineReason"
                      value="timing_mismatch"
                      checked={declineReason === "timing_mismatch"}
                      onChange={() => setDeclineReason("timing_mismatch")}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Timing / Schedule conflict
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        The tasker&apos;s timeline or availability does not match your schedule.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${
                      declineReason === "not_a_fit"
                        ? "border-rose-400 bg-rose-50/40 dark:bg-rose-950/20 dark:border-rose-500"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="declineReason"
                      value="not_a_fit"
                      checked={declineReason === "not_a_fit"}
                      onChange={() => setDeclineReason("not_a_fit")}
                      className="mt-0.5 text-rose-600 focus:ring-rose-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Not a good fit / Permanently dismiss
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Permanently closes this offer. The tasker will not be able to re-quote on this task.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Optional Feedback Note */}
              <div className="mt-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                  <MessageSquare className="h-3 w-3" />
                  <span>Optional Note to Tasker</span>
                </label>
                <textarea
                  value={declineFeedback}
                  onChange={(e) => setDeclineFeedback(e.target.value)}
                  placeholder="e.g. My maximum budget is ₦20,000 for this task..."
                  rows={2}
                  maxLength={300}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/60 dark:text-white"
                />
              </div>

              {actionError && (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeclineModalOpen(false)}
                  disabled={isPendingDecline}
                  className="min-h-11 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleConfirmDecline}
                  disabled={isPendingDecline}
                  className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-xs sm:text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                >
                  {isPendingDecline ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Declining...</span>
                    </>
                  ) : (
                    <span>Decline Quote</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}