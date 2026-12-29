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

// Re-export rejectApplicationAction for backward compatibility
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
  [key: string]: unknown;
}

/**
 * Resilient helper to resolve the authenticated user ID across
 * both session cookie decoders and Auth.js handlers with strict null checks.
 */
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
      const u = session.user as AuthUserRecord;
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
 * Server action to accept a Tasker's quote/application.
 * Creates an 'awaiting_payment' booking, marks application 'accepted',
 * auto-rejects other pending bids, and transitions task to 'assigned'.
 */
export async function acceptApplicationAction(
  input: AcceptApplicationInput | string | FormData | unknown,
): Promise<{
  success: boolean;
  bookingId?: string;
  taskId?: string;
  error?: string;
}> {
  try {
    // 1. Resolve User Session
    const user = await resolveAuthUser();

    if (!user || !user.id) {
      return {
        success: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    const userId = user.id;

    // 2. Parse Input Parameters (Handles string, object, or FormData)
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

    // 3. Fetch application and task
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

    // Ownership check: Verify caller is the client who posted the task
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

    const bookingScheduledDate =
      scheduledDate || appRecord.taskDueDate || new Date();
    const finalScope =
      agreedScope || appRecord.proposal || "Standard service delivery";

    // Booking and application prices are stored as integer minor/whole units.
    const formattedPrice = appRecord.proposedPrice ?? 0;

    // 4. Atomic database transaction for core booking & task state
    const createdBooking = await db.transaction(async (tx) => {
      // a. Mark accepted application
      await tx
        .update(applications)
        .set({
          status: "accepted",
          updatedAt: new Date(),
        })
        .where(eq(applications.id, applicationId));

      // b. Auto-reject competing pending bids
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

      // c. Create new booking awaiting escrow payment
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

      // d. Update task status to assigned, set assignedToId and agreedPrice
      await tx
        .update(tasks)
        .set({
          assignedToId: appRecord.taskerId,
          agreedPrice: formattedPrice,
          status: "assigned",
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, appRecord.taskId));

      // e. Record audit event
      try {
        await tx.insert(bookingEvents).values({
          bookingId: newBooking.id,
          actorId: userId,
          eventType: "booking_created",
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

    // 5. In-app notification for the Tasker with direct link
    try {
      const notifText = `Your quote for "${appRecord.taskTitle}" was accepted. The client is now funding escrow.`;
      await db.insert(notifications).values({
        userId: appRecord.taskerId,
        title: "Congratulations! You have been hired",
        body: notifText,
        type: "quote",
        data: {
          entityId: createdBooking.id,
          link: `/bookings/${createdBooking.id}`,
        },
        isRead: false,
        createdAt: new Date(),
      });
    } catch (notifErr) {
      console.warn("Notification insert skipped:", notifErr);
    }

    // 6. Invalidate caches
    revalidatePath(`/my-tasks/${appRecord.taskId}`);
    revalidatePath(`/my-tasks/${appRecord.taskId}/applicants`);
    revalidatePath(`/tasks/${appRecord.taskId}`);
    revalidatePath(`/bookings/${createdBooking.id}`);
    revalidatePath("/bookings");
    revalidatePath("/my-tasks");
    revalidatePath("/dashboard");

    return {
      success: true,
      bookingId: createdBooking.id,
      taskId: appRecord.taskId,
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
 * Server action to cancel a booking with structured audit reasons.
 * Allowed for the client or assigned tasker.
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

    // 1. Fetch booking record with task details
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

    // 2. Perform transaction to cancel booking, update application and reopen task
    await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({
          status: "cancelled",
          cancellationReason: cancelReasonText,
          cancelledBy: userId,
          cancelledAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId));

      // Reopen task so the client can select another quote or invite new taskers
      await tx
        .update(tasks)
        .set({
          status: "open",
          assignedToId: null,
          agreedPrice: null,
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, bookingRecord.taskId));

      // Mark the accepted application as cancelled so it doesn't block future bids
      await tx
        .update(applications)
        .set({
          status: "cancelled",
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
          eventType: "booking_cancelled",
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

    // 3. Notify the other party about the cancellation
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

    // 4. Revalidate path caches
    revalidatePath(`/bookings/${bookingId}`);
    revalidatePath(`/my-tasks/${bookingRecord.taskId}`);
    revalidatePath("/bookings");
    revalidatePath("/my-tasks");
    revalidatePath("/dashboard");

    return { success: true };
  } catch (err: unknown) {
    console.error("Error cancelling booking:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to cancel booking.",
    };
  }
}

// Aliases
export const hireTaskerAction = acceptApplicationAction;
export const acceptQuoteAction = acceptApplicationAction;