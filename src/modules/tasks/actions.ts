'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { eq, and } from 'drizzle-orm';
import { db } from '@/db';
import { taskImages } from '@/db/schema';
import { requireUser } from '@/lib/auth/session';
import { createTaskSchema, updateTaskSchema } from './schemas';
import {
  createTask,
  updateTask,
  publishTask,
  cancelTask,
  deleteDraft,
  getTaskForOwner,
} from './service';

type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };

function parseTaskForm(formData: FormData) {
  const budgetMinRaw = formData.get('budgetMin');
  const budgetMaxRaw = formData.get('budgetMax');
  return {
    title: formData.get('title'),
    description: formData.get('description'),
    categoryId: formData.get('categoryId'),
    type: formData.get('type'),
    budgetMin: budgetMinRaw ? Math.round(Number(budgetMinRaw) * 100) : null,
    budgetMax: budgetMaxRaw ? Math.round(Number(budgetMaxRaw) * 100) : null,
    city: formData.get('city') || '',
    state: formData.get('state') || '',
    location: formData.get('location') || '',
    scheduledDate: formData.get('scheduledDate') || '',
    deadline: formData.get('deadline') || '',
    publishNow: formData.get('publishNow') === 'on',
  };
}

export async function createTaskAction(
  formData: FormData
): Promise<ActionResult<{ taskId: string; status: string }>> {
  try {
    const user = await requireUser();
    const parsed = createTaskSchema.safeParse(parseTaskForm(formData));
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }
    const task = await createTask(user.id, parsed.data);
    updateTag('tasks');
    revalidatePath('/dashboard');
    revalidatePath('/tasks');
    return { success: true, data: { taskId: task.id, status: task.status } };
  } catch (err) {
    console.error('createTaskAction error:', err);
    return { success: false, error: 'Could not create task' };
  }
}

export async function updateTaskAction(
  taskId: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = updateTaskSchema.safeParse(parseTaskForm(formData));
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
    }
    await updateTask(taskId, user.id, parsed.data);
    updateTag('tasks');
    revalidatePath('/dashboard');
    revalidatePath(`/tasks/${taskId}`);
    return { success: true };
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') return { success: false, error: 'Task not found' };
    if (err?.message === 'NOT_EDITABLE') {
      return { success: false, error: 'This task can no longer be edited' };
    }
    console.error('updateTaskAction error:', err);
    return { success: false, error: 'Could not update task' };
  }
}

export async function publishTaskAction(taskId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await publishTask(taskId, user.id);
    updateTag('tasks');
    revalidatePath('/dashboard');
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath('/tasks');
    return { success: true };
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') return { success: false, error: 'Task not found' };
    if (err?.message === 'NOT_DRAFT') {
      return { success: false, error: 'Task is not a draft' };
    }
    console.error('publishTaskAction error:', err);
    return { success: false, error: 'Could not publish task' };
  }
}

export async function cancelTaskAction(taskId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await cancelTask(taskId, user.id);
    updateTag('tasks');
    revalidatePath('/dashboard');
    revalidatePath(`/tasks/${taskId}`);
    return { success: true };
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') return { success: false, error: 'Task not found' };
    if (err?.message === 'NOT_CANCELLABLE') {
      return { success: false, error: 'This task cannot be cancelled' };
    }
    console.error('cancelTaskAction error:', err);
    return { success: false, error: 'Could not cancel task' };
  }
}

export async function deleteDraftAction(taskId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await deleteDraft(taskId, user.id);
    updateTag('tasks');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (err: any) {
    if (err?.message === 'NOT_FOUND') return { success: false, error: 'Task not found' };
    if (err?.message === 'NOT_DRAFT') {
      return { success: false, error: 'Only drafts can be deleted' };
    }
    console.error('deleteDraftAction error:', err);
    return { success: false, error: 'Could not delete task' };
  }
}

export async function attachTaskImageAction(
  taskId: string,
  url: string,
  publicId: string
): Promise<ActionResult<{ imageId: string }>> {
  try {
    const user = await requireUser();
    const task = await getTaskForOwner(taskId, user.id);
    if (!task) return { success: false, error: 'Task not found' };
    const [image] = await db
      .insert(taskImages)
      .values({ taskId, url, publicId, sortOrder: 0 })
      .returning();
    revalidatePath(`/tasks/${taskId}`);
    return { success: true, data: { imageId: image.id } };
  } catch (err) {
    console.error('attachTaskImageAction error:', err);
    return { success: false, error: 'Could not attach image' };
  }
}

export async function removeTaskImageAction(
  imageId: string,
  taskId: string
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const task = await getTaskForOwner(taskId, user.id);
    if (!task) return { success: false, error: 'Task not found' };
    await db
      .delete(taskImages)
      .where(and(eq(taskImages.id, imageId), eq(taskImages.taskId, taskId)));
    revalidatePath(`/tasks/${taskId}`);
    return { success: true };
  } catch (err) {
    console.error('removeTaskImageAction error:', err);
    return { success: false, error: 'Could not remove image' };
  }
}
