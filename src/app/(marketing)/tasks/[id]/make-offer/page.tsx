import React, { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sql } from "drizzle-orm";
import {
  ArrowLeft,
  AlertTriangle,
  ShieldCheck,
  Lock,
  MessageSquare,
  Sparkles,
  Pencil,
  FileText,
  Clock,
  MapPin,
  Calendar,
} from "lucide-react";
import { MakeOfferForm } from "@/components/tasks/make-offer-form";
import { TaskMediaGallery } from "@/components/tasks/task-media-gallery";

export interface TaskForOffer {
  id: string;
  customerId: string;
  title: string;
  description: string;
  budgetMin?: number;
  budgetMax?: number;
  budget?: number;
  budgetType?: string;
  locationType?: string;
  state?: string;
  city?: string;
  lga?: string;
  status: string;
  dueDate?: string | null;
  urgency?: string;
  mediaUrls?: string[];
  createdAt: string;
}

export interface ExistingOffer {
  id: string;
  taskId: string;
  taskerId: string;
  proposedPrice: number;
  currency: string;
  proposal: string;
  estimatedDuration: string;
  status: string;
  createdAt: string;
}

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extractRows<T = Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (
    result &&
    typeof result === "object" &&
    "rows" in result &&
    Array.isArray((result as { rows: unknown }).rows)
  ) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

