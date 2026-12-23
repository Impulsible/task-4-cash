/* eslint-disable @typescript-eslint/no-unused-vars */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import { db } from "@/db";
import { tasks, categories, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import {
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Briefcase,
  User,
  ArrowLeft,
  Share2,
  Tag,
  AlertCircle,
  Banknote,
  Sparkles,
} from "lucide-react";

// RFC4122 UUID validator to prevent PostgreSQL 22P02 crashes on non-UUID routes
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

// Format budget amounts accurately from minor units (kobo)
function formatBudgetDisplay(
  min: number | null,
  max: number | null,
  currency: string = "NGN"
): string {
  if (min != null && max != null) {
    if (min === max) return formatMoney(min, currency);
    return `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`;
  }
  if (min != null) return `From ${formatMoney(min, currency)}`;
  if (max != null) return `Up to ${formatMoney(max, currency)}`;
  return "Negotiable";
}

async function getTaskById(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("tasks", `task-${id}`);

  // Guard: Never send invalid UUIDs to PostgreSQL
  if (!isValidUuid(id)) {
    return null;
  }

  try {
    const [task] = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        type: tasks.type,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        currency: tasks.currency,
        city: tasks.city,
        state: tasks.state,
        location: tasks.location,
        scheduledDate: tasks.scheduledDate,
        deadline: tasks.deadline,
        publishedAt: tasks.publishedAt,
        categoryName: categories.name,
        categorySlug: categories.slug,
        customerName: users.name,
      })
      .from(tasks)
      .leftJoin(categories, eq(tasks.categoryId, categories.id))
      .leftJoin(users, eq(tasks.customerId, users.id))
      .where(eq(tasks.id, id))
      .limit(1);

    return task ?? null;
  } catch (error) {
    console.error(`Failed to fetch task with id ${id}:`, error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const task = await getTaskById(id);

  if (!task || task.status === "draft") {
    return {
      title: "Task Not Found | Task 4 Cash",
      description: "The requested task listing is unavailable or has expired.",
    };
  }

  const budget = formatBudgetDisplay(task.budgetMin, task.budgetMax, task.currency);
  const location = task.city ? `${task.city}, Lagos` : "Lagos, Nigeria";

  return {
    title: `${task.title} (${budget})`,
    description: `${task.title} in ${location}. ${task.description.slice(0, 150)}...`,
    openGraph: {
      title: `${task.title} | Task 4 Cash Lagos`,
      description: task.description.slice(0, 160),
      type: "website",
    },
  };
}

async function TaskContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await getTaskById(id);

  if (!task || task.status === "draft") {
    notFound();
  }

  const budgetText = formatBudgetDisplay(
    task.budgetMin,
    task.budgetMax,
    task.currency
  );

  const statusStyles: Record<string, { bg: string; text: string; label: string }> = {
    open: { bg: "bg-brand-50 text-brand-700 border-brand-200", text: "text-brand-700", label: "Open for Offers" },
    reviewing: { bg: "bg-gold-50 text-gold-700 border-gold-200", text: "text-gold-700", label: "Reviewing Offers" },
    assigned: { bg: "bg-navy-50 text-navy-800 border-navy-200", text: "text-navy-800", label: "Assigned" },
    in_progress: { bg: "bg-navy-100 text-navy-900 border-navy-300", text: "text-navy-900", label: "In Progress" },
    completed: { bg: "bg-brand-100 text-brand-900 border-brand-300", text: "text-brand-900", label: "Completed" },
    cancelled: { bg: "bg-slate-100 text-slate-600 border-slate-200", text: "text-slate-600", label: "Cancelled" },
  };

  const currentStatus = statusStyles[task.status] ?? {
    bg: "bg-slate-100 text-slate-700 border-slate-200",
    text: "text-slate-700",
    label: task.status.replace(/_/g, " "),
  };

  // Schema.org Job/Service Listing Structured Data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TaskAction",
    name: task.title,
    description: task.description,
    instrument: task.categoryName ?? "General Services",
    location: {
      "@type": "Place",
      name: task.city ?? "Lagos",
      address: {
        "@type": "PostalAddress",
        addressLocality: task.city ?? "Lagos",
        addressRegion: task.state ?? "Lagos",
        addressCountry: "NG",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Left Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
            {/* Badges Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100/70 pb-5">
              <div className="flex flex-wrap items-center gap-2">
                {task.categoryName && task.categorySlug ? (
                  <Link
                    href={`/categories/${task.categorySlug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 border border-brand-200/60 hover:bg-brand-100 transition-colors"
                  >
                    <Tag className="h-3 w-3" />
                    <span>{task.categoryName}</span>
                  </Link>
                ) : null}

                <span className="inline-flex items-center gap-1 rounded-lg bg-navy-50 px-3 py-1 text-xs font-semibold capitalize text-navy-700">
                  <Briefcase className="h-3 w-3 text-navy-500" />
                  {task.type} Task
                </span>
              </div>

              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold uppercase tracking-wider ${currentStatus.bg}`}
              >
                {currentStatus.label}
              </span>
            </div>

            {/* Task Title */}
            <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-950">
              {task.title}
            </h1>

            {/* Location & Schedule Metas */}
            <div className="mt-4 flex flex-wrap items-center gap-y-2 gap-x-5 text-xs sm:text-sm text-navy-600">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
                <span className="font-medium text-navy-900">
                  {task.city || "Lagos"}, {task.state || "Lagos State"}
                </span>
              </div>

              {task.scheduledDate && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-gold-500 shrink-0" />
                  <span>
                    Due{" "}
                    {task.scheduledDate.toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              )}

              {task.publishedAt && (
                <div className="flex items-center gap-1.5 text-navy-400">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    Posted{" "}
                    {new Date(task.publishedAt).toLocaleDateString("en-NG", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* Description Body */}
            <div className="mt-8">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-navy-400">
                Detailed Scope
              </h2>
              <div className="mt-3 rounded-xl bg-cream/60 p-4 border border-navy-800/5">
                <p className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-ink">
                  {task.description}
                </p>
              </div>
            </div>

            {/* Trust & Escrow Guarantee Box */}
            <div className="mt-8 rounded-2xl border border-brand-500/20 bg-brand-50/50 p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm shadow-brand-700/20">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-navy-950">
                    Task 4 Cash Payment Safeguard
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-navy-700">
                    Payment is secured upon hiring and held inside our immutable ledger. Funds are released to the tasker&apos;s verified Nigerian bank account only after the customer confirms satisfactory completion.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Action Sidebar */}
        <div className="space-y-6">
          {/* Budget & Application Action Card */}
          <div className="rounded-2xl border border-navy-800/10 bg-white p-6 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-navy-400">
              Allocated Budget
            </span>
            <div className="mt-2 font-display text-3xl font-black text-brand-700 tabular-nums tracking-tight">
              {budgetText}
            </div>
            <p className="mt-1 text-xs text-navy-400">
              Estimated project fee • Paid upon confirmation
            </p>

            <div className="mt-6 flex flex-col gap-3">
              {task.status === "open" ? (
                <Link
                  href={`/login?redirect=/tasks/${task.id}`}
                  className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-md shadow-brand-700/25 transition-all hover:bg-brand-700 hover:shadow-lg active:scale-[0.98]"
                >
                  Apply for this Task
                </Link>
              ) : (
                <div className="rounded-xl bg-navy-50 py-3 text-center text-xs font-semibold text-navy-600">
                  Applications are currently closed
                </div>
              )}

              <Link
                href="/become-a-tasker"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-navy-200 py-2.5 text-xs font-bold text-navy-800 transition-colors hover:bg-navy-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-gold-500" />
                <span>How Tasker Earnings Work</span>
              </Link>
            </div>

            {/* Poster Profile Metadata */}
            <div className="mt-6 border-t border-navy-100 pt-5">
              <span className="text-xs font-bold uppercase tracking-wider text-navy-400">
                Customer Information
              </span>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-900 font-display font-bold text-white">
                  {task.customerName ? task.customerName.charAt(0).toUpperCase() : "C"}
                </div>
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {task.customerName ?? "Verified Customer"}
                  </p>
                  <p className="flex items-center gap-1 text-xs font-semibold text-brand-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> ID Verified Member
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Tips Card for Taskers */}
          <div className="rounded-2xl border border-navy-800/10 bg-white p-5 shadow-sm text-xs text-navy-600">
            <h4 className="font-display font-bold text-navy-900 mb-2">
              Tips for a winning offer:
            </h4>
            <ul className="space-y-1.5 list-disc list-inside text-navy-700">
              <li>Introduce yourself and highlight relevant Lagos experience.</li>
              <li>Provide a realistic timeframe for completion.</li>
              <li>Keep all communication on Task 4 Cash for payment safety.</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

function TaskSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 animate-pulse">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-2xl border border-navy-800/10 bg-white p-6 sm:p-8 space-y-4">
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-lg bg-navy-100" />
            <div className="h-6 w-20 rounded-lg bg-navy-100" />
          </div>
          <div className="h-8 w-3/4 rounded-xl bg-navy-200" />
          <div className="h-4 w-1/2 rounded bg-navy-100" />
          <div className="mt-8 space-y-3">
            <div className="h-4 w-full rounded bg-navy-100" />
            <div className="h-4 w-5/6 rounded bg-navy-100" />
            <div className="h-4 w-4/6 rounded bg-navy-100" />
          </div>
        </div>
      </div>
      <div className="space-y-6">
        <div className="rounded-2xl border border-navy-800/10 bg-white p-6 space-y-4">
          <div className="h-4 w-24 rounded bg-navy-100" />
          <div className="h-9 w-40 rounded-xl bg-brand-100" />
          <div className="h-11 w-full rounded-xl bg-navy-200 mt-4" />
        </div>
      </div>
    </div>
  );
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen bg-cream py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb Navigation */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/tasks"
            className="group inline-flex items-center gap-2 text-sm font-bold text-navy-800 transition-colors hover:text-brand-600"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Browse Tasks</span>
          </Link>
        </div>

        <Suspense fallback={<TaskSkeleton />}>
          <TaskContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}