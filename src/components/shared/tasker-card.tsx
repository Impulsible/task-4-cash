/* eslint-disable @typescript-eslint/no-unused-vars */
import Link from "next/link";
import {
  ShieldCheck,
  Star,
  MapPin,
  CheckCircle2,
  Briefcase,
  ArrowRight,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface TaskerCardProps {
  userId: string;
  name: string | null;
  headline: string | null;
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  averageRating: string | number;
  totalReviews: number;
  completedTasksCount: number;
  skills: string[] | null;
  isVerified?: boolean;
  hourlyRate?: number | string | null;
  currency?: string | null;
  yearsExperience?: number | null;
}

export function TaskerCard({
  userId,
  name,
  headline,
  city,
  state,
  averageRating,
  totalReviews,
  completedTasksCount,
  skills,
  isVerified,
  hourlyRate,
  currency = "NGN",
  yearsExperience,
}: TaskerCardProps) {
  const displayName = name || "Verified Tasker";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const numericRating = Number(averageRating) || 0;
  const locationLabel = [city, state || "Lagos"].filter(Boolean).join(", ");
  const skillList = Array.isArray(skills) ? skills : [];

  // Parse hourly rate (stored in kobo or naira)
  const formattedRate = hourlyRate
    ? Number(hourlyRate) > 100000
      ? `₦${(Number(hourlyRate) / 100).toLocaleString()}/hr`
      : `₦${Number(hourlyRate).toLocaleString()}/hr`
    : null;

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/30 hover:shadow-md dark:border-navy-800 dark:bg-navy-900">
      <div>
        {/* Header: Avatar, Name & Verification */}
        <div className="flex items-start gap-3.5">
          <div className="relative">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-navy-900 to-navy-800 font-heading text-base font-bold text-white shadow-xs dark:from-brand-600 dark:to-brand-800">
              {initials}
            </div>
            {isVerified && (
              <span
                title="NIN & BVN Verified"
                className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white ring-2 ring-white dark:ring-navy-900"
              >
                <ShieldCheck className="h-3 w-3" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/taskers/${userId}`}
                className="truncate font-heading text-base font-bold text-navy-950 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
              >
                {displayName}
              </Link>
              {isVerified && (
                <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-extrabold uppercase text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  Verified
                </span>
              )}
            </div>

            {headline ? (
              <p className="mt-0.5 truncate text-xs font-medium text-navy-600 dark:text-navy-400">
                {headline}
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-navy-400">Professional Tasker</p>
            )}

            {locationLabel && (
              <div className="mt-1 flex items-center gap-1 text-[11px] text-navy-500 dark:text-navy-400">
                <MapPin className="h-3 w-3 shrink-0 text-navy-400" />
                <span className="truncate">{locationLabel}</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-navy-50/60 px-3 py-2 text-xs text-navy-700 dark:bg-navy-950/50 dark:text-navy-300">
          <div className="flex items-center gap-1 font-bold">
            <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
            <span className="text-navy-950 dark:text-white">
              {numericRating > 0 ? numericRating.toFixed(1) : "New"}
            </span>
            <span className="font-normal text-navy-400">({totalReviews})</span>
          </div>

          <span className="text-navy-300 dark:text-navy-700">•</span>

          <div className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            <span className="font-semibold text-navy-900 dark:text-navy-200">
              {completedTasksCount}
            </span>
            <span className="text-navy-500">jobs done</span>
          </div>

          {yearsExperience ? (
            <>
              <span className="text-navy-300 dark:text-navy-700">•</span>
              <div className="flex items-center gap-1 text-navy-600 dark:text-navy-400">
                <Clock className="h-3 w-3" />
                <span>{yearsExperience}y exp</span>
              </div>
            </>
          ) : null}
        </div>

        {/* Skills Pills */}
        {skillList.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {skillList.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="rounded-lg bg-navy-100/70 px-2 py-0.5 text-[11px] font-medium text-navy-700 dark:bg-navy-800 dark:text-navy-300"
              >
                {skill}
              </span>
            ))}
            {skillList.length > 3 && (
              <span className="rounded-lg bg-navy-100/40 px-1.5 py-0.5 text-[10px] font-semibold text-navy-500 dark:bg-navy-800/50">
                +{skillList.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: Rate & Action */}
      <div className="mt-5 flex items-center justify-between border-t border-navy-800/5 pt-3.5 dark:border-navy-800/40">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-navy-400">
            Rate
          </span>
          <span className="font-heading text-sm font-extrabold text-navy-950 dark:text-white">
            {formattedRate || "Custom Quote"}
          </span>
        </div>

        <Link
          href={`/taskers/${userId}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-brand-600 dark:bg-navy-800 dark:hover:bg-brand-600"
        >
          <span>View Profile</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}