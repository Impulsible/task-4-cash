// src/app/(marketplace)/tasks/[id]/edit/page.tsx
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { tasks, categories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { EditTaskForm } from "@/components/forms/edit-task-form";
import { ShieldCheck, ArrowLeft, Lock } from "lucide-react";

interface EditTaskPageProps {
  params: Promise<{ id: string }>;
}

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export async function generateMetadata({
  params,
}: EditTaskPageProps): Promise<Metadata> {
  await params;
  return {
    title: "Edit Task Details | Solis Escrow",
    description:
      "Update task requirements, scope, budget, or location before hiring a tasker.",
    robots: { index: false, follow: false },
  };
}

const DEFAULT_CATEGORIES: CategoryOption[] = [
  { id: "cat_ac_repair", name: "HVAC & AC Repairs", slug: "ac-repairs" },
  { id: "cat_generator", name: "Generator Servicing & Electrical", slug: "generators" },
  { id: "cat_plumbing", name: "Plumbing & Borehole Repairs", slug: "plumbing" },
  { id: "cat_cleaning", name: "House & Deep Cleaning", slug: "cleaning" },
  { id: "cat_carpentry", name: "Carpentry & Furniture Assembly", slug: "carpentry" },
  { id: "cat_moving", name: "Moving & Logistics", slug: "moving" },
  { id: "cat_tech", name: "IT, Tech & Remote Services", slug: "tech" },
];

function parseMediaUrls(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
      if (typeof parsed === "string" && parsed) return [parsed];
    } catch {
      // Fall through to comma split
    }
    if (trimmed.startsWith("http") || trimmed.startsWith("/")) {
      if (!trimmed.includes(",")) return [trimmed];
      return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

async function getTaskForEdit(taskId: string) {
  if (!taskId) return null;
  try {
    const [task] = await db
      .select({
        id: tasks.id,
        customerId: tasks.customerId,
        categoryId: tasks.categoryId,
        title: tasks.title,
        description: tasks.description,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        locationType: tasks.locationType,
        state: tasks.state,
        city: tasks.city,
        lga: tasks.lga,
        address: tasks.address,
        status: tasks.status,
        dueDate: tasks.dueDate,
        urgency: tasks.urgency,
        mediaUrls: tasks.mediaUrls,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1);

    if (!task) return null;

    const urgencyStr = String((task as { urgency?: unknown }).urgency || "normal");
    const isUrgent =
      urgencyStr === "urgent" ||
      urgencyStr === "high" ||
      (task as { isUrgent?: boolean }).isUrgent === true;

    return {
      id: String(task.id),
      customerId: String(task.customerId),
      categoryId: task.categoryId ? String(task.categoryId) : null,
      title: String(task.title || ""),
      description: String(task.description || ""),
      budgetMin: task.budgetMin != null ? String(task.budgetMin) : null,
      budgetMax: task.budgetMax != null ? String(task.budgetMax) : null,
      locationType: String(task.locationType || "physical"),
      state: task.state || null,
      city: task.city || null,
      lga: task.lga || null,
      address: task.address || null,
      status: String(task.status || "open"),
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
      urgency: urgencyStr,
      isUrgent,
      mediaUrls: parseMediaUrls(task.mediaUrls),
    };
  } catch (err) {
    console.error("[EditTaskPage] Failed to fetch task:", err);
    return null;
  }
}

function EditTaskSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-6 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-full max-w-md rounded bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
        <div className="space-y-2">
          <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-11 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-28 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="aspect-square rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="aspect-square rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>
    </div>
  );
}

async function EditTaskLoader({ params }: EditTaskPageProps) {
  const user = await getCurrentUser();
  const { id: taskId } = await params;

  if (!user || !user.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/tasks/${taskId}/edit`)}`);
  }

  const existingTask = await getTaskForEdit(taskId);
  if (!existingTask) notFound();

  const isOwner = existingTask.customerId === user.id;
  const userRole = (user as { role?: string }).role;
  const isAdmin = userRole === "admin";

  if (!isOwner && !isAdmin) {
    redirect(`/tasks/${taskId}?error=unauthorized`);
  }

  if (existingTask.status !== "open" && existingTask.status !== "draft") {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div role="alert" className="w-full rounded-2xl border border-amber-200/80 bg-linear-to-b from-amber-50/70 to-white p-6 text-center shadow-sm dark:border-amber-900/40 dark:from-amber-950/20 dark:to-slate-900 sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="mx-auto mt-4 max-w-md space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Task Locked for Edits
            </h1>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              This task is currently{" "}
              <strong className="font-bold uppercase text-amber-800 dark:text-amber-300">
                [{existingTask.status.replace(/_/g, " ")}]
              </strong>
              . To protect active bids and escrow agreements, tasks cannot be modified once assigned or funded.
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
            <Link href={`/tasks/${taskId}`} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white transition hover:bg-emerald-600 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 sm:w-auto sm:text-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return to Task Details</span>
            </Link>
            <Link href="/dashboard" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto sm:text-sm">
              <span>Go to Dashboard</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  let categoryList: CategoryOption[] = [];
  try {
    const catRows = await db
      .select({ id: categories.id, name: categories.name, slug: categories.slug })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder))
      .limit(30);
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

  const finalCategories = categoryList.length > 0 ? categoryList : DEFAULT_CATEGORIES;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-5 sm:space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center justify-between">
        <Link href={`/tasks/${taskId}`} className="group inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:text-emerald-600 active:scale-[0.98] dark:text-slate-400 dark:hover:text-emerald-400">
          <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          <span>Back to Task</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>Escrow Protected</span>
        </span>
      </nav>

      <header className="space-y-1.5 text-left">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Edit Task Details
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
          Update scope, photos, location, or budget. Taskers will see changes instantly.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
        <EditTaskForm
          task={{
            ...existingTask,
            categoryId: existingTask.categoryId ?? undefined,
          }}
          categories={finalCategories}
        />
      </section>
    </main>
  );
}

export default function EditTaskPage({ params }: EditTaskPageProps) {
  return (
    <Suspense fallback={<EditTaskSkeleton />}>
      <EditTaskLoader params={params} />
    </Suspense>
  );
}