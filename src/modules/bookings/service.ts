/* eslint-disable @typescript-eslint/no-unused-vars */
import { db } from '@/db';
import { bookings, tasks, applications, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

const customerUser = alias(users, 'customerUser');
const taskerUser = alias(users, 'taskerUser');

export interface CreateBookingInput {
  taskId?: string;
  applicationId: string;
  taskerId?: string;
  customerId?: string;
  agreedPrice?: number;
  currency?: string;
  scheduledDate?: string | Date | null;
  agreedScope?: string | null;
}

export async function createBookingFromApplication(
  applicationIdOrInput: string | CreateBookingInput,
  scheduledDateParam?: string | Date | null,
  agreedScopeParam?: string | null,
  fallbackDateParam?: string | Date | null
) {
  const applicationId =
    typeof applicationIdOrInput === 'string'
      ? applicationIdOrInput
      : applicationIdOrInput.applicationId;

  const scheduledDate =
    typeof applicationIdOrInput === 'object'
      ? applicationIdOrInput.scheduledDate
      : scheduledDateParam ?? fallbackDateParam ?? null;

  const customAgreedScope =
    typeof applicationIdOrInput === 'object'
      ? applicationIdOrInput.agreedScope
      : agreedScopeParam ?? null;

  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);

  if (!application) {
    throw new Error('Application not found');
  }

  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, application.taskId))
    .limit(1);

  if (!task) {
    throw new Error('Task not found');
  }

  const scope =
    customAgreedScope ||
    application.proposal ||
    task.description ||
    task.title ||
    'Agreed task scope between customer and artisan';

  const [booking] = await db
    .insert(bookings)
    .values({
      taskId: task.id,
      applicationId: application.id,
      taskerId: application.taskerId,
      customerId: task.customerId,
      agreedPrice: application.proposedPrice,
      agreedScope: scope,
      currency: application.currency ?? 'NGN',
      scheduledDate: scheduledDate
        ? new Date(scheduledDate)
        : task.dueDate
        ? new Date(task.dueDate)
        : null,
      status: 'awaiting_payment',
    })
    .returning();

  await db
    .update(applications)
    .set({ status: 'accepted' })
    .where(eq(applications.id, applicationId));

  await db
    .update(tasks)
    .set({ status: 'assigned' })
    .where(eq(tasks.id, task.id));

  return booking;
}

export async function cancelBooking(bookingId: string, userId: string, _reason?: string) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error('Booking not found');
  }

  if (booking.customerId !== userId && booking.taskerId !== userId) {
    throw new Error('You are not authorized to cancel this booking');
  }

  if (['completed', 'cancelled', 'disputed'].includes(booking.status)) {
    throw new Error(`Cannot cancel a booking with status: ${booking.status}`);
  }

  const [updatedBooking] = await db
    .update(bookings)
    .set({
      status: 'cancelled',
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, bookingId))
    .returning();

  // Return task back to open status so customer can re-hire
  if (booking.taskId) {
    await db
      .update(tasks)
      .set({
        status: 'open',
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, booking.taskId));
  }

  return updatedBooking;
}

export async function getBookingById(id: string) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, id))
    .limit(1);

  return booking ?? null;
}

export async function getBookingDetail(id: string) {
  const [row] = await db
    .select({
      id: bookings.id,
      taskId: bookings.taskId,
      applicationId: bookings.applicationId,
      customerId: bookings.customerId,
      taskerId: bookings.taskerId,
      agreedPrice: bookings.agreedPrice,
      currency: bookings.currency,
      status: bookings.status,
      agreedScope: bookings.agreedScope,
      scheduledDate: bookings.scheduledDate,
      createdAt: bookings.createdAt,
      updatedAt: bookings.updatedAt,
      taskTitle: tasks.title,
      taskDescription: tasks.description,
      customerName: customerUser.name,
      taskerName: taskerUser.name,
    })
    .from(bookings)
    .leftJoin(tasks, eq(bookings.taskId, tasks.id))
    .leftJoin(customerUser, eq(bookings.customerId, customerUser.id))
    .leftJoin(taskerUser, eq(bookings.taskerId, taskerUser.id))
    .where(eq(bookings.id, id))
    .limit(1);

  if (!row) return null;

  return {
    ...row,
    tasker: {
      name: row.taskerName,
    },
  };
}

export async function getUserBookings(userId: string, role: 'customer' | 'tasker') {
  const filter =
    role === 'customer'
      ? eq(bookings.customerId, userId)
      : eq(bookings.taskerId, userId);

  return db.select().from(bookings).where(filter);
}