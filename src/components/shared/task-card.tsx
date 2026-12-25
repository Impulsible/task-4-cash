/* eslint-disable @typescript-eslint/no-unused-vars */
import Link from 'next/link';
import {
  MapPin,
  ArrowRight,
  Clock,
  Tag,
  ShieldCheck,
  Wifi,
  Video,
  Camera,
  Play,
  Flame,
  User,
} from 'lucide-react';
import { parseMediaUrls, isVideoUrl } from '@/lib/media';

export interface TaskCardProps {
  id: string;
  title: string;
  description: string;
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  currency?: string | null;
  city?: string | null;
  status?: string | null;
  publishedAt?: Date | string | null;
  categoryName?: string | null;
  type?: string | null;
  urgency?: string | null;
  mediaUrls?: unknown;
  customerName?: string | null;
  customerAvatar?: string | null;
}

/**
 * Normalizes any numerical input to standard Naira.
 * Handles:
 * - 100 / 120 (100x kobo scaling glitch) -> 10,000 / 12,000
 * - 1,000,000 / 1,200,000 (Kobo minor units) -> 10,000 / 12,000
 * - 10,000 / 12,000 (Direct Naira) -> 10,000 / 12,000
 * - "10k" / "12k" -> 10,000 / 12,000
 */
function normalizeNaira(val: unknown): number {
  if (val == null) return 0;
  if (typeof val === 'number') {
    if (isNaN(val) || val <= 0) return 0;
    // Fix 100x scaled values (e.g. 100 -> 10,000, 120 -> 12,000)
    if (val > 0 && val <= 500) return Math.round(val * 100);
    // Convert Kobo minor units (e.g. 1,000,000 -> 10,000)
    if (val >= 500000) return Math.round(val / 100);
    return Math.round(val);
  }
  let str = String(val).trim().toLowerCase();
  if (!str) return 0;
  const hasK = str.endsWith('k') || str.includes('k');
  const hasM = str.endsWith('m') || str.includes('m');
  str = str.replace(/[₦$£€,\s]/g, '');
  if (hasK) {
    const base = parseFloat(str.replace(/k/g, ''));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }
  if (hasM) {
    const base = parseFloat(str.replace(/m/g, ''));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }
  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return 0;
  if (num > 0 && num <= 500) return Math.round(num * 100);
  if (num >= 500000) return Math.round(num / 100);
  return Math.round(num);
}

