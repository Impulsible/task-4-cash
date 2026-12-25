import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { db } from '@/db';
import { tasks, applications, users, profiles } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth/session';
import { ApplicantCard } from '@/components/shared/applicant-card';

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

export default async function TaskApplicantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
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
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/dashboard"
            className="text-xs font-semibold text-emerald-600 hover:underline"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Applicants for: {task.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {applicantsList.length}{' '}
            {applicantsList.length === 1 ? 'artisan has' : 'artisans have'} applied
            for this task.
          </p>
        </div>
      </div>

      {applicantsList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">
            No applications received yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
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