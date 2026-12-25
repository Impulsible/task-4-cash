'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth/session';
import {
  createBookingFromApplication,
  cancelBooking,
} from './service';

export async function acceptApplicationAction(
  applicationIdOrInput:
    | string
    | {
        applicationId: string;
        agreedScope?: string | null;
        scheduledDate?: string | Date | null;
      },
  agreedScopeParam?: string | null,
  scheduledDateParam?: string | Date | null
) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'You must be signed in to accept a quote.' };
  }

  const applicationId =
    typeof applicationIdOrInput === 'string'
      ? applicationIdOrInput
      : applicationIdOrInput.applicationId;

  const agreedScope =
    typeof applicationIdOrInput === 'object'
      ? applicationIdOrInput.agreedScope
      : agreedScopeParam;

  const scheduledDate =
    typeof applicationIdOrInput === 'object'
      ? applicationIdOrInput.scheduledDate
      : scheduledDateParam;

  try {
    const booking = await createBookingFromApplication(
      applicationId,
      scheduledDate,
      agreedScope
    );

    revalidatePath(`/tasks/${booking.taskId}`);
    revalidatePath('/dashboard');
    revalidatePath('/tasker/dashboard');
    revalidatePath(`/bookings/${booking.id}`);

    return { success: true, booking };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to accept application and create booking',
    };
  }
}

export const createBookingAction = acceptApplicationAction;

export async function cancelBookingAction(bookingId: string, reason?: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: 'You must be signed in to cancel a booking.' };
  }

  try {
    const booking = await cancelBooking(bookingId, user.id, reason);

    revalidatePath(`/bookings/${bookingId}`);
    revalidatePath('/dashboard');
    revalidatePath('/tasker/dashboard');

    return { success: true, booking };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel booking',
    };
  }
}