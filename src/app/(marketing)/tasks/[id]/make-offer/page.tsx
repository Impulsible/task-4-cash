/* eslint-disable @typescript-eslint/no-unused-vars */
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { format } from "date-fns";
import {
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  FileText,
  MapPin,
  Calendar,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { formatTaskLocation } from "@/lib/formatters/location";
import { MakeOfferForm } from "./make-offer-form";
import { TaskMediaGallery } from "@/components/tasks/task-media-gallery";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Universal dynamic amount parser.
 * Preserves exact 1:1 Naira input without dividing or multiplying.
 */
function toNaira(amount: number | string | null | undefined): number {
  if (amount == null) return 0;
  if (typeof amount === "number") {
    return isNaN(amount) || amount <= 0 ? 0 : Math.round(amount);
  }
  const str = String(amount).trim().toLowerCase().replace(/[₦$£€,\s]/g, "");
  if (!str) return 0;
  if (str.endsWith("k")) {
    const base = parseFloat(str.replace(/k/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }
  if (str.endsWith("m")) {
    const base = parseFloat(str.replace(/m/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }
  const num = parseFloat(str);
  return isNaN(num) || num <= 0 ? 0 : Math.round(num);
}

function formatNaira(amount: number | string | null | undefined): string {
  if (amount == null) return "₦0";
  const num = toNaira(amount);
  if (num <= 0) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatBudgetRange(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
): string {
  const minNum = min != null ? toNaira(min) : 0;
  const maxNum = max != null ? toNaira(max) : 0;

  if (minNum <= 0 && maxNum <= 0) return "Open to Offers";
  if (minNum > 0 && maxNum > 0) {
    if (minNum === maxNum || maxNum <= minNum) return formatNaira(minNum);
    return `${formatNaira(minNum)} – ${formatNaira(maxNum)}`;
  }
  if (minNum > 0) return `From ${formatNaira(minNum)}`;
  return `Up to ${formatNaira(maxNum)}`;
}

function extractRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as { rows?: unknown[] }).rows;
    if (Array.isArray(rows)) return rows as Record<string, unknown>[];
  }
  return [];
}

function parseMediaUrls(rawMedia: unknown): string[] {
  if (!rawMedia) return [];
  if (Array.isArray(rawMedia)) {
    return rawMedia.filter(
      (m): m is string => typeof m === "string" && m.trim().length > 0
    );
  }
  if (typeof rawMedia === "string") {
    const trimmed = rawMedia.trim();
    if (!trimmed || trimmed === "{}" || trimmed === "[]") return [];

    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      return trimmed
        .slice(1, -1)
        .split(",")
        .map((s) => s.replace(/^"|"$/g, "").trim())
        .filter(Boolean);
    }

    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (m): m is string => typeof m === "string" && m.trim().length > 0
          );
        }
      } catch {}
    }

    if (trimmed.includes(",")) {
      return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [trimmed];
  }
  return [];
}

async function getTaskForOffer(id: string) {
  if (!id || !UUID_REGEX.test(id)) return null;

  try {
    const res = await db.execute(
      sql`SELECT id, customer_id, title, description, budget_min, budget_max, budget_type, location_type, state, city, lga, status, due_date, urgency, media_urls, created_at FROM tasks WHERE id = ${id} LIMIT 1`
    );
    const rows = extractRows(res);
    if (rows.length === 0) return null;
    const raw = rows[0];

    let customerName = "Verified Customer";
    let customerAvatar: string | null = null;
    const customerId = (raw.customer_id ?? null) as string | null;

    if (customerId && UUID_REGEX.test(customerId)) {
      try {
        const [u] = await db
          .select({
            name: users.name,
            email: users.email,
            image: users.image,
          })
          .from(users)
          .where(eq(users.id, customerId))
          .limit(1);

        if (u) {
          if (u.name?.trim()) {
            customerName = u.name.trim();
          } else if (u.email) {
            customerName = u.email
              .split("@")[0]
              .replace(/[._-]/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase());
          }
          if (u.image && typeof u.image === "string" && u.image.trim().length > 0) {
            customerAvatar = u.image.trim();
          }
        }
      } catch (err) {
        console.error("Error loading task customer avatar:", err);
      }
    }

    const mediaUrls = parseMediaUrls(raw.media_urls);

    return {
      id: String(raw.id),
      customerId,
      title: String(raw.title || ""),
      description: String(raw.description || ""),
      budgetMin: raw.budget_min != null ? String(raw.budget_min) : null,
      budgetMax: raw.budget_max != null ? String(raw.budget_max) : null,
      budgetType: (raw.budget_type ?? null) as string | null,
      locationType: (raw.location_type ?? null) as string | null,
      lga: (raw.lga ?? null) as string | null,
      city: (raw.city ?? null) as string | null,
      state: (raw.state ?? null) as string | null,
      status: String(raw.status || "open"),
      dueDate: raw.due_date
        ? new Date(raw.due_date as string | number | Date)
        : null,
      urgency: String(raw.urgency || "normal"),
      mediaUrls,
      createdAt: raw.created_at
        ? new Date(raw.created_at as string | number | Date)
        : new Date(),
      customer: {
        id: customerId,
        fullName: customerName,
        avatarUrl: customerAvatar,
      },
    };
  } catch (err) {
    console.error("Error loading task for offer:", err);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const task = await getTaskForOffer(id);
  if (!task) {
    return { title: "Submit Offer — Task 4 Cash" };
  }
  return {
    title: `Make an Offer on: ${task.title} — Task 4 Cash`,
    description: `Send your bid, quote, and delivery timeline for ${task.title}.`,
  };
}

function MakeOfferSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50/70 p-6 animate-pulse dark:bg-navy-950">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-6 w-32 rounded bg-slate-200 dark:bg-navy-800" />
        <div className="h-28 rounded-xl bg-white p-6 shadow-xs dark:bg-navy-900" />
        <div className="h-80 rounded-xl bg-white p-6 shadow-xs dark:bg-navy-900" />
      </div>
    </div>
  );
}

