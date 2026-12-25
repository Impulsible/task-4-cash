'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth/session';
import {
  createApplication,
  withdrawApplication,
} from './service';

export async function applyToTaskAction(
  inputOrFormData:
    | {
        taskId: string;
        proposedPrice: number | string;
        estimatedDuration?: string | null;
        proposal?: string | null;
        message?: string | null;
        currency?: string | null;
      }
    | FormData
) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'You must be signed in to submit an application.' };
  }

  let taskId: string;
  let proposedPrice: number;
  let estimatedDuration: string | null = null;
  let proposal: string | null = null;
  let currency: string = 'NGN';

  if (inputOrFormData instanceof FormData) {
    taskId = String(inputOrFormData.get('taskId') ?? '');
    proposedPrice = Number(
      inputOrFormData.get('proposedPrice') ?? inputOrFormData.get('price') ?? 0
    );
    estimatedDuration = inputOrFormData.get('estimatedDuration')
      ? String(inputOrFormData.get('estimatedDuration'))
      : null;
    proposal = inputOrFormData.get('proposal')
      ? String(inputOrFormData.get('proposal'))
      : inputOrFormData.get('message')
      ? String(inputOrFormData.get('message'))
      : '';
    currency = String(inputOrFormData.get('currency') ?? 'NGN');
  } else {
    taskId = inputOrFormData.taskId;
    proposedPrice = Number(inputOrFormData.proposedPrice);
    estimatedDuration = inputOrFormData.estimatedDuration ?? null;
    proposal = inputOrFormData.proposal ?? inputOrFormData.message ?? '';
    currency = inputOrFormData.currency ?? 'NGN';
  }

  if (!taskId) {
    return { success: false, error: 'Task ID is required' };
  }

  if (!proposedPrice || isNaN(proposedPrice) || proposedPrice <= 0) {
    return { success: false, error: 'Please enter a valid price' };
  }

  try {
    const application = await createApplication({
      taskId,
      taskerId: user.id,
      proposedPrice,
      estimatedDuration,
      proposal,
      currency,
    });

    revalidatePath(`/tasks/${taskId}`);
    revalidatePath('/tasker/dashboard');
    revalidatePath('/my-applications');

    return { success: true, application };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to submit application',
    };
  }
}

export const submitApplicationAction = applyToTaskAction;

export async function withdrawApplicationAction(applicationId: string, taskId?: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'You must be signed in to withdraw an application.' };
  }

  try {
    const updated = await withdrawApplication(applicationId, user.id);

    if (taskId) {
      revalidatePath(`/tasks/${taskId}`);
    }
    revalidatePath('/tasker/dashboard');
    revalidatePath('/my-applications');

    return { success: true, application: updated };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to withdraw application',
    };
  }
}