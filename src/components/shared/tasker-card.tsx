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
import { maskContactInfo } from "@/lib/security/anti-circumvention";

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
  state = "Nigeria",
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
  const totalCompleted = completedTasksCount ?? completedTasks ?? 0;

  // 1. Dynamic review rating validation: strictly hide stars and scores when reviews == 0
  const hasReviews = totalReviews > 0 && Number(rating) > 0;
  const numericRating = hasReviews ? Number(rating) : 0;

  // 2. Anti-circumvention: mask phone numbers / WhatsApp links in public preview text
  const sanitizedHeadline = headline ? maskContactInfo(headline, false) : null;
  const sanitizedBio = bio ? maskContactInfo(bio, false) : null;

  // 3. Dynamic Years of Experience: cleanly omitted if null, zero, or unrecorded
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

  // 4. Dynamic 1:1 Whole Naira Pricing (Starting Fee representation)
  const rawRate = startingRate ?? hourlyRate;
  const numericRate =
    typeof rawRate === "number" && !isNaN(rawRate) && rawRate > 0
      ? rawRate
      : typeof rawRate === "string" &&
          !isNaN(Number(rawRate)) &&
          Number(rawRate) > 0
        ? Number(rawRate)
        : null;

  // 5. Location Formatting: Displays LGA/City and State
  const locationText = React.useMemo(() => {
    if (lga && state && state !== "Nigeria") return `${lga}, ${state}`;
    if (city && state && state !== "Nigeria") return `${city}, ${state}`;
    if (location) return location.replace(/,\s*Nigeria$/i, "").trim();
    if (lga) return `${lga}, Nigeria`;
    if (city) return `${city}, Nigeria`;
    if (state) return state;
    return "Lagos, Nigeria";
  }, [lga, city, state, location]);

  // 6. User initials avatar fallback
  const initials = React.useMemo(() => {
    if (!name) return "TK";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }, [name]);

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900",
        className
      )}
    >
      <div>
        {/* Top Header: Avatar + Verification Badge + Name */}
        <div className="flex items-start gap-3.5">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
            {photo ? (
              <Image
                src={photo}
                alt={name || "Tasker"}
                fill
                sizes="56px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-emerald-600 to-teal-800 text-sm font-black text-white">
                {initials}
              </div>
            )}

            {isVerified ? (
              <span
                title="Identity & BVN/NIN Verified"
                className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white dark:ring-slate-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span
                title="Identity Verification Pending Review"
                className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-white ring-2 ring-white dark:ring-slate-900"
              >
                <Clock className="h-3 w-3" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/taskers/${profileId}`}
                className="truncate font-heading text-base font-bold text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400"
              >
                {name}
              </Link>
              {isVerified && (
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-label="Identity & BVN/NIN Verified"
                />
              )}
            </div>

            {/* Professional Headline */}
            <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-400">
              {sanitizedHeadline ||
                (isVerified
                  ? "Verified Trade Professional"
                  : "Tasker & Trade Specialist")}
            </p>

            {/* Metadata Row: Rating + Completed Tasks + Experience + Location */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              {/* Rating badge */}
              {hasReviews ? (
                <div className="flex items-center gap-1 font-bold text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{numericRating.toFixed(1)}</span>
                  <span className="font-normal text-slate-400 dark:text-slate-500">
                    ({totalReviews})
                  </span>
                </div>
              ) : (
                <span className="font-medium text-slate-400 dark:text-slate-500">
                  No reviews yet
                </span>
              )}

              {/* Completed Tasks Count Badge */}
              {totalCompleted > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <div className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    <Briefcase className="h-3 w-3 shrink-0" />
                    <span>
                      {totalCompleted} {totalCompleted === 1 ? "job" : "jobs"}
                    </span>
                  </div>
                </>
              )}

              {/* Years of Experience */}
              {expText && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                    <Award className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{expText}</span>
                  </div>
                </>
              )}

              <span className="text-slate-300 dark:text-slate-700">•</span>

              {/* Safe Location */}
              <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{locationText}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bio Snippet */}
        {sanitizedBio && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {sanitizedBio}
          </p>
        )}

        {/* Trade / Skills Badges */}
        {skills && skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {skills.slice(0, 4).map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {skill}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-400 dark:bg-slate-800">
                +{skills.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: Starting Rate vs Custom Quote */}
      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div>
            {numericRate ? (
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Starting Rate
                </span>
                <p className="font-heading text-sm font-extrabold text-[#087F5B] dark:text-emerald-400">
                  From ₦{numericRate.toLocaleString()}
                </p>
              </div>
            ) : (
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Pricing
                </span>
                <div className="mt-0.5">
                  <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    Custom Quote
                  </span>
                </div>
              </div>
            )}
          </div>

          <Link
            href={`/taskers/${profileId}`}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-600 group-hover:bg-emerald-600 dark:bg-slate-800 dark:hover:bg-emerald-600 cursor-pointer"
          >
            <span>View Profile</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export { TaskerCard as TaskCard, type TaskerCardProps as TaskCardProps };
export default TaskerCard;