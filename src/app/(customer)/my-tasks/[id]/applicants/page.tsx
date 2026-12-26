import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { db } from '@/db';
import { tasks, applications, users, profiles } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth/session';
import { ApplicantCard } from '@/components/shared/applicant-card';
import { ArrowLeft, Users } from 'lucide-react';

export const metadata = {
  title: 'Task Applicants — Task 4 Cash',
  description: 'Review artisan quotes and proposals for your task.',
};

async function getTaskAndApplicants(taskId: string, customerId: string) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task || task.customerId !== customerId) {
    return null;
  }

  const rawApplicants = await db
    .select({
      id: applications.id,
      taskId: applications.taskId,
      taskerId: applications.taskerId,
      proposedPrice: applications.proposedPrice,
      currency: applications.currency,
      estimatedDuration: applications.estimatedDuration,
      proposal: applications.proposal,
      status: applications.status,
      createdAt: applications.createdAt,
      taskerName: users.name,
      taskerImage: users.image,
      taskerCompletedTasks: profiles.completedTasksCount,
    })
    .from(applications)
    .leftJoin(users, eq(applications.taskerId, users.id))
    .leftJoin(profiles, eq(applications.taskerId, profiles.userId))
    .where(eq(applications.taskId, taskId));

  const applicantsList = rawApplicants.map((a) => ({
    id: a.id,
    taskId: a.taskId,
    taskerId: a.taskerId,
    proposedPrice: a.proposedPrice,
    currency: a.currency ?? 'NGN',
    proposal: a.proposal ?? '',
    estimatedDuration: a.estimatedDuration,
    status: a.status,
    createdAt: a.createdAt,
    taskerName: a.taskerName ?? 'Verified Artisan',
    taskerRating: '5.0',
    taskerTotalReviews: 0,
    taskerCompletedTasks: a.taskerCompletedTasks ?? 0,
    taskerSkills: null,
  }));

  return { task, applicantsList };
}

async function TaskApplicantsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    redirect('/login?redirect=/dashboard');
  }

  const { id } = await params;
  const result = await getTaskAndApplicants(id, user.id);

  if (!result) {
    notFound();
  }

  const { task, applicantsList } = result;

  const normalizedTask = {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    budgetMin: task.budgetMin ? Number(task.budgetMin) : null,
    budgetMax: task.budgetMax ? Number(task.budgetMax) : null,
    currency: 'NGN',
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900 dark:text-white">
            Applicants for: {task.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {applicantsList.length}{' '}
            {applicantsList.length === 1 ? 'artisan has' : 'artisans have'} applied
            for this task.
          </p>
        </div>
      </div>

      {applicantsList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-navy-800 dark:bg-navy-900">
          <Users className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-base font-semibold text-slate-700 dark:text-slate-200">
            No applications received yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Verified Lagos artisans will appear here once they submit their quotes.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {applicantsList.map((a) => (
            <ApplicantCard key={a.id} application={a} task={normalizedTask} />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskApplicantsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-navy-800" />
        <div className="mt-3 h-8 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-navy-800" />
        <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-navy-800/60" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-44 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs animate-pulse dark:border-navy-800 dark:bg-navy-900" />
        <div className="h-44 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs animate-pulse dark:border-navy-800 dark:bg-navy-900" />
      </div>
    </div>
  );
}

export default function TaskApplicantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TaskApplicantsSkeleton />}>
      <TaskApplicantsContent params={params} />
    </Suspense>
  );
}