import { eq, and } from 'drizzle-orm';
import { db } from '@/db';
import { tasks, taskImages, categories, users } from '@/db/schema';
import type { CreateTaskInput, UpdateTaskInput } from './schemas';
import { isEditableStatus, isCancellableStatus } from './state-machine';

export async function getTaskForOwner(taskId: string, customerId: string) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.customerId, customerId)))
    .limit(1);
  return task ?? null;
}

export async function getTaskWithRelations(taskId: string) {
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
      categoryId: tasks.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      customerName: users.name,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .leftJoin(users, eq(tasks.customerId, users.id))
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task) return null;

  const images = await db
    .select()
    .from(taskImages)
    .where(eq(taskImages.taskId, taskId))
    .orderBy(taskImages.sortOrder);

  return { ...task, images };
}

export async function createTask(customerId: string, input: CreateTaskInput) {
  const now = new Date();
  const shouldPublish = input.publishNow === true;

  const [created] = await db
    .insert(tasks)
    .values({
      customerId,
      categoryId: input.categoryId,
      title: input.title,
      description: input.description,
      type: input.type,
      budgetMin: input.budgetMin ?? null,
      budgetMax: input.budgetMax ?? null,
      city: input.city || null,
      state: input.state || null,
      location: input.location || null,
      scheduledDate: input.scheduledDate ? new Date(input.scheduledDate) : null,
      deadline: input.deadline ? new Date(input.deadline) : null,
      status: shouldPublish ? 'open' : 'draft',
      publishedAt: shouldPublish ? now : null,
    })
    .returning();

  return created;
}

export async function updateTask(
  taskId: string,
  customerId: string,
  input: UpdateTaskInput
) {
  const existing = await getTaskForOwner(taskId, customerId);
  if (!existing) throw new Error('NOT_FOUND');
  if (!isEditableStatus(existing.status)) throw new Error('NOT_EDITABLE');

  const [updated] = await db
    .update(tasks)
    .set({
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      categoryId: input.categoryId ?? existing.categoryId,
      type: input.type ?? existing.type,
      budgetMin: input.budgetMin !== undefined ? input.budgetMin : existing.budgetMin,
      budgetMax: input.budgetMax !== undefined ? input.budgetMax : existing.budgetMax,
      city: input.city !== undefined ? input.city || null : existing.city,
      state: input.state !== undefined ? input.state || null : existing.state,
      location: input.location !== undefined ? input.location || null : existing.location,
      scheduledDate: input.scheduledDate
        ? new Date(input.scheduledDate)
        : existing.scheduledDate,
      deadline: input.deadline ? new Date(input.deadline) : existing.deadline,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, taskId))
    .returning();

  return updated;
}

export async function publishTask(taskId: string, customerId: string) {
  const existing = await getTaskForOwner(taskId, customerId);
  if (!existing) throw new Error('NOT_FOUND');
  if (existing.status !== 'draft') throw new Error('NOT_DRAFT');

  const [updated] = await db
    .update(tasks)
    .set({ status: 'open', publishedAt: new Date(), updatedAt: new Date() })
    .where(eq(tasks.id, taskId))
    .returning();

  return updated;
}

export async function cancelTask(taskId: string, customerId: string) {
  const existing = await getTaskForOwner(taskId, customerId);
  if (!existing) throw new Error('NOT_FOUND');
  if (!isCancellableStatus(existing.status)) throw new Error('NOT_CANCELLABLE');

  const [updated] = await db
    .update(tasks)
    .set({ status: 'cancelled', closedAt: new Date(), updatedAt: new Date() })
    .where(eq(tasks.id, taskId))
    .returning();

  return updated;
}

export async function deleteDraft(taskId: string, customerId: string) {
  const existing = await getTaskForOwner(taskId, customerId);
  if (!existing) throw new Error('NOT_FOUND');
  if (existing.status !== 'draft') throw new Error('NOT_DRAFT');

  await db
    .update(tasks)
    .set({ deletedAt: new Date() })
    .where(eq(tasks.id, taskId));

  return { deleted: true };
}
