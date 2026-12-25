/* eslint-disable @typescript-eslint/no-unused-vars */
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { users, categories } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { formatDistanceToNow, format } from "date-fns";
import {
  MapPin,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Flame,
  Banknote,
  Send,
  Eye,
  Film,
  MessageSquare,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  Edit3,
  LayoutDashboard,
  User,
} from "lucide-react";
import { TaskCard } from "@/components/shared/task-card";
import { getCurrentUser } from "@/lib/auth/session";

export const instant = false;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Normalizes Kobo (minor unit) or raw input to accurate Naira.
 * Handles:
 * - Kobo minor units: 1,000,000 / 1,200,000 kobo -> ₦10,000 / ₦12,000
 * - Legacy scaled numbers: 100 / 120 -> ₦10,000 / ₦12,000
 * - Direct numbers: 10000 / 12000 -> ₦10,000 / ₦12,000
 * - Shorthand: "10k" / "12k" -> ₦10,000 / ₦12,000
 */
function toNaira(amount: number | string | null | undefined): number {
  if (amount == null) return 0;

  if (typeof amount === "number") {
    if (isNaN(amount) || amount <= 0) return 0;
    // Legacy 100x kobo-scaled amounts (e.g. 100 -> 10,000, 120 -> 12,000)
    if (amount > 0 && amount <= 500) return Math.round(amount * 100);
    // Standard Kobo minor units (e.g. 1,000,000 kobo -> 10,000 Naira)
    if (amount >= 500000) return Math.round(amount / 100);
    return Math.round(amount);
  }

  let str = String(amount).trim().toLowerCase();
  if (!str) return 0;

  const hasK = str.endsWith("k") || str.includes("k");
  const hasM = str.endsWith("m") || str.includes("m");

  str = str.replace(/[₦$£€,\s]/g, "");

  if (hasK) {
    const base = parseFloat(str.replace(/k/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }

  if (hasM) {
    const base = parseFloat(str.replace(/m/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }

  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return 0;

  if (num > 0 && num <= 500) return Math.round(num * 100);
  if (num >= 500000) return Math.round(num / 100);

  return Math.round(num);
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

function formatTaskBudget(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
  budgetType?: string | null,
): { primary: string; sub?: string } {
  const minNum = min != null ? toNaira(min) : 0;
  const maxNum = max != null ? toNaira(max) : 0;

  if (minNum <= 0 && maxNum <= 0) {
    return { primary: "Open to Offers", sub: "Negotiable with Tasker" };
  }

  // Exact single figure if min === max or only one figure is present
  if (minNum > 0 && maxNum > 0) {
    if (minNum === maxNum || maxNum <= minNum) {
      return {
        primary: formatNaira(minNum),
        sub:
          budgetType === "hourly"
            ? "Estimated hourly rate"
            : "Estimated fixed budget",
      };
    }
    return {
      primary: `${formatNaira(minNum)} – ${formatNaira(maxNum)}`,
      sub: budgetType === "hourly" ? "Hourly range" : "Estimated budget range",
    };
  }

  if (minNum > 0) {
    return {
      primary: `From ${formatNaira(minNum)}`,
      sub: budgetType === "hourly" ? "Starting hourly rate" : "Starting budget",
    };
  }

  return {
    primary: `Up to ${formatNaira(maxNum)}`,
    sub:
      budgetType === "hourly" ? "Maximum hourly budget" : "Maximum budget cap",
  };
}

function isVideoUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  return (
    url.startsWith("data:video/") ||
    /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url)
  );
}

function parseMediaUrls(media: unknown): string[] {
  if (!media) return [];
  if (Array.isArray(media)) {
    return media
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter((url) => url.length > 0);
  }
  if (typeof media === "string") {
    const trimmed = media.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter((url) => url.length > 0);
        }
      } catch {}
    }
    if (trimmed.includes(",") && !trimmed.startsWith("data:")) {
      return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [trimmed];
  }
  return [];
}

function extractRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) {
    return result as Record<string, unknown>[];
  }
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as { rows?: unknown[] }).rows;
    if (Array.isArray(rows)) {
      return rows as Record<string, unknown>[];
    }
  }
  return [];
}

