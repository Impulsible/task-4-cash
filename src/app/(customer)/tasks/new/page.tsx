import { Suspense } from 'react';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { TaskForm } from '@/components/forms/task-form';

export const metadata = { title: 'Post a task — Task 4 Cash' };

async function NewTaskContent() {
  const allCategories = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-[#172B3A]">Post a task</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <TaskForm categories={allCategories} mode="create" />
      </div>
    </div>
  );
}

export default function NewTaskPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-8 w-48 rounded bg-slate-200" />
          <div className="mt-6 space-y-4">
            <div className="h-10 rounded bg-slate-100" />
            <div className="h-24 rounded bg-slate-100" />
            <div className="h-10 rounded bg-slate-100" />
          </div>
        </div>
      }
    >
      <NewTaskContent />
    </Suspense>
  );
}
