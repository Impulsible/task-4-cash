/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import { useState, useTransition } from "react";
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
} from "lucide-react";
import { rejectApplicationAction } from "@/modules/applications/actions";
import { acceptApplicationAction } from "@/modules/bookings/actions";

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
  } | null;
}

interface ApplicantCardProps {
  applicant: ApplicantData;
  taskTitle?: string;
  taskBudgetDisplay?: string;
  isTaskAssignedOrClosed?: boolean;
}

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

export function ApplicantCard({
  applicant,
  taskTitle = "Task Request",
  taskBudgetDisplay,
  isTaskAssignedOrClosed = false,
}: ApplicantCardProps) {
  const router = useRouter();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [hireModalOpen, setHireModalOpen] = useState(false);
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isPendingAccept, startAcceptTransition] = useTransition();
  const [isPendingDecline, startDeclineTransition] = useTransition();

  // Dynamic Data Computation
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

  const rawRating =
    applicant.tasker?.averageRating ?? applicant.taskerAverageRating;
  const ratingNum = rawRating != null ? Number(rawRating) : null;
  const totalReviews = Number(
    applicant.tasker?.totalReviews ?? applicant.taskerTotalReviews ?? 0,
  );
  const hasRating =
    ratingNum != null && !isNaN(ratingNum) && ratingNum > 0 && totalReviews > 0;

  const completedTasks = Number(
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

  const priceFormatted = Number(applicant.proposedPrice || 0).toLocaleString();
  const currencySymbol = applicant.currency === "USD" ? "$" : "₦";

  const isPending = applicant.status === "pending";
  const isAccepted = applicant.status === "accepted";
  const isRejected = applicant.status === "rejected";
  const isWithdrawn = applicant.status === "withdrawn";

  // Hire Confirmation
  const handleConfirmHire = () => {
    setActionError(null);
    startAcceptTransition(async () => {
      const res = await acceptApplicationAction({
        applicationId: applicant.id,
      });

      if (res.success && res.bookingId) {
        setHireModalOpen(false);
        router.push(`/bookings/${res.bookingId}`);
      } else {
        setActionError(
          res.error || "Failed to accept quote. Please try again.",
        );
      }
    });
  };

  // Decline Confirmation
  const handleConfirmDecline = () => {
    setActionError(null);
    startDeclineTransition(async () => {
      const res = await rejectApplicationAction(applicant.id);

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
        {/* Top Header: Avatar, Name, Rating & Status */}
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
                    NIN &amp; BVN Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
                    <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    Unverified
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

                {hasRating && ratingNum != null ? (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{ratingNum.toFixed(1)}</span>
                    <span className="font-normal text-slate-400 text-[11px]">
                      ({totalReviews})
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    No reviews yet
                  </span>
                )}

                {completedTasks > 0 && (
                  <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                    • {completedTasks} task{completedTasks === 1 ? "" : "s"}{" "}
                    done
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

        {/* Unverified Escrow Reassurance Notice */}
        {!isVerified && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2.5 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="text-[11px] font-medium leading-tight">
              <strong className="font-semibold">Escrow Protected:</strong> Payment held safely in escrow until you approve the finished job.
            </span>
          </div>
        )}

        {/* Dynamic Skills Preview */}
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
          {/* Quick Profile View Link */}
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500" />
            <span>View Profile &amp; Credentials</span>
          </button>

          {/* Status-Aware Action Group */}
          <div className="flex items-center gap-2">
            {isPending && !isTaskAssignedOrClosed && (
              <>
                <button
                  type="button"
                  onClick={() => setDeclineModalOpen(true)}
                  className="inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 hover:border-rose-300 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-900/50 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Decline</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHireModalOpen(true)}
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
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <XCircle className="h-4 w-4" />
                Declined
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

      {/* ── MODAL 1: In-Context Profile Quick View (Navigates directly in same tab) ── */}
      {profileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            className="fixed inset-0"
            onClick={() => setProfileModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-10 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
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

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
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
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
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
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Dynamic Metric Grid */}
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
                  {hasRating && ratingNum != null ? (
                    <>
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {ratingNum.toFixed(1)}
                    </>
                  ) : (
                    "—"
                  )}
                </span>
                <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                  {hasRating ? `${totalReviews} Reviews` : "No Reviews"}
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

            {/* Escrow Reassurance Modal Callout for Unverified Tasker */}
            {!isVerified && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                <Lock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="text-xs font-medium leading-snug">
                  <strong className="font-semibold">Escrow Protection:</strong> Payment held safely in escrow until you approve the finished job.
                </span>
              </div>
            )}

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

            {/* Footer / Full Profile Link (Directed to page in SAME TAB) */}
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
      )}

      {/* ── MODAL 2: Hire Confirmation Dialog with Escrow Guarantee ── */}
      {hireModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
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
                  Accept quote of {currencySymbol}
                  {priceFormatted}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex items-start gap-2">
                <Lock className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-emerald-900 dark:text-emerald-200 leading-relaxed font-medium">
                  <strong>Escrow Protection:</strong> Accepting this quote will
                  assign the task and generate your booking invoice. Funds are
                  held safely in escrow and only released when you approve
                  completed work.
                </p>
              </div>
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
                    <span>Creating Booking...</span>
                  </>
                ) : (
                  <span>Confirm &amp; Continue</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Decline Quote Dialog ── */}
      {declineModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            className="fixed inset-0"
            onClick={() => !isPendingDecline && setDeclineModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <XCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Decline Quote?
                </h3>
                <p className="text-xs text-slate-500">
                  Decline quote from {name}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This will mark {name}&apos;s bid as declined. You can continue
              reviewing other applicants for your task.
            </p>

            {actionError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold">
                {actionError}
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
      )}
    </>
  );
}