async function getTaskDetails(id: string) {
  if (!id || !UUID_REGEX.test(id)) {
    return null;
  }

  try {
    let raw: Record<string, unknown> | null = null;

    try {
      const taskResult = await db.execute(
        sql`SELECT * FROM tasks WHERE id = ${id} LIMIT 1`,
      );
      const taskRows = extractRows(taskResult);
      if (taskRows.length > 0) {
        raw = taskRows[0];
      }
    } catch (err) {
      console.warn("Task raw lookup error:", err);
      return null;
    }

    if (!raw) {
      return null;
    }

    const task = {
      id: String(raw.id),
      customerId: (raw.customer_id ?? raw.customerId ?? raw.user_id ?? null) as
        string | null,
      categoryId: (raw.category_id ?? raw.categoryId ?? null) as string | null,
      title: String(raw.title || ""),
      description: String(raw.description || ""),
      budgetMin:
        raw.budget_min != null
          ? String(raw.budget_min)
          : raw.budgetMin != null
            ? String(raw.budgetMin)
            : raw.budget != null
              ? String(raw.budget)
              : null,
      budgetMax:
        raw.budget_max != null
          ? String(raw.budget_max)
          : raw.budgetMax != null
            ? String(raw.budgetMax)
            : raw.budget != null
              ? String(raw.budget)
              : null,
      budgetType: (raw.budget_type ?? raw.budgetType ?? null) as string | null,
      locationType: (raw.location_type ?? raw.locationType ?? null) as
        string | null,
      state: (raw.state ?? null) as string | null,
      city: (raw.city ?? null) as string | null,
      lga: (raw.lga ?? null) as string | null,
      address: (raw.address ?? null) as string | null,
      status: String(raw.status || "open"),
      dueDate: raw.due_date
        ? new Date(raw.due_date as string | number | Date)
        : raw.dueDate
          ? new Date(raw.dueDate as string | number | Date)
          : null,
      urgency: String(raw.urgency || "normal"),
      mediaUrls: parseMediaUrls(
        raw.media_urls ?? raw.mediaUrls ?? raw.images ?? null,
      ),
      createdAt: raw.created_at
        ? new Date(raw.created_at as string | number | Date)
        : raw.createdAt
          ? new Date(raw.createdAt as string | number | Date)
          : new Date(),
      updatedAt: raw.updated_at
        ? new Date(raw.updated_at as string | number | Date)
        : raw.updatedAt
          ? new Date(raw.updatedAt as string | number | Date)
          : new Date(),
    };

    // Safely resolve customer profile
    let customerName = "Verified Customer";
    let customerAvatar: string | null = null;
    let customerCreatedAt: Date = task.createdAt;

    if (task.customerId && UUID_REGEX.test(task.customerId)) {
      try {
        const [userRow] = await db
          .select({
            id: users.id,
            email: users.email,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(eq(users.id, task.customerId))
          .limit(1);

        if (userRow) {
          customerCreatedAt = userRow.createdAt;
          if (userRow.email) {
            const rawUsername = userRow.email.split("@")[0];
            customerName = rawUsername
              .replace(/[._-]/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase());
          }
        }

        try {
          const profileResult = await db.execute(
            sql`SELECT full_name, first_name, last_name, avatar_url FROM profiles WHERE user_id = ${task.customerId} LIMIT 1`,
          );
          const profileRows = extractRows(profileResult);
          if (profileRows.length > 0) {
            const prof = profileRows[0];
            const pName =
              (prof.full_name as string) ||
              [prof.first_name, prof.last_name].filter(Boolean).join(" ");
            if (pName && pName.trim()) {
              customerName = pName.trim();
            }
            if (prof.avatar_url) {
              customerAvatar = prof.avatar_url as string;
            }
          }
        } catch {
          // Profile table lookup is non-fatal
        }
      } catch (err) {
        console.warn("Non-fatal user fetch error:", err);
      }
    }

    // Safely fetch category info
    let category: {
      id: string;
      name: string;
      slug: string;
      icon: string | null;
    } | null = null;

    if (task.categoryId && UUID_REGEX.test(task.categoryId)) {
      try {
        const [catRow] = await db
          .select({
            id: categories.id,
            name: categories.name,
            slug: categories.slug,
            icon: categories.icon,
          })
          .from(categories)
          .where(eq(categories.id, task.categoryId))
          .limit(1);

        if (catRow) {
          category = catRow;
        }
      } catch (err) {
        console.warn("Non-fatal category fetch error:", err);
      }
    }

    // Safely fetch application / offer count
    let offersCount = 0;
    try {
      const countResult = await db.execute(
        sql`SELECT count(*)::int as count FROM task_applications WHERE task_id = ${id}`,
      );
      const rows = extractRows(countResult) as { count?: number }[];
      offersCount = Number(rows[0]?.count ?? 0);
    } catch {
      try {
        const fallbackCount = await db.execute(
          sql`SELECT count(*)::int as count FROM applications WHERE task_id = ${id}`,
        );
        const rows = extractRows(fallbackCount) as { count?: number }[];
        offersCount = Number(rows[0]?.count ?? 0);
      } catch {
        offersCount = 0;
      }
    }

    return {
      ...task,
      customer: {
        id: task.customerId,
        fullName: customerName,
        avatarUrl: customerAvatar,
        createdAt: customerCreatedAt,
      },
      category,
      offersCount,
    };
  } catch (error) {
    console.error("Fatal task fetch error:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const task = await getTaskDetails(id);
  if (!task) {
    return {
      title: "Task Not Found — Task 4 Cash",
    };
  }
  return {
    title: `${task.title} — Task 4 Cash Lagos`,
    description: task.description.slice(0, 160),
  };
}

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const task = await getTaskDetails(id);

  if (!task) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  const isOwner = Boolean(currentUser?.id && currentUser.id === task.customerId);

  // Fetch similar tasks in the same category safely using SELECT *
  let relatedTasks: Array<{
    id: string;
    title: string;
    description: string;
    budgetMin: string | null;
    budgetMax: string | null;
    city: string | null;
    status: string;
    urgency: string;
    mediaUrls: string[] | null;
    createdAt: Date;
    categoryName: string | null;
    categorySlug: string | null;
  }> = [];

  if (task.categoryId && UUID_REGEX.test(task.categoryId)) {
    try {
      const relRowsRaw = await db.execute(
        sql`SELECT * FROM tasks
            WHERE category_id = ${task.categoryId}
              AND id != ${task.id}
              AND (status IS NULL OR status::text = 'open' OR status::text = 'OPEN')
            ORDER BY created_at DESC
            LIMIT 3`,
      );
      const rows = extractRows(relRowsRaw);

      relatedTasks = rows.map((r) => {
        const rawMedia = r.media_urls ?? r.mediaUrls ?? r.images ?? null;
        const mediaList = parseMediaUrls(rawMedia);
        const created = r.created_at ?? r.createdAt;

        return {
          id: String(r.id),
          title: String(r.title || ""),
          description: String(r.description || ""),
          budgetMin:
            r.budget_min != null
              ? String(r.budget_min)
              : r.budgetMin != null
                ? String(r.budgetMin)
                : r.budget != null
                  ? String(r.budget)
                  : null,
          budgetMax:
            r.budget_max != null
              ? String(r.budget_max)
              : r.budgetMax != null
                ? String(r.budgetMax)
                : r.budget != null
                  ? String(r.budget)
                  : null,
          city: (r.city ?? null) as string | null,
          status: String(r.status || "open"),
          urgency: String(r.urgency || "normal"),
          mediaUrls: mediaList,
          createdAt: created
            ? new Date(created as string | number | Date)
            : new Date(),
          categoryName: task.category?.name ?? null,
          categorySlug: task.category?.slug ?? null,
        };
      });
    } catch {
      try {
        const fallbackRaw = await db.execute(
          sql`SELECT * FROM tasks
              WHERE category_id = ${task.categoryId}
                AND id != ${task.id}
              LIMIT 3`,
        );
        const rows = extractRows(fallbackRaw);

        relatedTasks = rows.map((r) => {
          const rawMedia = r.media_urls ?? r.mediaUrls ?? r.images ?? null;
          const mediaList = parseMediaUrls(rawMedia);
          const created = r.created_at ?? r.createdAt;

          return {
            id: String(r.id),
            title: String(r.title || ""),
            description: String(r.description || ""),
            budgetMin:
              r.budget_min != null
                ? String(r.budget_min)
                : r.budgetMin != null
                  ? String(r.budgetMin)
                  : r.budget != null
                    ? String(r.budget)
                    : null,
            budgetMax:
              r.budget_max != null
                ? String(r.budget_max)
                : r.budgetMax != null
                  ? String(r.budgetMax)
                  : r.budget != null
                    ? String(r.budget)
                    : null,
            city: (r.city ?? null) as string | null,
            status: String(r.status || "open"),
            urgency: String(r.urgency || "normal"),
            mediaUrls: mediaList,
            createdAt: created
              ? new Date(created as string | number | Date)
              : new Date(),
            categoryName: task.category?.name ?? null,
            categorySlug: task.category?.slug ?? null,
          };
        });
      } catch {
        relatedTasks = [];
      }
    }
  }

  const budget = formatTaskBudget(
    task.budgetMin,
    task.budgetMax,
    task.budgetType,
  );
  const locationLabel =
    [task.address, task.lga, task.city, task.state]
      .filter(Boolean)
      .join(", ") ||
    (task.locationType === "remote"
      ? "Remote / Online (Nigeria)"
      : "Lagos, Nigeria");

  const mediaList = Array.isArray(task.mediaUrls)
    ? task.mediaUrls.filter(Boolean)
    : [];

  // Guard against future dates in member join date
  const rawMemberDate = new Date(task.customer.createdAt);
  const safeMemberDate = rawMemberDate > new Date() ? new Date() : rawMemberDate;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased overflow-x-clip selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Breadcrumb Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/tasks"
            className="group inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-emerald-400"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>Back to Browse Tasks</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-slate-500 sm:inline-block">
              Task ID:
            </span>
            <code className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-mono text-slate-400 border border-slate-800">
              {task.id.slice(0, 8)}...
            </code>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Main Task Column */}
          <div className="space-y-6 lg:col-span-8 min-w-0">
            {/* Header Badge Strip */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize tracking-wide ${
                  task.status === "open"
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    : task.status === "in_progress"
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                {task.status.replace("_", " ")}
              </span>

              {task.category && (
                <Link
                  href={`/categories/${task.category.slug}`}
                  className="rounded-full bg-slate-900 border border-slate-800 px-3 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-emerald-500/30 hover:text-emerald-400"
                >
                  {task.category.name}
                </Link>
              )}

              {task.urgency === "high" || task.urgency === "urgent" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-400 border border-rose-500/20">
                  <Flame className="h-3 w-3" />
                  Urgent Task
                </span>
              ) : null}

              <span className="ml-auto text-xs text-slate-500">
                Posted{" "}
                {formatDistanceToNow(new Date(task.createdAt), {
                  addSuffix: true,
                })}
              </span>
            </div>

            {/* Task Title */}
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl wrap-break-word leading-tight">
              {task.title}
            </h1>

            {/* Poster Quick Info Strip */}
            <div className="flex items-center gap-2.5 text-xs text-slate-400">
              <div className="h-6 w-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 font-semibold text-[10px] overflow-hidden shrink-0">
                {task.customer.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={task.customer.avatarUrl}
                    alt={task.customer.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  task.customer.fullName.charAt(0).toUpperCase()
                )}
              </div>
              <span className="text-slate-300 font-medium">
                Posted by <strong className="text-white">{task.customer.fullName}</strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified Customer
              </span>
            </div>

            {/* Quick Meta Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 sm:p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <MapPin className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Location</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-200 capitalize truncate">
                  {task.locationType === "remote"
                    ? "Remote / Online"
                    : task.city || task.state || "Lagos"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 sm:p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Calendar className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Due Date</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-200 truncate">
                  {task.dueDate
                    ? format(new Date(task.dueDate), "MMM d, yyyy")
                    : "Flexible"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 sm:p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Send className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Offers Received</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-200">
                  {task.offersCount}{" "}
                  {task.offersCount === 1 ? "Offer" : "Offers"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 sm:p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Banknote className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Payment</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-200">
                  Escrow Protected
                </p>
              </div>
            </div>

            {/* Task Description */}
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 sm:p-7 backdrop-blur-sm">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-400" />
                Task Description & Details
              </h2>
              <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300 wrap-break-word sm:text-base">
                {task.description}
              </div>

              {task.locationType === "physical" && task.address && (
                <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <MapPin className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-slate-200">
                      Physical Work Address
                    </p>
                    <p className="text-slate-400 wrap-break-word">
                      {locationLabel}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Media Gallery */}
            {mediaList.length > 0 && (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 sm:p-7 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <Film className="h-4 w-4 text-emerald-400" />
                    Attached Photos & Videos ({mediaList.length})
                  </h2>
                  <span className="text-xs text-slate-400">Tap to inspect</span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {mediaList.map((url, idx) => {
                    const isVideo = isVideoUrl(url);

                    if (isVideo) {
                      return (
                        <div
                          key={idx}
                          className="relative overflow-hidden rounded-xl border border-slate-800 bg-black aspect-video flex items-center justify-center group"
                        >
                          <video
                            src={url}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-contain"
                          />
                          <div className="pointer-events-none absolute top-2 right-2 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-emerald-400 border border-slate-800">
                            Video Clip
                          </div>
                        </div>
                      );
                    }

                    return (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 aspect-4/3 flex items-center justify-center transition-all hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Task attachment #${idx + 1}`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 flex items-end p-2.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                            <Eye className="h-3 w-3" /> View full image
                          </span>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Similar Tasks */}
            {relatedTasks.length > 0 && (
              <div className="space-y-4 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    Similar Tasks in {task.category?.name || "This Category"}
                  </h3>
                  {task.category && (
                    <Link
                      href={`/categories/${task.category.slug}`}
                      className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                    >
                      View all <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedTasks.map((relTask) => (
                    <TaskCard
                      key={relTask.id}
                      id={relTask.id}
                      title={relTask.title}
                      description={relTask.description}
                      budgetMin={
                        relTask.budgetMin != null
                          ? toNaira(relTask.budgetMin)
                          : null
                      }
                      budgetMax={
                        relTask.budgetMax != null
                          ? toNaira(relTask.budgetMax)
                          : null
                      }
                      city={relTask.city}
                      status={relTask.status}
                      publishedAt={relTask.createdAt}
                      mediaUrls={relTask.mediaUrls}
                      categoryName={relTask.categoryName}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Sidebar */}
          <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-20">
            {/* Primary Action Card */}
            <div className="rounded-2xl border border-emerald-500/20 bg-linear-to-b from-slate-900 to-slate-950 p-6 shadow-xl shadow-emerald-950/20">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Customer Budget
              </span>

              <div className="mt-2">
                <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {budget.primary}
                </div>
                {budget.sub && (
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    {budget.sub}
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-3">
                {isOwner ? (
                  <div className="space-y-2">
                    <Link
                      href={`/tasks/${task.id}/edit`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-400 hover:shadow-emerald-500/40 active:scale-[0.98] min-h-11"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit Task Details
                    </Link>
                    <Link
                      href="/dashboard"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 transition-all hover:bg-slate-800 hover:text-white"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      View in Customer Dashboard
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`/tasks/${task.id}/make-offer`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-400 hover:shadow-emerald-500/40 active:scale-[0.98] min-h-11"
                  >
                    <Send className="h-4 w-4" />
                    Make an Offer on this Task
                  </Link>
                )}

                <p className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5 pt-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  Funds held in escrow until task is completed
                </p>
              </div>
            </div>

            {/* Poster Profile Card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Posted By
              </h3>

              <div className="mt-3.5 flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 font-bold overflow-hidden shrink-0">
                  {task.customer.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={task.customer.avatarUrl}
                      alt={task.customer.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    task.customer.fullName.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-white text-sm truncate">
                      {task.customer.fullName}
                    </p>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-400">
                    Member since{" "}
                    {format(safeMemberDate, "MMMM yyyy")}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>Identity Verified</span>
                <span className="font-semibold text-emerald-400">
                  Lagos, NG
                </span>
              </div>
            </div>

            {/* Safety Guarantee */}
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 text-xs text-slate-400 space-y-2.5">
              <p className="font-semibold text-slate-200 flex items-center gap-1.5 text-sm">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Task 4 Cash
                Lagos Guarantee
              </p>
              <p className="leading-relaxed">
                Never accept off-platform cash requests or direct bank transfers
                before task verification. All payments are insured through Task
                4 Cash Escrow.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}