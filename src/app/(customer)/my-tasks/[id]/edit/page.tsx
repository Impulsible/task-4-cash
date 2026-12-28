import { Suspense, ComponentProps } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getTaskForOwner } from "@/modules/tasks/service";
import { isEditableStatus } from "@/modules/tasks/state-machine";
import { TaskForm } from "@/components/forms/task-form";
import {
  ArrowLeft,
  Lock,
  Pencil,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";

export const metadata = {
  title: "Edit Task | TASK 4 CASH Lagos",
  description: "Update your task details, budget, and location requirements.",
};

interface EditTaskPageProps {
  params: Promise<{ id: string }>;
}

async function EditTaskContent({ params }: EditTaskPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user?.id) {
    redirect("/login?redirect=/dashboard");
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

  if (!canEdit) {
    return (
      <div className="mx-auto max-w-3xl w-full px-3.5 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="rounded-2xl sm:rounded-3xl border border-amber-200/80 bg-linear-to-b from-amber-50/60 to-white p-6 sm:p-10 shadow-sm dark:border-amber-900/40 dark:from-amber-950/20 dark:to-slate-900 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <Lock className="h-7 w-7" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              This task cannot be edited
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Task scopes and budgets are locked once an tasker is assigned or
              escrow funding has begun. This guarantees agreement integrity for
              both parties.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link
              href={`/my-tasks/${task.id}`}
              className="inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#087F5B] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Task Details</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex w-full sm:w-auto min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-xs sm:text-sm font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors"
            >
              <span>Go to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Fetch active marketplace categories
  const allCategories = await db
    .select({
      id: categories.id,
      name: categories.name,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));

  // 4. Clean data normalization
  const rawTask = task as Record<string, unknown>;

  const initialTaskData = {
    id: task.id,
    title: task.title,
    description: task.description,
    categoryId: task.categoryId || "",
    type: (rawTask.type as "physical" | "remote") || "physical",
    locationType:
      (rawTask.locationType as "physical" | "remote") ||
      (rawTask.type as "physical" | "remote") ||
      "physical",
    budgetMin: task.budgetMin != null ? Number(task.budgetMin) : null,
    budgetMax: task.budgetMax != null ? Number(task.budgetMax) : null,
    city: task.city || "",
    state: task.state || "",
    location: (rawTask.location as string) || (rawTask.address as string) || "",
    address: (rawTask.address as string) || (rawTask.location as string) || "",
  };

  // 5. Construct props compatible with TaskForm's prop definitions
  const formProps = {
    categories: allCategories,
    mode: "edit",
    task: initialTaskData,
    initialData: initialTaskData,
    initial: initialTaskData,
  } as unknown as ComponentProps<typeof TaskForm>;

  return (
    <div className="mx-auto max-w-4xl w-full px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      {/* ── BREADCRUMB NAVIGATION ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <Link
          href="/dashboard"
          className="hover:text-[#087F5B] dark:hover:text-emerald-400 transition-colors"
        >
          Dashboard
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link
          href={`/my-tasks/${task.id}`}
          className="hover:text-[#087F5B] dark:hover:text-emerald-400 transition-colors truncate max-w-40 sm:max-w-xs"
        >
          {task.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="text-slate-900 dark:text-white font-bold">Edit</span>
      </nav>

      {/* ── HEADER BANNER ── */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[#087F5B] text-white shadow-xs">
            <Pencil className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#087F5B] dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <ShieldCheck className="h-3 w-3" />
                <span>Editable Listing</span>
              </span>
              <span className="text-xs font-semibold text-slate-400 capitalize">
                Status: {task.status.replace(/_/g, " ")}
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Edit Task Details
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update scope, Lagos LGA/City, budget, or media before hiring an
              tasker.
            </p>
          </div>
        </div>

        <Link
          href={`/my-tasks/${task.id}`}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-colors shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Cancel & Return</span>
        </Link>
      </header>

      {/* ── EDIT FORM CONTAINER ── */}
      <main className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <TaskForm {...formProps} />
      </main>
    </div>
  );
}

function EditTaskSkeleton() {
  return (
    <div className="mx-auto max-w-4xl w-full px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 animate-pulse">
      <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded" />

      <div className="flex items-center gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="h-12 w-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-56 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-6">
        <div className="space-y-2">
          <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-11 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-28 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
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
