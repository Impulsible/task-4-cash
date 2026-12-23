import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { tasks, taskImages, categories } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { formatMoney } from '@/lib/payments/money';
import { TaskActions } from '@/components/shared/task-actions';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [t] = await db
    .select({ title: tasks.title })
    .from(tasks)
    .where(eq(tasks.id, id))
    .limit(1);
  return { title: t ? `${t.title} — Task 4 Cash` : 'Task — Task 4 Cash' };
}

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  open: 'Open',
  reviewing_applications: 'Reviewing applications',
  assigned: 'Assigned',
  in_progress: 'In progress',
  submitted_for_completion: 'Submitted for completion',
  completed: 'Completed',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

async function TaskDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !user.id) redirect('/login');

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
      customerId: tasks.customerId,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(tasks.id, id))
    .limit(1);

  if (!task) notFound();
  if (task.customerId !== user.id) {
    redirect(`/tasks/${id}`);
  }

  const images = await db
    .select()
    .from(taskImages)
    .where(eq(taskImages.taskId, id))
    .orderBy(taskImages.sortOrder);

  const budget =
    task.budgetMin != null && task.budgetMax != null
      ? `${formatMoney(task.budgetMin, task.currency)} – ${formatMoney(task.budgetMax, task.currency)}`
      : task.budgetMin != null
      ? `From ${formatMoney(task.budgetMin, task.currency)}`
      : task.budgetMax != null
      ? `Up to ${formatMoney(task.budgetMax, task.currency)}`
      : 'Negotiable';

  return (
    <div>
      <Link href="/dashboard" className="text-sm text-[#087F5B] hover:underline">
        ← Back to dashboard
      </Link>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-bold text-[#172B3A]">{task.title}</h1>
          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {STATUS_LABEL[task.status] ?? task.status}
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
          <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">
            {task.type}
          </span>
          {task.city && (
            <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">
              {task.city}
            </span>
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

        {images.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Images</p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((img) => (
                <img
                  key={img.id}
                  src={img.url}
                  alt="Task image"
                  className="h-32 w-full rounded-lg object-cover"
                />
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 border-t border-slate-200 pt-4">
          <TaskActions taskId={task.id} status={task.status} />
        </div>
      </div>
    </div>
  );
}

function TaskDetailSkeleton() {
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
      <div className="h-7 w-2/3 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
      <div className="mt-6 h-4 w-1/3 rounded bg-slate-200" />
    </div>
  );
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TaskDetailSkeleton />}>
      <TaskDetailContent params={params} />
    </Suspense>
  );
}
