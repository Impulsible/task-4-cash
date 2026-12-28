/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { EditTaskForm } from "@/components/forms/edit-task-form";
import { ShieldCheck, ArrowLeft, AlertCircle, Loader2 } from "lucide-react";

export const instant = false;

export const metadata = {
  title: "Edit Task | TASK 4 CASH",
  description: "Update your task details, budget, and location in Lagos.",
};

interface EditTaskPageProps {
  params: Promise<{ id: string }>;
}

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

const DEFAULT_CATEGORIES: CategoryOption[] = [
  { id: "cat_ac_repair", name: "HVAC & AC Repairs", slug: "ac-repairs" },
  {
    id: "cat_generator",
    name: "Generator Servicing & Electrician",
    slug: "generators",
  },
  { id: "cat_plumbing", name: "Plumbing & Borehole Repairs", slug: "plumbing" },
  { id: "cat_cleaning", name: "House & Deep Cleaning", slug: "cleaning" },
  {
    id: "cat_carpentry",
    name: "Carpentry & Furniture Assembly",
    slug: "carpentry",
  },
  { id: "cat_moving", name: "Moving & Logistics", slug: "moving" },
  { id: "cat_tech", name: "IT, Tech & Remote Services", slug: "tech" },
];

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

async function getTaskForEdit(taskId: string) {
  if (!taskId) return null;

  try {
    const result = await db.execute(
      sql`SELECT * FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );
    const rows = extractRows(result);
    const r = rows[0];

    if (!r) return null;

    const rawMedia = r.media_urls ?? r.mediaUrls ?? r.images ?? null;
    const mediaUrls = Array.isArray(rawMedia)
      ? (rawMedia as string[]).filter(Boolean)
      : null;

    return {
      id: String(r.id),
      customerId: String(r.customer_id ?? r.customerId ?? r.user_id ?? ""),
      categoryId: (r.category_id ?? r.categoryId ?? null) as string | null,
      title: String(r.title || ""),
      description: String(r.description || ""),
      budgetType: (r.budget_type ?? r.budgetType ?? "fixed") as string | null,
      budgetMin:
        r.budget_min != null
          ? String(r.budget_min)
          : r.budgetMin != null
            ? String(r.budgetMin)
            : null,
      budgetMax:
        r.budget_max != null
          ? String(r.budget_max)
          : r.budgetMax != null
            ? String(r.budgetMax)
            : null,
      locationType: (r.location_type ?? r.locationType ?? "in_person") as
        string | null,
      state: (r.state ?? null) as string | null,
      city: (r.city ?? null) as string | null,
      lga: (r.lga ?? null) as string | null,
      address: (r.address ?? null) as string | null,
      status: String(r.status || "open"),
      dueDate: r.due_date
        ? new Date(r.due_date as string | number | Date)
        : r.dueDate
          ? new Date(r.dueDate as string | number | Date)
          : null,
      urgency: String(r.urgency || "normal"),
      mediaUrls,
      createdAt: r.created_at
        ? new Date(r.created_at as string | number | Date)
        : r.createdAt
          ? new Date(r.createdAt as string | number | Date)
          : new Date(),
      updatedAt: r.updated_at
        ? new Date(r.updated_at as string | number | Date)
        : r.updatedAt
          ? new Date(r.updatedAt as string | number | Date)
          : new Date(),
    };
  } catch (err) {
    console.error("[EditTaskPage] Failed to fetch task:", err);
    return null;
  }
}

async function EditTaskLoader({ params }: EditTaskPageProps) {
  const user = await getCurrentUser();
  const { id: taskId } = await params;

  if (!user || !user.id) {
    redirect(`/login?redirect=/tasks/${taskId}/edit`);
  }

  // 1. Resiliently Fetch Task using SELECT *
  const existingTask = await getTaskForEdit(taskId);

  if (!existingTask) {
    notFound();
  }

  // 2. Ownership & Security Guard
  const isOwner = existingTask.customerId === user.id;
  const isAdmin = (user as any).role === "admin";

  if (!isOwner && !isAdmin) {
    redirect(`/tasks/${taskId}?error=unauthorized`);
  }

  // 3. Status Guard: Can only edit open or draft tasks
  if (existingTask.status !== "open" && existingTask.status !== "draft") {
    return (
      <div className="max-w-2xl mx-auto rounded-3xl border border-amber-200 bg-amber-50/70 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center mx-auto text-amber-700">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-heading font-black text-navy-950">
          Task Locked for Edits
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          This task is currently{" "}
          <span className="font-bold uppercase text-amber-800">
            [{existingTask.status.replace("_", " ")}]
          </span>
          . To protect escrow agreements and active bids, tasks cannot be
          modified once an tasker has been assigned or work has begun.
        </p>
        <div className="pt-2">
          <Link
            href={`/tasks/${taskId}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-950 text-white font-bold text-xs hover:bg-navy-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Task Details</span>
          </Link>
        </div>
      </div>
    );
  }

  // 4. Resiliently Fetch Categories
  let categoryList: CategoryOption[] = [];
  try {
    const catResult = await db.execute(
      sql`SELECT id, name, slug FROM categories LIMIT 30`,
    );
    const catRows = extractRows(catResult);
    if (catRows.length > 0) {
      categoryList = catRows.map((c) => ({
        id: String(c.id),
        name: String(c.name || "General"),
        slug: String(c.slug || "general"),
      }));
    }
  } catch (err) {
    console.warn("[EditTaskPage] Fallback to default categories:", err);
  }

  const finalCategories =
    categoryList.length > 0 ? categoryList : DEFAULT_CATEGORIES;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href={`/tasks/${taskId}`}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-navy-950 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Back to Task</span>
        </Link>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Escrow Protected</span>
        </div>
      </div>

      {/* Header */}
      <div className="space-y-1.5 text-left">
        <h1 className="text-2xl sm:text-3xl font-black font-heading text-navy-950 dark:text-white tracking-tight">
          Edit Task Details
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          Update the task scope, location, or budget. Taskers reviewing your
          task will see the updated information instantly.
        </p>
      </div>

      {/* Interactive Form Component */}
      <EditTaskForm task={existingTask as any} categories={finalCategories} />
    </div>
  );
}

export default function EditTaskPage({ params }: EditTaskPageProps) {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs font-bold text-slate-500">
            Loading task editor...
          </p>
        </div>
      }
    >
      <EditTaskLoader params={params} />
    </Suspense>
  );
}
