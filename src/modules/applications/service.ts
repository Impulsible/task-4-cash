import { db } from '@/db';
import { applications, tasks, users, categories } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export interface SubmitApplicationInput {
  taskId: string;
  taskerId: string;
  proposedPrice: number;
  estimatedDuration?: string | null;
  proposal?: string | null;
  message?: string | null;
  currency?: string | null;
}

export async function createApplication(input: SubmitApplicationInput) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, input.taskId))
    .limit(1);

  if (!task) {
    throw new Error('Task not found');
  }

  if (task.status !== 'open' && task.status !== 'reviewing_applications') {
    throw new Error('This task is no longer accepting applications');
  }

  if (task.customerId === input.taskerId) {
    throw new Error('You cannot apply to your own task');
  }

  const [existing] = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.taskId, input.taskId),
        eq(applications.taskerId, input.taskerId)
      )
    )
    .limit(1);

  if (existing) {
    throw new Error('You have already applied to this task');
  }

  const proposalText = input.proposal ?? input.message ?? '';

  const [application] = await db
    .insert(applications)
    .values({
      taskId: input.taskId,
      taskerId: input.taskerId,
      proposedPrice: Math.round(Number(input.proposedPrice)),
      currency: input.currency ?? 'NGN',
      estimatedDuration: input.estimatedDuration ?? null,
      proposal: proposalText,
      status: 'pending',
    })
    .returning();

  return application;
}

export const submitApplication = createApplication;

export async function withdrawApplication(applicationId: string, taskerId: string) {
  const [app] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.taskerId, taskerId)))
    .limit(1);

  if (!app) {
    throw new Error('Application not found or you are not authorized to withdraw it');
  }

  if (app.status !== 'pending') {
    throw new Error(`Cannot withdraw an application with status: ${app.status}`);
  }

  const [updated] = await db
    .update(applications)
    .set({
      status: 'withdrawn',
      updatedAt: new Date(),
    })
    .where(eq(applications.id, applicationId))
    .returning();

  return updated;
}

export async function listApplicationsForTasker(taskerId: string) {
  return db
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
      updatedAt: applications.updatedAt,
      taskTitle: tasks.title,
      taskStatus: tasks.status,
      taskCity: tasks.city,
      taskState: tasks.state,
      taskBudgetMin: tasks.budgetMin,
      taskBudgetMax: tasks.budgetMax,
      categoryName: categories.name,
    })
    .from(applications)
    .leftJoin(tasks, eq(applications.taskId, tasks.id))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(applications.taskerId, taskerId))
    .orderBy(desc(applications.createdAt));
}

export async function getTaskApplications(taskId: string) {
  return db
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
      taskerAvatar: users.image,
    })
    .from(applications)
    .leftJoin(users, eq(applications.taskerId, users.id))
    .where(eq(applications.taskId, taskId));
}

export async function getApplicationById(id: string) {
  const [app] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, id))
    .limit(1);

  return app ?? null;
}