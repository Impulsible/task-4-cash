import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getTaskForOwner } from "@/modules/tasks/service";
import { isEditableStatus } from "@/modules/tasks/state-machine";
import { EditTaskForm } from "@/components/forms/edit-task-form";
import {
  ArrowLeft,
  Lock,
  Pencil,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";

interface EditTaskPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: EditTaskPageProps): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user?.id) {
    return {
      title: "Edit Task | Solis Escrow",
      robots: { index: false, follow: false },
    };
  }

  const task = await getTaskForOwner(id, user.id);

  return {
    title: task ? `Edit: ${task.title} | Solis Escrow` : "Edit Task | Solis Escrow",
    description: "Update your task details, budget, and location requirements.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

async function EditTaskContent({ params }: EditTaskPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/my-tasks/${id}/edit`)}`);
  }

  // 1. Fetch task for the authenticated owner
  const task = await getTaskForOwner(id, user.id);
  if (!task) {
    notFound();
  }

  // 2. Safe type-narrowing for isEditableStatus
  const canEdit = isEditableStatus(
    task.status as Parameters<typeof isEditableStatus>[0],
  );

  // 3. Locked / Non-Editable State (Escrow active or Tasker Assigned)
  if (!canEdit) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div
          role="alert"
          aria-live="polite"
          className="w-full rounded-2xl border border-amber-200/80 bg-linear-to-b from-amber-50/70 to-white p-6 text-center shadow-sm dark:border-amber-900/40 dark:from-amber-950/20 dark:to-slate-900 sm:p-8"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>

          <div className="mx-auto mt-4 max-w-md space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              This task cannot be edited
            </h1>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              Task scopes and budgets are locked once a tasker is assigned or
              escrow funding has begun. This guarantees contract integrity and
              mutual agreement security.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
            <Link
              href={`/my-tasks/${task.id}`}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-600 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 sm:w-auto sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Task Details</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto sm:text-sm"
            >
              <span>Go to Dashboard</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // 4. Fetch active marketplace categories
  const allCategories = await db
    .select({
      id: categories.id,
      name: categories.name,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-5 sm:space-y-6">
      {/* ── BREADCRUMB NAVIGATION ── */}
      <nav aria-label="Breadcrumb" className="min-h-7 flex items-center">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <li>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center text-slate-600 transition-colors hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
            >
              Dashboard
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          </li>
          <li>
            <Link
              href={`/my-tasks/${task.id}`}
              className="inline-flex min-h-11 max-w-35 items-center truncate text-slate-600 transition-colors hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 sm:max-w-xs"
            >
              {task.title}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          </li>
          <li aria-current="page" className="font-bold text-slate-900 dark:text-white">
            Edit
          </li>
        </ol>
      </nav>

      {/* ── HEADER BANNER ── */}
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 sm:h-12 sm:w-12">
            <Pencil className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100/80 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Editable Listing</span>
              </span>
              <span className="text-xs font-semibold capitalize text-slate-400">
                Status: {task.status.replace(/_/g, " ")}
              </span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Edit Task Details
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Update scope, location, budget, or media before hiring a tasker.
            </p>
          </div>
        </div>

        <Link
          href={`/my-tasks/${task.id}`}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Cancel & Return</span>
        </Link>
      </header>

      {/* ── EDIT FORM CONTAINER ── */}
      <main className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
        <EditTaskForm task={task as any} categories={allCategories} />
      </main>
    </div>
  );
}

/**
 * Zero-CLS matching skeleton loader
 */
function EditTaskSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-6 animate-pulse">
      <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="space-y-2">
            <div className="h-4 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-6 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-64 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
        <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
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
      </div>
    </div>
  );
}

export default function EditTaskPage({ params }: EditTaskPageProps) {
  return (
    <Suspense fallback={<EditTaskSkeleton />}>
      <EditTaskContent params={params} />
    </Suspense>
  );
}