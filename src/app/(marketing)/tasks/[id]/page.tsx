import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cacheLife, cacheTag } from 'next/cache';
import type { Metadata } from 'next';
import { db } from '@/db';
import { tasks, categories, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { formatMoney } from '@/lib/payments/money';

async function getTaskById(id: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('tasks', `task-${id}`);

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
}

async function TaskContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await getTaskById(id);

  if (!task || task.status === 'draft') notFound();

  const budget =
    task.budgetMin != null && task.budgetMax != null
      ? `${formatMoney(task.budgetMin, task.currency)} – ${formatMoney(task.budgetMax, task.currency)}`
      : task.budgetMin != null
      ? `From ${formatMoney(task.budgetMin, task.currency)}`
      : task.budgetMax != null
      ? `Up to ${formatMoney(task.budgetMax, task.currency)}`
      : 'Negotiable';

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold text-[#172B3A]">{task.title}</h1>
        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {task.status.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {task.categoryName && task.categorySlug && (
          <Link
            href={`/categories/${task.categorySlug}`}
            className="rounded-full bg-[#087F5B]/10 px-2 py-1 text-[#087F5B]"
          >
            {task.categoryName}
          </Link>
        )}
        <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">{task.type}</span>
        {task.city && (
          <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">{task.city}</span>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Budget</p>
          <p className="mt-1 text-lg font-semibold text-[#172B3A] tabular-nums">{budget}</p>
        </div>
        {task.scheduledDate && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Scheduled</p>
            <p className="mt-1 text-sm text-[#172B3A]">
              {task.scheduledDate.toLocaleDateString('en-NG', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Description</p>
        <p className="mt-2 whitespace-pre-line text-sm text-[#263746]">{task.description}</p>
      </div>

      <div className="mt-6 border-t border-slate-200 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Posted by</p>
        <p className="mt-1 text-sm text-[#172B3A]">{task.customerName ?? 'Customer'}</p>
      </div>

      {task.status === 'open' && (
        <div className="mt-6">
          <Link
            href={`/login?redirect=/tasks/${task.id}`}
            className="inline-block rounded-lg bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066347]"
          >
            Sign in to apply
          </Link>
        </div>
      )}
    </div>
  );
}

function TaskSkeleton() {
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
      <div className="h-7 w-2/3 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
      <div className="mt-6 h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-4 h-3 w-full rounded bg-slate-100" />
      <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const t = await getTaskById(id);
  return {
    title: t ? `${t.title} — Task 4 Cash` : 'Task not found — Task 4 Cash',
  };
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/tasks" className="text-sm text-[#087F5B] hover:underline">
        ← Back to tasks
      </Link>

      <Suspense fallback={<TaskSkeleton />}>
        <TaskContent params={params} />
      </Suspense>
    </div>
  );
}
