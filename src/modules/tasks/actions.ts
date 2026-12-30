// src/modules/tasks/actions.ts
'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { getCurrentUser } from '@/lib/auth/session';
import { createTaskSchema, updateTaskSchema } from './schemas';
import {
  createTask,
  updateTask,
  publishTask,
  cancelTask,
  deleteTask,
  deleteDraft,
} from './service';
import { validatePreEscrowContent } from '@/lib/security/anti-circumvention';

export async function createTaskAction(prevState: unknown, formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: 'You must be signed in to post a task.' };
    }

    const rawData: Record<string, unknown> = {};
    formData.forEach((value, key) => {
      rawData[key] = value;
    });

    // 🛡️ ANTI-CIRCUMVENTION: Prevent phone/WhatsApp/email in task posts
    const title = typeof rawData.title === 'string' ? rawData.title : '';
    const description = typeof rawData.description === 'string' ? rawData.description : '';
    const location = typeof rawData.location === 'string' ? rawData.location : '';

    const contentCheck = validatePreEscrowContent(title, description, location);
    if (!contentCheck.isClean) {
      return {
        success: false,
        error: contentCheck.errorMessage,
      };
    }

    // Parse image URLs if supplied
    const rawMedia = rawData.mediaUrls;
    if (typeof rawMedia === 'string' && rawMedia.trim().length > 0) {
      try {
        rawData.mediaUrls = JSON.parse(rawMedia);
      } catch {
        rawData.mediaUrls = rawMedia
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);
      }
    }

    const parsed = createTaskSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid task input.',
      };
    }

    const newTask = await createTask(user.id, parsed.data);

    revalidatePath('/tasks');
    revalidatePath('/my-tasks');
    try {
      updateTag('tasks');
    } catch {}

    return { success: true, taskId: newTask.id };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create task.',
    };
  }
}

export async function updateTaskAction(taskId: string, prevState: unknown, formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: 'You must be signed in to update this task.' };
    }

    const rawData: Record<string, unknown> = {};
    formData.forEach((value, key) => {
      rawData[key] = value;
    });

    // 🛡️ ANTI-CIRCUMVENTION: Prevent phone/WhatsApp/email in task updates
    const title = typeof rawData.title === 'string' ? rawData.title : '';
    const description = typeof rawData.description === 'string' ? rawData.description : '';
    const location = typeof rawData.location === 'string' ? rawData.location : '';

    const contentCheck = validatePreEscrowContent(title, description, location);
    if (!contentCheck.isClean) {
      return {
        success: false,
        error: contentCheck.errorMessage,
      };
    }

    const rawMedia = rawData.mediaUrls;
    if (typeof rawMedia === 'string' && rawMedia.trim().length > 0) {
      try {
        rawData.mediaUrls = JSON.parse(rawMedia);
      } catch {
        rawData.mediaUrls = rawMedia
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);
      }
    }

    const parsed = updateTaskSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid update data.',
      };
    }

    const updated = await updateTask(taskId, user.id, parsed.data);

    revalidatePath('/tasks');
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath('/my-tasks');
    revalidatePath(`/my-tasks/${taskId}`);
    try {
      updateTag('tasks');
      updateTag(`task-${taskId}`);
    } catch {}

    return { success: true, taskId: updated.id };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update task.',
    };
  }
}

export async function publishTaskAction(taskId: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: 'You must be signed in to publish this task.' };
    }

    await publishTask(taskId, user.id);

    revalidatePath('/tasks');
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath('/my-tasks');
    revalidatePath(`/my-tasks/${taskId}`);
    try {
      updateTag('tasks');
      updateTag(`task-${taskId}`);
    } catch {}

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to publish task.',
    };
  }
}

export async function cancelTaskAction(taskId: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: 'You must be signed in to cancel this task.' };
    }

    await cancelTask(taskId, user.id);

    revalidatePath('/tasks');
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath('/my-tasks');
    revalidatePath(`/my-tasks/${taskId}`);
    try {
      updateTag('tasks');
      updateTag(`task-${taskId}`);
    } catch {}

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel task.',
    };
  }
}

export async function deleteTaskAction(taskId: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: 'You must be signed in to delete this task.' };
    }

    await deleteTask(taskId, user.id);

    revalidatePath('/tasks');
    revalidatePath('/my-tasks');
    try {
      updateTag('tasks');
    } catch {}

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete task.',
    };
  }
}

export async function deleteDraftAction(taskId: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: 'You must be signed in to delete this draft.' };
    }

    await deleteDraft(taskId, user.id);

    revalidatePath('/tasks');
    revalidatePath('/my-tasks');
    try {
      updateTag('tasks');
    } catch {}

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete draft.',
    };
  }
}