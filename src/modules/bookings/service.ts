import { db } from "@/db";
import {
  bookings,
  bookingEvents,
  tasks,
  applications,
  users,
  taskerProfiles,
} from "@/db/schema";
import { eq, and, ne, desc } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

const customerUser = alias(users, "customerUser");
const taskerUser = alias(users, "taskerUser");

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
  customerIdParam?: string,
) {
  const applicationId =
    typeof applicationIdOrInput === "string"
      ? applicationIdOrInput
      : applicationIdOrInput.applicationId;

  const scheduledDate =
    typeof applicationIdOrInput === "object"
      ? applicationIdOrInput.scheduledDate
      : scheduledDateParam;

  const customAgreedScope =
    typeof applicationIdOrInput === "object"
      ? applicationIdOrInput.agreedScope
      : agreedScopeParam;

  return await db.transaction(async (tx) => {
    // 1. Fetch Application
    const [application] = await tx
      .select()
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!application) {
      throw new Error("Application quote not found");
    }

    // 2. Fetch Task
    const [task] = await tx
      .select()
      .from(tasks)
      .where(eq(tasks.id, application.taskId))
      .limit(1);

    if (!task) {
      throw new Error("Associated task not found");
    }

    if (customerIdParam && task.customerId !== customerIdParam) {
      throw new Error("Unauthorized: You are not the owner of this task");
    }

    const scope =
      customAgreedScope?.trim() ||
      application.proposal?.trim() ||
      task.description ||
      task.title ||
      "Agreed task scope between customer and tasker";

    const parsedScheduledDate = scheduledDate
      ? new Date(scheduledDate)
      : task.dueDate
        ? new Date(task.dueDate)
        : null;

    // 3. Create Booking Record
    const [booking] = await tx
      .insert(bookings)
      .values({
        taskId: task.id,
        applicationId: application.id,
        taskerId: application.taskerId,
        customerId: task.customerId,
        agreedPrice: Math.round(Number(application.proposedPrice)),
        agreedScope: scope,
        currency: application.currency ?? "NGN",
        scheduledDate: parsedScheduledDate,
        status: "awaiting_payment",
      })
      .returning();

    // 4. Mark accepted quote as 'accepted'
    await tx
      .update(applications)
      .set({
        status: "accepted",
        updatedAt: new Date(),
      })
      .where(eq(applications.id, applicationId));

    // 5. Auto-reject other competing quotes for this task
    await tx
      .update(applications)
      .set({
        status: "rejected",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(applications.taskId, task.id),
          ne(applications.id, applicationId),
          eq(applications.status, "pending"),
        ),
      );

    // 6. Assign tasker & update Task status
    await tx
      .update(tasks)
      .set({
        status: "assigned",
        assignedToId: application.taskerId,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, task.id));

    // 7. Record Audit Event in bookingEvents
    await tx.insert(bookingEvents).values({
      bookingId: booking.id,
      actorId: task.customerId,
      eventType: "booking.created",
      description: `Tasker hired. Escrow payment of ${booking.currency} ${booking.agreedPrice} awaiting deposit.`,
      metadata: {
        applicationId: application.id,
        agreedPrice: booking.agreedPrice,
      },
    });

    return booking;
  });
}

export async function cancelBooking(
  bookingId: string,
  userId: string,
  reason?: string,
) {
  return await db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.customerId !== userId && booking.taskerId !== userId) {
      throw new Error("You are not authorized to cancel this booking");
    }

    if (["completed", "cancelled"].includes(booking.status)) {
      throw new Error(`Cannot cancel a booking with status: ${booking.status}`);
    }

    const cancelReasonText = reason?.trim() || "Cancelled by user";

    const [updatedBooking] = await tx
      .update(bookings)
      .set({
        status: "cancelled",
        cancelledAt: new Date(),
        cancellationReason: cancelReasonText,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    if (booking.taskId) {
      await tx
        .update(tasks)
        .set({
          status: "open",
          assignedToId: null,
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, booking.taskId));
    }

    await tx.insert(bookingEvents).values({
      bookingId: booking.id,
      actorId: userId,
      eventType: "booking.cancelled",
      description: `Booking cancelled: ${cancelReasonText}`,
      metadata: { reason: cancelReasonText },
    });

    return updatedBooking;
  });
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
      completedAt: bookings.completedAt,
      cancelledAt: bookings.cancelledAt,
      cancellationReason: bookings.cancellationReason,
      taskTitle: tasks.title,
      taskDescription: tasks.description,
      customerName: customerUser.name,
      customerImage: customerUser.image,
      customerPhone: customerUser.phone,
      taskerName: taskerUser.name,
      taskerImage: taskerUser.image,
      taskerPhone: taskerUser.phone,
    })
    .from(bookings)
    .leftJoin(tasks, eq(bookings.taskId, tasks.id))
    .leftJoin(customerUser, eq(bookings.customerId, customerUser.id))
    .leftJoin(taskerUser, eq(bookings.taskerId, taskerUser.id))
    .where(eq(bookings.id, id))
    .limit(1);

  if (!row) return null;

  // Query actual tasker verification status from DB
  const [taskerProfile] = await db
    .select({
      headline: taskerProfiles.headline,
      isVerified: taskerProfiles.isVerified,
    })
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, row.taskerId))
    .limit(1);

  // Query dual-confirmation events
  const events = await db
    .select({
      eventType: bookingEvents.eventType,
    })
    .from(bookingEvents)
    .where(eq(bookingEvents.bookingId, id));

  const hasTaskerConfirmed =
    row.status === "completed" ||
    events.some(
      (e) =>
        e.eventType === "work.tasker_confirmed" ||
        e.eventType === "booking.tasker_marked_completed",
    );

  const hasClientConfirmed =
    row.status === "completed" ||
    events.some(
      (e) =>
        e.eventType === "work.client_confirmed" ||
        e.eventType === "booking.client_confirmed" ||
        e.eventType === "booking.payout_released",
    );

  return {
    ...row,
    hasTaskerConfirmed,
    hasClientConfirmed,
    customer: {
      name: row.customerName,
      image: row.customerImage,
      phone: row.customerPhone,
    },
    tasker: {
      name: row.taskerName,
      image: row.taskerImage,
      phone: row.taskerPhone,
      headline: taskerProfile?.headline || null,
      isVerified: Boolean(taskerProfile?.isVerified),
    },
  };
}

export async function getUserBookings(
  userId: string,
  role: "customer" | "tasker",
) {
  const filter =
    role === "customer"
      ? eq(bookings.customerId, userId)
      : eq(bookings.taskerId, userId);

  return db
    .select()
    .from(bookings)
    .where(filter)
    .orderBy(desc(bookings.createdAt));
}