function formatCurrency(amount?: number | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatLocationDisplay(
  locationType?: string,
  city?: string,
  lga?: string,
  state?: string,
): string {
  if (locationType === "remote" || locationType === "online") {
    return "Remote / Online";
  }

  const rawParts = [city, lga, state]
    .filter(Boolean)
    .map((s) => String(s).trim());

  if (rawParts.length === 0) return "In Person (Nigeria)";

  const uniqueParts: string[] = [];
  for (const part of rawParts) {
    const isDuplicate = uniqueParts.some(
      (existing) =>
        existing.toLowerCase() === part.toLowerCase() ||
        (part.toLowerCase().includes(existing.toLowerCase()) &&
          part.toLowerCase().replace("state", "").trim() ===
            existing.toLowerCase()),
    );
    if (!isDuplicate) {
      uniqueParts.push(part);
    }
  }

  return uniqueParts.join(", ") || "In Person (Nigeria)";
}

export async function getTaskForOffer(
  taskId: string,
): Promise<TaskForOffer | null> {
  if (!taskId || !UUID_REGEX.test(taskId)) return null;

  try {
    const taskResult = await db.execute(
      sql`SELECT * FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );

    const rows = extractRows<Record<string, unknown>>(taskResult);
    if (!rows || rows.length === 0) return null;

    const row = rows[0];
    const customerId = String(
      row.customer_id || row.creator_id || row.user_id || row.poster_id || "",
    );
    const title = String(row.title || "Untitled Task");
    const description = String(row.description || "");
    const status = String(row.status || "open");

    const budgetMin =
      row.budget_min !== undefined && row.budget_min !== null
        ? Number(row.budget_min)
        : row.budget !== undefined && row.budget !== null
          ? Number(row.budget)
          : undefined;

    const budgetMax =
      row.budget_max !== undefined && row.budget_max !== null
        ? Number(row.budget_max)
        : budgetMin;

    const budget =
      row.budget !== undefined && row.budget !== null
        ? Number(row.budget)
        : budgetMin || budgetMax || 0;

    let mediaUrls: string[] = [];
    if (Array.isArray(row.media_urls)) {
      mediaUrls = row.media_urls as string[];
    } else if (typeof row.media_urls === "string") {
      try {
        const parsed = JSON.parse(row.media_urls);
        if (Array.isArray(parsed)) mediaUrls = parsed;
      } catch {
        mediaUrls = [];
      }
    }

    return {
      id: String(row.id),
      customerId,
      title,
      description,
      budgetMin,
      budgetMax,
      budget,
      budgetType: row.budget_type ? String(row.budget_type) : "fixed",
      locationType: row.location_type ? String(row.location_type) : "in_person",
      state: row.state ? String(row.state) : undefined,
      city: row.city ? String(row.city) : undefined,
      lga: row.lga ? String(row.lga) : undefined,
      status,
      dueDate: row.due_date ? String(row.due_date) : null,
      urgency: row.urgency ? String(row.urgency) : undefined,
      mediaUrls,
      createdAt: row.created_at
        ? String(row.created_at)
        : new Date().toISOString(),
    };
  } catch (error) {
    console.error(`Error fetching task ${taskId} for offer:`, error);
    return null;
  }
}

export async function getExistingOffer(
  taskId: string,
  userId: string,
): Promise<ExistingOffer | null> {
  if (!taskId || !userId) return null;

  try {
    const res = await db.execute(
      sql`SELECT * FROM applications WHERE task_id = ${taskId} AND tasker_id = ${userId} LIMIT 1`,
    );

    const rows = extractRows<Record<string, unknown>>(res);
    if (!rows || rows.length === 0) return null;

    const r = rows[0];
    return {
      id: String(r.id),
      taskId: String(r.task_id),
      taskerId: String(r.tasker_id),
      proposedPrice: Number(
        r.proposed_price || r.amount || r.quote_amount || 0,
      ),
      currency: String(r.currency || "NGN"),
      proposal: String(r.proposal || r.pitch || r.cover_letter || ""),
      estimatedDuration: String(
        r.estimated_duration || r.estimated_days || "1 day",
      ),
      status: String(r.status || "pending"),
      createdAt: String(r.created_at || new Date().toISOString()),
    };
  } catch (error) {
    console.error("Error fetching existing offer:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const task = await getTaskForOffer(id);

  if (!task) return { title: "Task Not Found | Task4Cash Nigeria" };

  return {
    title: `Make an Offer: ${task.title} | Task4Cash`,
    description: `Review task terms, estimate delivery duration, and submit an escrow-protected proposal for "${task.title}".`,
  };
}

async function MakeOfferContent({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
  searchParamsPromise: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
}) {
  await connection();

  const { id: taskId } = await paramsPromise;
  const searchParams = await searchParamsPromise;
  const isEditing = searchParams?.edit === "true" || searchParams?.edit === "1";

  const user = await getCurrentUser();
  if (!user || !user.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/tasks/${taskId}/make-offer`)}`,
    );
  }

  const task = await getTaskForOffer(taskId);
  if (!task) notFound();

  const isOwner = task.customerId === user.id;
  const isTaskOpen =
    task.status.toLowerCase() === "open" ||
    task.status.toLowerCase() === "published" ||
    task.status.toLowerCase() === "active";

  const existingOffer = await getExistingOffer(taskId, user.id);

  const locationDisplay = formatLocationDisplay(
    task.locationType,
    task.city,
    task.lga,
    task.state,
  );

  const quoteAmount = existingOffer?.proposedPrice || 0;
  const platformFee = Math.round(quoteAmount * 0.1);
  const netPayout = Math.max(0, quoteAmount - platformFee);

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-navy-950 py-8 px-4 sm:px-6 lg:px-8 text-slate-900 dark:text-slate-100 selection:bg-emerald-500 selection:text-white">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* TOP BAR NAVIGATION */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href={`/tasks/${task.id}`}
            className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors group"
          >
            <ArrowLeft
              className="w-4 h-4 transition-transform group-hover:-translate-x-1"
              aria-hidden="true"
            />
            <span>Back to task overview</span>
          </Link>

          <Link
            href="/my-applications"
            className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 shadow-2xs transition-colors"
          >
            <FileText
              className="w-3.5 h-3.5 text-slate-400"
              aria-hidden="true"
            />
            <span>View All My Bids</span>
          </Link>
        </div>

        {/* MAIN 2-COLUMN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ================= LEFT COLUMN: TASK SUMMARY ================= */}
          <section
            className="lg:col-span-5 space-y-5 lg:sticky lg:top-8"
            aria-label="Task Specifications"
          >
            <div className="rounded-3xl border border-slate-200/90 dark:border-navy-800 bg-white dark:bg-navy-900 p-6 sm:p-7 shadow-xs space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/40 uppercase tracking-wide">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"
                      aria-hidden="true"
                    />
                    <span>{task.status}</span>
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400 capitalize">
                    {task.budgetType || "Fixed Price"}
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-snug">
                  {task.title}
                </h1>

                <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                  {task.description}
                </p>
              </div>

              {/* Customer Budget Highlight Card */}
              <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-5">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">
                  Customer Budget
                </span>
                <span className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-400 block mt-1 tracking-tight">
                  {task.budgetMin &&
                  task.budgetMax &&
                  task.budgetMin !== task.budgetMax
                    ? `${formatCurrency(task.budgetMin)} - ${formatCurrency(task.budgetMax)}`
                    : formatCurrency(
                        task.budget || task.budgetMax || task.budgetMin,
                      )}
                </span>
              </div>

              {/* Metadata Key-Value Definition List */}
              <dl className="divide-y divide-slate-100 dark:divide-navy-800 text-xs">
                <div className="py-3 flex justify-between items-center">
                  <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <MapPin
                      className="w-3.5 h-3.5 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Location</span>
                  </dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {locationDisplay}
                  </dd>
                </div>

                {task.dueDate && (
                  <div className="py-3 flex justify-between items-center">
                    <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Clock
                        className="w-3.5 h-3.5 text-slate-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Due Date</span>
                    </dt>
                    <dd className="font-semibold text-slate-800 dark:text-slate-200">
                      {new Date(task.dueDate).toLocaleDateString("en-GB")}
                    </dd>
                  </div>
                )}

                <div className="py-3 flex justify-between items-center">
                  <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Calendar
                      className="w-3.5 h-3.5 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Posted</span>
                  </dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {new Date(task.createdAt).toLocaleDateString("en-GB")}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center">
                  <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <ShieldCheck
                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Escrow Protection</span>
                  </dt>
                  <dd className="font-bold text-emerald-700 dark:text-emerald-400">
                    Pre-funded & Guaranteed
                  </dd>
                </div>
              </dl>

              {/* Media Gallery */}
              {task.mediaUrls && task.mediaUrls.length > 0 && (
                <div className="border-t border-slate-100 dark:border-navy-800 pt-5">
                  <TaskMediaGallery mediaUrls={task.mediaUrls} />
                </div>
              )}
            </div>
          </section>

          {/* ================= RIGHT COLUMN: VIEW VS EDIT MODE ================= */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Self Bidding Warning */}
            {isOwner && (
              <div
                role="alert"
                className="rounded-3xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-7 text-amber-950 dark:text-amber-200 shadow-xs"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center shrink-0">
                    <AlertTriangle
                      className="w-5 h-5 text-amber-700 dark:text-amber-400"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-base font-bold text-amber-900 dark:text-amber-100">
                      You are the creator of this task
                    </h2>
                    <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300/90 leading-relaxed">
                      You cannot submit an offer on an errand you posted. You
                      can review incoming bids from taskers on your customer
                      dashboard.
                    </p>
                    <div className="pt-1 flex flex-wrap gap-3">
                      <Link
                        href={`/tasks/${task.id}`}
                        className="inline-flex min-h-11 items-center justify-center px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                      >
                        View Public Task
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Closed Task Notice */}
            {!isOwner && !isTaskOpen && (
              <div
                role="alert"
                className="rounded-3xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-7 shadow-xs"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center shrink-0">
                    <Lock
                      className="w-5 h-5 text-slate-600 dark:text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      This task is no longer accepting offers
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      The status is currently{" "}
                      <span className="font-bold uppercase text-slate-900 dark:text-white">
                        {task.status}
                      </span>
                      . It has already been assigned or closed by the client.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 3. VIEW MODE: Proposal Overview */}
            {!isOwner && existingOffer && !isEditing && (
              <div className="rounded-3xl border border-slate-200/90 dark:border-navy-800 bg-white dark:bg-navy-900 p-6 sm:p-8 shadow-xs space-y-6">
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        Your Submitted Proposal
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Submitted on{" "}
                        {new Date(existingOffer.createdAt).toLocaleDateString(
                          "en-GB",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"
                      aria-hidden="true"
                    />
                    <span>{existingOffer.status}</span>
                  </span>
                </div>

                {/* Financial Breakdown Table */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-navy-800 bg-slate-50/60 dark:bg-navy-800/30 overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200/80 dark:border-navy-800 bg-slate-100/70 dark:bg-navy-800/60">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Financial Terms & Payout
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-navy-700 px-2.5 py-1 rounded-md border border-slate-200 dark:border-navy-600 shadow-2xs">
                      <Clock
                        className="w-3 h-3 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>
                        Timeline:{" "}
                        <strong>{existingOffer.estimatedDuration}</strong>
                      </span>
                    </span>
                  </div>

                  <table className="w-full text-xs text-left">
                    <tbody className="divide-y divide-slate-200/60 dark:divide-navy-800">
                      <tr>
                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                          Client Total Escrow Deposit
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatCurrency(quoteAmount)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-2.5 text-slate-500 dark:text-slate-400">
                          Platform Escrow & Protection Fee (10%)
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-slate-500 dark:text-slate-400">
                          - {formatCurrency(platformFee)}
                        </td>
                      </tr>
                      <tr className="bg-emerald-50/90 dark:bg-emerald-950/40 border-t border-emerald-100 dark:border-emerald-900/50">
                        <td className="px-5 py-3.5 font-bold text-emerald-900 dark:text-emerald-300">
                          Your Net Take-Home Bank Payout
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-base font-black text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(netPayout)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Pitch / Cover Note Box */}
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <MessageSquare
                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>Your Cover Note & Approach</span>
                  </span>
                  <div className="rounded-2xl bg-slate-50 dark:bg-navy-800/40 p-5 border border-slate-200/80 dark:border-navy-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic">
                    &ldquo;{existingOffer.proposal}&rdquo;
                  </div>
                </div>

                {/* Action CTA */}
                <div className="pt-2">
                  <Link
                    href={`/tasks/${task.id}/make-offer?edit=true`}
                    className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] py-3.5 px-5 text-sm font-bold text-white shadow-xs transition-colors"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    <span>Modify / Edit Proposal</span>
                  </Link>
                </div>
              </div>
            )}

            {/* 4. FORM MODE: Proposal Builder or Edit View */}
            {!isOwner && isTaskOpen && (!existingOffer || isEditing) && (
              <div className="space-y-4">
                {isEditing && (
                  <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-4 text-xs">
                    <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-semibold">
                      <Sparkles
                        className="w-4 h-4 text-amber-600 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Editing your active offer. Changes will update your
                        quote in-place.
                      </span>
                    </div>
                    <Link
                      href={`/tasks/${task.id}/make-offer`}
                      className="inline-flex min-h-11 items-center text-xs font-bold text-amber-900 dark:text-amber-300 hover:underline shrink-0 ml-2"
                    >
                      Cancel Edit
                    </Link>
                  </div>
                )}

                <div className="rounded-3xl border border-slate-200/90 dark:border-navy-800 bg-white dark:bg-navy-900 p-6 sm:p-8 shadow-xs space-y-6">
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                      {isEditing
                        ? "Update Your Quote & Pitch"
                        : "Submit Your Proposal"}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Set your price, select your timeline, and explain why you
                      are the right tasker for this task.
                    </p>
                  </div>

                  {/* ALIGNED MAKE OFFER FORM */}
                  <MakeOfferForm
                    taskId={task.id}
                    defaultPrice={
                      existingOffer?.proposedPrice ||
                      task.budget ||
                      task.budgetMin ||
                      10000
                    }
                    initialDuration={
                      existingOffer?.estimatedDuration || "1 Day"
                    }
                    initialMessage={existingOffer?.proposal || ""}
                    isExistingOffer={Boolean(existingOffer)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MakeOfferPage({ params, searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-slate-50 dark:bg-navy-950 py-8 px-4 sm:px-6 lg:px-8 animate-pulse">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
              <div className="h-6 w-36 rounded-xl bg-slate-200 dark:bg-navy-800" />
              <div className="h-10 w-32 rounded-xl bg-slate-200 dark:bg-navy-800" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 h-120 rounded-3xl bg-slate-200 dark:bg-navy-800" />
              <div className="lg:col-span-7 h-140 rounded-3xl bg-slate-200 dark:bg-navy-800" />
            </div>
          </div>
        </div>
      }
    >
      <MakeOfferContent
        paramsPromise={params}
        searchParamsPromise={searchParams}
      />
    </Suspense>
  );
}
