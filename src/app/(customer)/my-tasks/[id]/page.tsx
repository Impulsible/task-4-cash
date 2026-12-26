import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { tasks, categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { TaskActions } from '@/components/shared/task-actions';
import {
  MapPin,
  Calendar,
  Clock,
  ArrowLeft,
  Tag,
  ShieldCheck,
  Film,
  Eye,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

export const metadata = {
  title: 'Task Details — Task 4 Cash',
  description: 'View details and media for your posted task.',
};

function parseMediaUrls(media: unknown): string[] {
  if (!media) return [];
  if (Array.isArray(media)) {
    return media
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((url) => url.length > 0);
  }
  if (typeof media === 'string') {
    const trimmed = media.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter((url) => url.length > 0);
        }
      } catch {}
    }
    if (trimmed.includes(',') && !trimmed.startsWith('data:')) {
      return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [trimmed];
  }
  return [];
}

function normalizeNaira(val: unknown): number {
  if (val == null) return 0;
  if (typeof val === 'number') {
    if (isNaN(val) || val <= 0) return 0;
    if (val > 0 && val <= 500) return Math.round(val * 100);
    if (val >= 500000) return Math.round(val / 100);
    return Math.round(val);
  }
  const str = String(val).trim().toLowerCase().replace(/[₦$£€,\s]/g, '');
  if (str.endsWith('k')) {
    const base = parseFloat(str.replace(/k/g, ''));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }
  if (str.endsWith('m')) {
    const base = parseFloat(str.replace(/m/g, ''));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }
  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return 0;
  if (num > 0 && num <= 500) return Math.round(num * 100);
  if (num >= 500000) return Math.round(num / 100);
  return Math.round(num);
}

function formatNairaDisplay(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}

async function MyTaskDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user || !user.id) {
    redirect('/sign-in');
  }

  const result = await db
    .select({
      task: tasks,
      category: categories,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(tasks.id, id))
    .limit(1);

  if (!result || result.length === 0) {
    notFound();
  }

  const { task, category } = result[0];

  if (task.customerId !== user.id) {
    notFound();
  }

  const mediaList = parseMediaUrls(task.mediaUrls);
  const minNaira = normalizeNaira(task.budgetMin);
  const maxNaira = normalizeNaira(task.budgetMax);

  let budgetDisplay = 'Open to Offers';
  if (minNaira > 0 && maxNaira > 0) {
    if (minNaira === maxNaira || maxNaira <= minNaira) {
      budgetDisplay = formatNairaDisplay(minNaira);
    } else {
      budgetDisplay = `${formatNairaDisplay(minNaira)} – ${formatNairaDisplay(maxNaira)}`;
    }
  } else if (minNaira > 0) {
    budgetDisplay = `From ${formatNairaDisplay(minNaira)}`;
  } else if (maxNaira > 0) {
    budgetDisplay = `Up to ${formatNairaDisplay(maxNaira)}`;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/my-tasks"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Tasks</span>
        </Link>

        <TaskActions taskId={task.id} status={task.status} />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Main Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-navy-800 dark:bg-navy-900">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full border border-emerald-200/60 bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                {task.status.replace('_', ' ')}
              </span>

              {category && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-navy-800 dark:text-slate-300">
                  <Tag className="h-3 w-3" />
                  {category.name}
                </span>
              )}

              <span className="ml-auto flex items-center gap-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
              </span>
            </div>

            <h1 className="mt-4 font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
              {task.title}
            </h1>

            <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {task.description}
            </div>

            {/* Media Gallery */}
            {mediaList.length > 0 && (
              <div className="mt-8 border-t border-slate-100 pt-6 dark:border-navy-800">
                <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-navy-950 dark:text-white">
                  <Film className="h-4 w-4 text-emerald-500" />
                  Attached Media ({mediaList.length})
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {mediaList.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-900 dark:border-navy-800"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Attachment #${idx + 1}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                        <Eye className="h-5 w-5 text-white" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Budget
            </span>
            <p className="mt-1 font-heading text-2xl font-extrabold text-navy-950 dark:text-white">
              {budgetDisplay}
            </p>

            <div className="mt-6 space-y-4 border-t border-slate-100 pt-4 text-sm dark:border-navy-800">
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <MapPin className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="truncate">
                  {task.locationType === 'remote'
                    ? 'Remote / Online'
                    : task.city || task.state || 'Lagos, Nigeria'}
                </span>
              </div>

              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Calendar className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  {task.createdAt
                    ? format(new Date(task.createdAt), 'MMM d, yyyy')
                    : 'Flexible Due Date'}
                </span>
              </div>

              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>Escrow Protected</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MyTaskDetailSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 h-5 w-36 animate-pulse rounded bg-slate-200 dark:bg-navy-800" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-navy-800 dark:bg-navy-900">
            <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-navy-800" />
            <div className="mt-4 h-8 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-navy-800" />
            <div className="mt-6 h-24 w-full animate-pulse rounded bg-slate-100 dark:bg-navy-800/60" />
          </div>
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="h-48 rounded-2xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export default function MyTaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<MyTaskDetailSkeleton />}>
      <MyTaskDetailContent params={params} />
    </Suspense>
  );
}