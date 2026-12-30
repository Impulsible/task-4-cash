// src/modules/bookings/actions.ts
"use server";

import { db } from "@/db";
import {
  bookings,
  bookingEvents,
  tasks,
  applications,
  notifications,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { eq, and, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { rejectApplicationAction as rejectAppAction } from "@/modules/applications/actions";
import { validatePreEscrowContent } from "@/lib/security/anti-circumvention";
import { recordEscrowSettlement } from "@/modules/ledger/service";

export const rejectApplicationAction = rejectAppAction;

export interface AcceptApplicationInput {
  applicationId: string;
  agreedScope?: string | null;
  scheduledDate?: string | Date | null;
}

interface ResolvedAuthUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
}

interface AuthUserRecord {
  id?: string | number;
  sub?: string | number;
  userId?: string | number;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
  [key: string]: unknown;
}

async function resolveAuthUser(): Promise<ResolvedAuthUser | null> {
  try {
    const user = await getCurrentUser();
    if (user?.id) {
      return {
        id: String(user.id),
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
      };
    }
  } catch (err) {
    console.warn("[AUTH_SESSION_FALLBACK_ATTEMPT]:", err);
  }

  try {
    const session = await auth();
    if (session && session.user) {
      const u = session.user as unknown as AuthUserRecord;
      const resolvedId = u.id || u.sub || u.userId;
      if (resolvedId) {
        return {
          id: String(resolvedId),
          name: typeof u.name === "string" ? u.name : null,
          email: typeof u.email === "string" ? u.email : null,
          image: typeof u.image === "string" ? u.image : null,
          role: typeof u.role === "string" ? u.role : null,
        };
      }
    }
  } catch (err) {
    console.warn("[AUTH_HANDLER_FALLBACK_ATTEMPT]:", err);
  }

  return null;
}

/**
 * 1. Accept a Tasker's Quote and Initialize Escrow Booking
 */
export async function acceptApplicationAction(
  input: AcceptApplicationInput | string | FormData | unknown,
): Promise<{
  success: boolean;
  bookingId?: string;
  taskId?: string;
  redirectUrl?: string;
  error?: string;
}> {
  try {
    const user = await resolveAuthUser();

    if (!user || !user.id) {
      return {
        success: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    const userId = user.id;

    let applicationId = "";
    let agreedScope: string | null = null;
    let scheduledDate: Date | null = null;

    if (typeof input === "string") {
      applicationId = input.trim();
    } else if (input instanceof FormData) {
      applicationId = String(
        input.get("applicationId") ||
          input.get("application_id") ||
          input.get("id") ||
          "",
      ).trim();
      agreedScope = input.get("agreedScope")
        ? String(input.get("agreedScope"))
        : null;
      scheduledDate = input.get("scheduledDate")
        ? new Date(String(input.get("scheduledDate")))
        : null;
    } else if (typeof input === "object" && input !== null) {
      const obj = input as Record<string, unknown>;
      applicationId = String(
        obj.applicationId || obj.application_id || obj.id || "",
      ).trim();
      agreedScope =
        typeof obj.agreedScope === "string" ? obj.agreedScope : null;
      scheduledDate = obj.scheduledDate
        ? new Date(String(obj.scheduledDate))
        : null;
    }

    if (!applicationId) {
      return { success: false, error: "Application ID is required." };
    }

    if (agreedScope) {
      const scopeCheck = validatePreEscrowContent(agreedScope);
      if (!scopeCheck.isValid || !scopeCheck.isClean) {
        return {
          success: false,
          error:
            scopeCheck.error ||
            scopeCheck.errorMessage ||
            "Agreed scope cannot contain direct contact details or external payment methods.",
        };
      }
    }

    const [appRecord] = await db
      .select({
        id: applications.id,
        taskId: applications.taskId,
        taskerId: applications.taskerId,
        proposedPrice: applications.proposedPrice,
        currency: applications.currency,
        proposal: applications.proposal,
        status: applications.status,
        taskTitle: tasks.title,
        taskCustomerId: tasks.customerId,
        taskDueDate: tasks.dueDate,
        taskStatus: tasks.status,
      })
      .from(applications)
      .innerJoin(tasks, eq(applications.taskId, tasks.id))
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!appRecord) {
      return {
        success: false,
        error: "Quote not found or has been withdrawn.",
      };
    }

    if (appRecord.taskCustomerId !== userId) {
      return {
        success: false,
        error:
          "Forbidden. You can only accept quotes for tasks posted by your account.",
      };
    }

    if (appRecord.status === "accepted") {
      return {
        success: false,
        error: "This quote has already been accepted.",
      };
    }

    const otherApplicants = await db
      .select({
        id: applications.id,
        taskerId: applications.taskerId,
      })
      .from(applications)
      .where(
        and(
          eq(applications.taskId, appRecord.taskId),
          ne(applications.id, applicationId),
          eq(applications.status, "pending"),
        ),
      );

    const bookingScheduledDate =
      scheduledDate || appRecord.taskDueDate || new Date();
    const finalScope =
      agreedScope || appRecord.proposal || "Standard service delivery";
    const formattedPrice = Math.round(Number(appRecord.proposedPrice ?? 0));

    const createdBooking = await db.transaction(async (tx) => {
      // 1. Mark accepted quote
      await tx
        .update(applications)
        .set({
          status: "accepted",
          updatedAt: new Date(),
        })
        .where(eq(applications.id, applicationId));

      // 2. Reject other competing quotes
      await tx
        .update(applications)
        .set({
          status: "rejected",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(applications.taskId, appRecord.taskId),
            ne(applications.id, applicationId),
            eq(applications.status, "pending"),
          ),
        );

      // 3. Create Escrow Booking record
      const [newBooking] = await tx
        .insert(bookings)
        .values({
          taskId: appRecord.taskId,
          applicationId: appRecord.id,
          customerId: userId,
          taskerId: appRecord.taskerId,
          agreedPrice: formattedPrice,
          currency: appRecord.currency || "NGN",
          status: "awaiting_payment",
          agreedScope: finalScope,
          scheduledDate: bookingScheduledDate,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      // 4. Update Task with assigned tasker & agreed price
      await tx
        .update(tasks)
        .set({
          assignedToId: appRecord.taskerId,
          status: "assigned",
          agreedPrice: formattedPrice,
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, appRecord.taskId));

      // 5. Log audit event
      try {
        await tx.insert(bookingEvents).values({
          bookingId: newBooking.id,
          actorId: userId,
          eventType: "booking.created",
          description: `Tasker hired. Escrow payment of ${newBooking.currency} ${formattedPrice.toLocaleString()} awaiting deposit.`,
          metadata: {
            applicationId: appRecord.id,
            price: formattedPrice,
            scheduledDate: bookingScheduledDate,
          },
          createdAt: new Date(),
        });
      } catch (logErr) {
        console.warn("Booking event log skipped:", logErr);
      }

      return newBooking;
    });

    // Notify Hired Tasker & Unselected Applicants
    try {
      await db.insert(notifications).values({
        userId: appRecord.taskerId,
        title: "Congratulations! You have been hired 🎉",
        body: `Your quote for "${appRecord.taskTitle}" was accepted. The client is now funding escrow.`,
        type: "quote",
        data: {
          entityId: createdBooking.id,
          link: `/bookings/${createdBooking.id}`,
          taskId: appRecord.taskId,
        },
        isRead: false,
        createdAt: new Date(),
      });

      if (otherApplicants.length > 0) {
        const rejectionNotifications = otherApplicants.map((applicant) => ({
          userId: applicant.taskerId,
          title: "Task Update",
          body: `Another tasker was selected for "${appRecord.taskTitle}". Keep exploring other open tasks!`,
          type: "quote_rejected",
          data: {
            entityId: appRecord.taskId,
            link: "/tasks",
            taskId: appRecord.taskId,
          },
          isRead: false,
          createdAt: new Date(),
        }));

        await db.insert(notifications).values(rejectionNotifications);
      }
    } catch (notifErr) {
      console.warn("Notification insert skipped:", notifErr);
    }

    revalidatePath(`/my-tasks/${appRecord.taskId}`);
    revalidatePath(`/bookings/${createdBooking.id}`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      bookingId: createdBooking.id,
      taskId: appRecord.taskId,
      redirectUrl: `/checkout/escrow?bookingId=${createdBooking.id}`,
    };
  } catch (err: unknown) {
    console.error("Error accepting application:", err);
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to accept quote. Please try again.",
    };
  }
}

/**
 * 🛡️ 2. DUAL CONFIRMATION & ESCROW SETTLEMENT ENGINE
 * Both Tasker and Client must indicate work is done.
 * When the second party confirms, the 90/10 double-entry ledger settlement executes automatically.
 */
export async function confirmWorkDoneAction(
  bookingId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await resolveAuthUser();
    if (!user || !user.id) {
      return { success: false, error: "Unauthorized session" };
    }

    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!booking) return { success: false, error: "Booking not found" };

    const isClient = booking.customerId === user.id;
    const isTasker = booking.taskerId === user.id;

    if (!isClient && !isTasker) {
      return {
        success: false,
        error: "You are not a participant in this booking.",
      };
    }

    if (booking.status === "completed") {
      return { success: true };
    }

    if (booking.status === "cancelled") {
      return {
        success: false,
        error: "Cannot confirm completion on a cancelled booking.",
      };
    }

    if (booking.status === "awaiting_payment") {
      return {
        success: false,
        error: "Escrow must be funded before completing work.",
      };
    }

    // 1. Fetch current confirmation events
    const existingEvents = await db
      .select({ eventType: bookingEvents.eventType })
      .from(bookingEvents)
      .where(eq(bookingEvents.bookingId, bookingId));

    let hasTaskerConfirmed = existingEvents.some(
      (e) =>
        e.eventType === "work.tasker_confirmed" ||
        e.eventType === "booking.tasker_marked_completed",
    );

    let hasClientConfirmed = existingEvents.some(
      (e) =>
        e.eventType === "work.client_confirmed" ||
        e.eventType === "booking.client_confirmed" ||
        e.eventType === "booking.payout_released",
    );

    // 2. Process Tasker Confirmation
    if (isTasker) {
      if (!hasTaskerConfirmed) {
        await db.insert(bookingEvents).values({
          bookingId,
          actorId: user.id,
          eventType: "work.tasker_confirmed",
          description:
            "Tasker confirmed work is finished. Awaiting client inspection.",
          createdAt: new Date(),
        });
        hasTaskerConfirmed = true;

        // Notify client
        await db.insert(notifications).values({
          userId: booking.customerId,
          title: "Job Finished — Please Inspect",
          body: "Your tasker has marked this task as complete. Please inspect their work and approve payout release.",
          type: "booking",
          data: {
            entityId: booking.id,
            link: `/bookings/${booking.id}`,
            taskId: booking.taskId,
          },
          isRead: false,
          createdAt: new Date(),
        });
      }
    }

    // 3. Process Client Confirmation
    if (isClient) {
      if (!hasClientConfirmed) {
        await db.insert(bookingEvents).values({
          bookingId,
          actorId: user.id,
          eventType: "work.client_confirmed",
          description: "Client approved task completion and authorized payout release.",
          createdAt: new Date(),
        });
        hasClientConfirmed = true;

        // Notify tasker
        await db.insert(notifications).values({
          userId: booking.taskerId,
          title: "Client Approved Task Completion 👍",
          body: "The client has inspected and approved your work.",
          type: "booking",
          data: {
            entityId: booking.id,
            link: `/bookings/${booking.id}`,
            taskId: booking.taskId,
          },
          isRead: false,
          createdAt: new Date(),
        });
      }
    }

    // 4. If BOTH have confirmed -> Trigger Double-Entry Escrow Settlement (90% Tasker / 10% Platform)
    if (hasTaskerConfirmed && hasClientConfirmed) {
      await recordEscrowSettlement(bookingId);
    }

    revalidatePath(`/bookings/${bookingId}`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to confirm work completion",
    };
  }
}

/**
 * Tasker marks the job as finished (triggers dual confirmation).
 */
export async function markTaskCompleteAction(
  bookingId: string,
): Promise<{ success: boolean; error?: string }> {
  return confirmWorkDoneAction(bookingId);
}

/**
 * Client releases Escrow payout / approves completion (triggers dual confirmation).
 */
export async function releaseEscrowPayoutAction(
  bookingId: string,
): Promise<{ success: boolean; error?: string }> {
  return confirmWorkDoneAction(bookingId);
}

/**
 * 3. Cancel Booking Action
 */
export async function cancelBookingAction(
  bookingId: string,
  reason?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!bookingId) {
      return { success: false, error: "Booking ID is required." };
    }

    const user = await resolveAuthUser();

    if (!user || !user.id) {
      return {
        success: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    const userId = user.id;

    const [bookingRecord] = await db
      .select({
        id: bookings.id,
        taskId: bookings.taskId,
        customerId: bookings.customerId,
        taskerId: bookings.taskerId,
        status: bookings.status,
        taskTitle: tasks.title,
      })
      .from(bookings)
      .innerJoin(tasks, eq(bookings.taskId, tasks.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      return { success: false, error: "Booking not found." };
    }

    const isClient = bookingRecord.customerId === userId;
    const isTasker = bookingRecord.taskerId === userId;

    if (!isClient && !isTasker) {
      return {
        success: false,
        error: "Forbidden. You are not a participant in this booking.",
      };
    }

    if (bookingRecord.status === "completed") {
      return {
        success: false,
        error: "Completed bookings cannot be cancelled.",
      };
    }

    if (bookingRecord.status === "cancelled") {
      return {
        success: false,
        error: "This booking has already been cancelled.",
      };
    }

    const cancelReasonText = reason?.trim() || "Cancelled by user";
    const counterpartId = isClient
      ? bookingRecord.taskerId
      : bookingRecord.customerId;

    await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({
          status: "cancelled",
          cancellationReason: cancelReasonText,
          cancelledAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId));

      await tx
        .update(tasks)
        .set({
          status: "open",
          assignedToId: null,
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, bookingRecord.taskId));

      await tx
        .update(applications)
        .set({
          status: "withdrawn",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(applications.taskId, bookingRecord.taskId),
            eq(applications.taskerId, bookingRecord.taskerId),
          ),
        );

      try {
        await tx.insert(bookingEvents).values({
          bookingId: bookingRecord.id,
          actorId: userId,
          eventType: "booking.cancelled",
          description: `Booking cancelled: ${cancelReasonText}`,
          metadata: {
            reason: cancelReasonText,
            cancelledByRole: isClient ? "client" : "tasker",
          },
          createdAt: new Date(),
        });
      } catch (logErr) {
        console.warn("Booking cancellation event log skipped:", logErr);
      }
    });

    if (counterpartId) {
      try {
        const notifTitle = isClient
          ? "Booking Cancelled by Client"
          : "Booking Cancelled by Tasker";
        const notifMessage = `Booking for "${bookingRecord.taskTitle}" has been cancelled. Reason: ${cancelReasonText}`;

        await db.insert(notifications).values({
          userId: counterpartId,
          title: notifTitle,
          body: notifMessage,
          type: "task",
          data: {
            entityId: bookingRecord.taskId,
            link: `/my-tasks/${bookingRecord.taskId}`,
          },
          isRead: false,
          createdAt: new Date(),
        });
      } catch (notifErr) {
        console.warn("Cancellation notification skipped:", notifErr);
      }
    }

    revalidatePath(`/bookings/${bookingId}`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return { success: true };
  } catch (err: unknown) {
    console.error("Error cancelling booking:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to cancel booking.",
    };
  }
}

export const hireTaskerAction = acceptApplicationAction;
export const acceptQuoteAction = acceptApplicationAction;