function formatNairaDisplay(amount: number, currency = 'NGN'): string {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₦${amount.toLocaleString('en-NG')}`;
  }
}

export function formatTaskBudget(
  minVal?: number | string | null,
  maxVal?: number | string | null,
  currency = 'NGN'
): string {
  const normMin = minVal != null ? normalizeNaira(minVal) : 0;
  const normMax = maxVal != null ? normalizeNaira(maxVal) : 0;
  const hasMin = normMin > 0;
  const hasMax = normMax > 0;

  if (!hasMin && !hasMax) return 'Open to offers';

  if (hasMin && hasMax) {
    if (normMin === normMax || normMax <= normMin) {
      return formatNairaDisplay(normMin, currency);
    }
    return `${formatNairaDisplay(normMin, currency)} – ${formatNairaDisplay(
      normMax,
      currency
    )}`;
  }

  if (hasMin) return `From ${formatNairaDisplay(normMin, currency)}`;
  return `Up to ${formatNairaDisplay(normMax, currency)}`;
}

export function getBudgetLabel(
  minVal?: number | string | null,
  maxVal?: number | string | null
): string {
  const normMin = minVal != null ? normalizeNaira(minVal) : 0;
  const normMax = maxVal != null ? normalizeNaira(maxVal) : 0;
  const hasMin = normMin > 0;
  const hasMax = normMax > 0;

  if (!hasMin && !hasMax) return 'Open pricing';
  if (hasMin && hasMax) {
    if (normMin === normMax || normMax <= normMin) return 'Fixed price';
    return 'Budget range';
  }
  if (hasMin) return 'Starting from';
  return 'Budget up to';
}

function timeAgo(input?: Date | string | null): string {
  if (!input) return 'Recently posted';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return 'Recently posted';
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

export function TaskCard({
  id,
  title,
  description,
  budgetMin,
  budgetMax,
  currency,
  city,
  publishedAt,
  categoryName,
  type,
  urgency,
  mediaUrls: rawMediaUrls,
  customerName,
  customerAvatar,
}: TaskCardProps) {
  const mediaList = parseMediaUrls(rawMediaUrls);
  const hasMedia = mediaList.length > 0;
  const firstMedia = mediaList[0];
  const firstIsVideo = isVideoUrl(firstMedia);

  const budgetDisplay = formatTaskBudget(budgetMin, budgetMax, currency || 'NGN');
  const budgetLabel = getBudgetLabel(budgetMin, budgetMax);
  const normMin = budgetMin != null ? normalizeNaira(budgetMin) : 0;
  const normMax = budgetMax != null ? normalizeNaira(budgetMax) : 0;
  const isFixed =
    (normMin > 0 && normMax > 0 && normMin === normMax) ||
    (normMin > 0 && normMax <= 0) ||
    (normMax > 0 && normMin <= 0);

  const isUrgent = urgency === 'urgent' || urgency === 'high';

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 dark:border-navy-800 bg-white dark:bg-navy-900 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-[0_24px_48px_-20px_rgba(6,95,70,0.35)]">
      {/* 🖼️ MEDIA COVER BANNER */}
      {hasMedia && (
        <Link
          href={`/tasks/${id}`}
          className="relative block aspect-video w-full overflow-hidden bg-slate-900 border-b border-slate-100 dark:border-navy-800"
        >
          {firstIsVideo ? (
            <div className="relative flex h-full w-full items-center justify-center bg-navy-950">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/90 text-white shadow-lg shadow-black/40">
                <Play className="h-6 w-6 fill-white text-white ml-0.5" />
              </div>
              <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-emerald-400 backdrop-blur">
                Video attached
              </span>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={firstMedia}
              alt={title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          )}

          {mediaList.length > 1 && (
            <span className="absolute top-2.5 right-2.5 rounded-md bg-navy-950/80 px-2 py-1 text-[10px] font-bold text-white backdrop-blur border border-white/10">
              +{mediaList.length - 1} more
            </span>
          )}

          {isUrgent && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-rose-600/90 px-2 py-1 text-[10px] font-bold text-white backdrop-blur shadow-sm">
              <Flame className="h-3 w-3" /> Urgent
            </span>
          )}
        </Link>
      )}

      <div className="flex flex-1 flex-col p-5">
        {/* Category + Time */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-emerald-200/70 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <Tag className="h-3 w-3 shrink-0" />
            <span className="truncate">{categoryName || 'General Services'}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-400">
            <Clock className="h-3 w-3" />
            {timeAgo(publishedAt)}
          </span>
        </div>

        {/* Title */}
        <Link
          href={`/tasks/${id}`}
          className="mt-3 block rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <h3 className="line-clamp-2 min-h-11 text-[15px] font-bold leading-snug text-navy-950 dark:text-white transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
            {title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 min-h-9 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>

        {/* Location + Tags */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span className="truncate">{city || 'Lagos State'}</span>
          </span>

          {type ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-navy-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              {type === 'remote' ? <Wifi className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
              {type === 'remote' ? 'Remote' : 'On-site'}
            </span>
          ) : null}

          {hasMedia && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
              {firstIsVideo ? <Video className="h-3 w-3" /> : <Camera className="h-3 w-3" />}
              <span>{firstIsVideo ? 'Video' : `${mediaList.length} Photos`}</span>
            </span>
          )}

          {isFixed ? (
            <span className="inline-flex items-center rounded-md bg-navy-950 dark:bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:text-navy-950">
              Fixed
            </span>
          ) : null}
        </div>

        {/* Optional Customer Strip */}
        {customerName && (
          <div className="mt-3 flex items-center gap-2 pt-2 border-t border-slate-100/80 dark:border-navy-800/80 text-xs text-slate-500 dark:text-slate-400">
            <div className="h-5 w-5 rounded-full bg-slate-100 dark:bg-navy-800 flex items-center justify-center overflow-hidden shrink-0 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              {customerAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={customerAvatar} alt={customerName} className="h-full w-full object-cover" />
              ) : (
                customerName.charAt(0).toUpperCase()
              )}
            </div>
            <span className="truncate">
              Posted by <span className="font-semibold text-slate-700 dark:text-slate-200">{customerName}</span>
            </span>
          </div>
        )}

        {/* Budget + CTA */}
        <div className="mt-4 border-t border-slate-100 dark:border-navy-800 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {budgetLabel}
          </p>
          <p className="mt-0.5 truncate text-lg font-extrabold tabular-nums tracking-tight text-navy-950 dark:text-white">
            {budgetDisplay}
          </p>

          <Link
            href={`/tasks/${id}`}
            className="mt-3 flex min-h-10.5 w-full items-center justify-center gap-1.5 rounded-xl bg-navy-950 dark:bg-emerald-600 text-[13px] font-bold text-white transition-all hover:bg-emerald-700 dark:hover:bg-emerald-500"
          >
            <span>View & Quote</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3 w-3" />
            Escrow protected
          </p>
        </div>
      </div>
    </article>
  );
}