async function MakeOfferContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const task = await getTaskForOffer(id);

  if (!task) {
    notFound();
  }

  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect(`/login?callbackUrl=/tasks/${task.id}/make-offer`);
  }

  const isOwner = Boolean(currentUser.id && currentUser.id === task.customerId);
  const budgetLabel = formatBudgetRange(task.budgetMin, task.budgetMax);

  // Address privacy: renders only safe LGA / State or Remote
  const locationLabel = formatTaskLocation({
    lga: task.lga,
    city: task.city,
    state: task.state,
    locationType: task.locationType,
  });

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 antialiased pb-16 dark:bg-navy-950 dark:text-slate-100">
      {/* Navigation Breadcrumb Bar */}
      <nav className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/90">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link
            href={`/tasks/${task.id}`}
            className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Back to Task Details</span>
          </Link>

          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Task Ref:{" "}
            <code className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-200">
              #{task.id.slice(0, 8).toUpperCase()}
            </code>
          </span>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
        {/* Header Title */}
        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Sparkles className="h-3 w-3" />
            <span>Verified Tasker Proposal</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Make an Offer on this Task
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Submit your direct quote, delivery timeline, and pitch to the customer.
          </p>
        </div>

        {/* Owner Warning if creator attempts to bid */}
        {isOwner && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs font-medium text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-bold">You are the author of this task.</span>{" "}
              You cannot submit an offer on your own posted task. You can edit this task or review incoming applications in your dashboard.
              <div className="mt-2.5 flex items-center gap-2">
                <Link
                  href={`/tasks/${task.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                >
                  Edit Task
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-50 dark:border-amber-700 dark:bg-navy-900 dark:text-amber-200 cursor-pointer"
                >
                  View My Dashboard
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Offer Form Component (7 Cols) */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-navy-800 dark:bg-navy-900">
              <MakeOfferForm
                taskId={task.id}
                taskTitle={task.title}
                budgetMin={task.budgetMin}
                budgetMax={task.budgetMax}
                budgetType={task.budgetType}
                isOwner={isOwner}
              />
            </div>
          </div>

          {/* Task Benchmark Sidebar (5 Cols) */}
          <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-16">
            {/* Task Summary Card */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target Task
                </span>
                <h3 className="mt-1 text-sm sm:text-base font-bold text-slate-900 line-clamp-2 dark:text-white">
                  {task.title}
                </h3>
              </div>

              {/* Task Description Preview */}
              {task.description && (
                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700 dark:bg-navy-950/60 dark:text-slate-300">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                    <FileText className="h-3.5 w-3.5 text-slate-500" />
                    <span>Task Brief</span>
                  </div>
                  <p className="line-clamp-4 leading-relaxed whitespace-pre-line text-[11px]">
                    {task.description}
                  </p>
                </div>
              )}

              {/* Key Metrics */}
              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-navy-800">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-500">Customer Budget</span>
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                    {budgetLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-500">Location</span>
                  <span className="font-bold text-slate-800 capitalize dark:text-slate-200">
                    {locationLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-500">Target Date</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {task.dueDate ? format(new Date(task.dueDate), "MMM d, yyyy") : "Flexible"}
                  </span>
                </div>
              </div>

              {/* Media Gallery */}
              {task.mediaUrls.length > 0 && (
                <div className="border-t border-slate-100 pt-3 dark:border-navy-800">
                  <TaskMediaGallery mediaUrls={task.mediaUrls} />
                </div>
              )}

              {/* Poster Summary */}
              <div className="border-t border-slate-100 pt-3 dark:border-navy-800">
                <div className="flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/80 p-2.5 dark:border-navy-700/80 dark:bg-navy-950/60">
                  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-emerald-100 font-bold text-xs text-emerald-800 shadow-2xs dark:border-navy-700 dark:bg-emerald-950 dark:text-emerald-200">
                    {task.customer.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={task.customer.avatarUrl}
                        alt={task.customer.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{task.customer.fullName.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {task.customer.fullName}
                    </p>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Verified Customer</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Escrow Guarantee Callout */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs space-y-1.5 text-xs text-emerald-950 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-200">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-100">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Escrow Safe-Pay System</span>
              </div>
              <p className="leading-relaxed text-[11px] text-emerald-800/90 dark:text-emerald-300">
                When the customer accepts your quote, 100% of the funds are locked in Task 4 Cash Escrow. You are guaranteed payout upon job sign-off.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function MakeOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<MakeOfferSkeleton />}>
      <MakeOfferContent params={params} />
    </Suspense>
  );
}