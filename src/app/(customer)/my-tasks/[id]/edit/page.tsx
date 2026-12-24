/* eslint-disable @typescript-eslint/no-explicit-any */
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getTaskForOwner } from "@/modules/tasks/service";
import { isEditableStatus } from "@/modules/tasks/state-machine";
import { TaskForm } from "@/components/forms/task-form";

export const metadata = { title: "Edit task — Task 4 Cash" };

async function EditTaskContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !user.id) redirect("/login");

  const task = await getTaskForOwner(id, user.id);
  if (!task) notFound();


  if (!isEditableStatus(task.status as any)) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-semibold text-[#172B3A]">
          This task cannot be edited
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tasks can only be edited while in draft or open status.
        </p>
        <Link
          href={`/my-tasks/${task.id}`}
          className="mt-4 inline-block text-sm text-[#087F5B] hover:underline"
        >
          ← Back to task
        </Link>
      </div>
    );
  }

  const allCategories = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));

  const rawTask = task as Record<string, unknown>;

  const initialTaskData = {
    id: task.id,
    title: task.title,
    description: task.description,
    categoryId: task.categoryId || "",
    type: (rawTask.type as "physical" | "remote") || "physical",
    budgetMin: task.budgetMin != null ? Number(task.budgetMin) : null,
    budgetMax: task.budgetMax != null ? Number(task.budgetMax) : null,
    city: task.city || "",
    state: task.state || "",
    location: (rawTask.location as string) || "",
  };

  return (
    <div>
      <Link
        href={`/my-tasks/${task.id}`}
        className="text-sm text-[#087F5B] hover:underline"
      >
        ← Back to task
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-bold text-[#172B3A]">Edit task</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <TaskForm
          categories={allCategories}
          mode="edit"
         
          {...({
            initialData: initialTaskData,
            initial: initialTaskData,
            task: initialTaskData,
          } as any)}
        />
      </div>
    </div>
  );
}

export default function EditTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-8 w-48 rounded bg-slate-200" />
          <div className="mt-6 space-y-4">
            <div className="h-10 rounded bg-slate-100" />
            <div className="h-24 rounded bg-slate-100" />
          </div>
        </div>
      }
    >
      <EditTaskContent params={params} />
    </Suspense>
  );
}
