/* eslint-disable @typescript-eslint/no-unused-vars */
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Star,
  MapPin,
  CheckCircle2,
  Award,
  ArrowRight,
  Clock,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface TaskerCardProps {
  userId: string;
  id?: string;
  name: string;
  headline?: string | null;
  avatarUrl?: string | null;
  avatar?: string | null;
  bio?: string | null;
  skills?: string[];
  city?: string | null;
  state?: string | null;
  lga?: string | null;
  location?: string | null;
  yearsExperience?: number | string | null;
  yearsOfExperience?: number | string | null;
  isVerified?: boolean;
  rating?: number;
  reviewCount?: number;
  reviewsCount?: number;
  completedTasksCount?: number;
  completedTasks?: number;
  hourlyRate?: number | string | null;
  startingRate?: number | string | null;
  badge?: string | null;
  className?: string;
}

export function TaskerCard({
  userId,
  id,
  name,
  headline,
  avatarUrl,
  avatar,
  bio,
  skills = [],
  city,
  state = "Lagos",
  lga,
  location,
  yearsExperience,
  yearsOfExperience,
  isVerified = false,
  rating = 0,
  reviewCount,
  reviewsCount,
  completedTasksCount,
  completedTasks,
  hourlyRate,
  startingRate,
  className,
}: TaskerCardProps) {
  const profileId = userId || id || "";
  const photo = avatarUrl || avatar;
  const totalReviews = reviewsCount ?? reviewCount ?? 0;

  // 1. Dynamic review rating validation: strictly hide stars and scores when reviews == 0
  const hasReviews = totalReviews > 0 && Number(rating) > 0;
  const numericRating = hasReviews ? Number(rating) : 0;

  // 2. Dynamic Years of Experience: cleanly omitted if null or 0
  const rawExp = yearsExperience ?? yearsOfExperience;
  const numExp =
    typeof rawExp === "number" && !isNaN(rawExp) && rawExp > 0
      ? rawExp
      : typeof rawExp === "string" &&
          !isNaN(Number(rawExp)) &&
          Number(rawExp) > 0
        ? Number(rawExp)
        : null;

  const expText = numExp
    ? `${numExp} ${numExp === 1 ? "yr" : "yrs"} exp`
    : null;

  // 3. Dynamic 1:1 Whole Naira Pricing (Zero kobo multiplication or division)
  const rawRate = startingRate ?? hourlyRate;
  const numericRate =
    typeof rawRate === "number" && !isNaN(rawRate) && rawRate > 0
      ? rawRate
      : typeof rawRate === "string" &&
          !isNaN(Number(rawRate)) &&
          Number(rawRate) > 0
        ? Number(rawRate)
        : null;

  // 4. Safe Location Formatting: Displays LGA and State only (Masks private street addresses)
  const locationText = React.useMemo(() => {
    if (lga && state) return `${lga}, ${state}`;
    if (city && state) return `${city}, ${state}`;
    if (location) return location.replace(/,\s*Nigeria$/i, "").trim();
    if (lga) return `${lga}, Lagos`;
    if (city) return `${city}, Lagos`;
    if (state) return `${state}, Nigeria`;
    return "Lagos, Nigeria";
  }, [lga, city, state, location]);

  // 5. Fallback user initials generator
  const initials = React.useMemo(() => {
    if (!name) return "T";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }, [name]);

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-lg dark:border-navy-800 dark:bg-navy-900",
        className,
      )}
    >
      <div>
        {/* Top Header: Avatar + Verification Badge + Name */}
        <div className="flex items-start gap-3.5">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-navy-100 bg-navy-50 dark:border-navy-800 dark:bg-navy-800">
            {photo ? (
              <Image
                src={photo}
                alt={name || "Tasker"}
                fill
                sizes="56px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-brand-600 to-navy-900 text-sm font-black text-white">
                {initials}
              </div>
            )}

            {isVerified ? (
              <span
                title="NIN & BVN Verified"
                className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-navy-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span
                title="Verification Pending Review"
                className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-white ring-2 ring-white dark:ring-navy-900"
              >
                <Clock className="h-3 w-3" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/taskers/${profileId}`}
                className="truncate font-heading text-base font-bold text-navy-950 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400"
              >
                {name}
              </Link>
              {isVerified && (
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-emerald-500"
                  aria-label="NIN & BVN Verified"
                />
              )}
            </div>

            {/* Dynamic Headline */}
            <p className="truncate text-xs font-medium text-navy-600 dark:text-navy-400">
              {headline ||
                (isVerified
                  ? "Verified Lagos Artisan & Tasker"
                  : "Lagos Artisan & Trade Specialist")}
            </p>

            {/* Dynamic Metadata Row: Rating + Years of Experience + Safe Location */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              {/* Rating badge */}
              {hasReviews ? (
                <div className="flex items-center gap-1 font-bold text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{numericRating.toFixed(1)}</span>
                  <span className="font-normal text-navy-400 dark:text-navy-500">
                    ({totalReviews})
                  </span>
                </div>
              ) : (
                <span className="font-medium text-navy-500 dark:text-navy-400">
                  No reviews yet
                </span>
              )}

              <span>•</span>

              {/* Dynamic Years of Experience (Rendered only if provided by tasker) */}
              {expText && (
                <>
                  <div className="flex items-center gap-1 font-semibold text-brand-700 dark:text-brand-300">
                    <Award className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
                    <span>{expText}</span>
                  </div>
                  <span>•</span>
                </>
              )}

              {/* Safe Location (LGA, State) */}
              <div className="flex items-center gap-1 text-navy-500 dark:text-navy-400">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-navy-400" />
                <span className="truncate">{locationText}</span>
              </div>
            </div>
          </div>
        </div>

        {/* About Their Work (Bio / Description snippet) */}
        {bio && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-navy-600 dark:text-navy-300">
            {bio}
          </p>
        )}

        {/* Trade / Skills Badges */}
        {skills && skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {skills.slice(0, 4).map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="rounded-lg bg-navy-50 px-2.5 py-1 text-[11px] font-semibold text-navy-700 dark:bg-navy-800 dark:text-navy-300"
              >
                {skill}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="rounded-lg bg-navy-50 px-2 py-1 text-[11px] font-semibold text-navy-400 dark:bg-navy-800">
                +{skills.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: Dynamic Starting Rate vs. Quote on Request */}
      <div className="mt-5 border-t border-navy-800/10 pt-4 dark:border-navy-800/60">
        <div className="flex items-center justify-between gap-2">
          <div>
            {numericRate ? (
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                  Starting Rate
                </span>
                <p className="font-heading text-sm font-extrabold text-brand-600 dark:text-brand-400">
                  ₦{numericRate.toLocaleString()}
                  <span className="text-[10px] font-normal text-navy-500 dark:text-navy-400">
                    /hr
                  </span>
                </p>
              </div>
            ) : (
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                  Pricing
                </span>
                <div>
                  <span className="inline-flex items-center rounded-lg bg-navy-100/80 px-2.5 py-1 text-xs font-bold text-navy-800 dark:bg-navy-800 dark:text-navy-200">
                    Quote on Request
                  </span>
                </div>
              </div>
            )}
          </div>

          <Link
            href={`/taskers/${profileId}`}
            className="inline-flex items-center gap-1 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-brand-600 group-hover:bg-brand-600 dark:bg-navy-800 dark:hover:bg-brand-600"
          >
            <span>View Profile</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// Aliases for full backward compatibility across all existing pages
export { TaskerCard as TaskCard, type TaskerCardProps as TaskCardProps };
export default TaskerCard;