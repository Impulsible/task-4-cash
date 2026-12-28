/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { db } from "@/db";
import { bookings, bookingEvents, tasks, applications, notifications } from "@/db/schema";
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
  [key: string]: any;
}

/**
 * Resilient helper to resolve the authenticated user ID across
 * both session cookie decoders and Auth.js handlers with strict null checks.
 */
async function resolveAuthUser(): Promise<ResolvedAuthUser | null> {
  try {
    const user = await getCurrentUser();
    if (user?.id) {
      return user;
    }
  } catch (err) {
    console.warn("[AUTH_SESSION_FALLBACK_ATTEMPT]:", err);
  }

  try {
    const session = await auth();
    if (session && session.user) {
      const u = session.user as Record<string, any>;
      const resolvedId = u.id || u.sub || u.userId;
      if (resolvedId) {
        return {
          ...u,
          id: String(resolvedId),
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
): Promise<{ success: boolean; bookingId?: string; taskId?: string; error?: string }> {
  try {
    // 1. Resolve User Session
    const user = await resolveAuthUser();

    if (!user || !user.id) {
      return { success: false, error: "Your session has expired. Please sign in again." };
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
        input.get("applicationId") || input.get("application_id") || input.get("id") || "",
      ).trim();
      agreedScope = input.get("agreedScope") ? String(input.get("agreedScope")) : null;
      scheduledDate = input.get("scheduledDate")
        ? new Date(String(input.get("scheduledDate")))
        : null;
    } else if (typeof input === "object" && input !== null) {
      const obj = input as Record<string, any>;
      applicationId = String(obj.applicationId || obj.application_id || obj.id || "").trim();
      agreedScope = obj.agreedScope || null;
      scheduledDate = obj.scheduledDate ? new Date(obj.scheduledDate) : null;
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
      return { success: false, error: "Quote not found or has been withdrawn." };
    }

    // Ownership check: Verify caller is the client who posted the task
    if (appRecord.taskCustomerId !== userId) {
      return {
        success: false,
        error: "Forbidden. You can only accept quotes for tasks posted by your account.",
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

    // Format price cleanly for decimal/numeric/integer columns
    const formattedPrice = String(appRecord.proposedPrice ?? "0");

    // 4. Atomic database transaction for core booking & task state
    const createdBooking = await db.transaction(async (tx: any) => {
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

    // 5. In-app notification for the Tasker (Dispatched safely after transaction commits)
    try {
      const notifText = `Your quote for "${appRecord.taskTitle}" was accepted. The client is now funding escrow.`;
      await db.insert(notifications).values({
        userId: appRecord.taskerId,
        title: "Congratulations! You have been hired",
        body: notifText,
        message: notifText,
        type: "task_assigned",
        entityId: appRecord.taskId,
        isRead: false,
        createdAt: new Date(),
      } as any);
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
        err instanceof Error ? err.message : "Failed to accept quote. Please try again.",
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
      return { success: false, error: "Your session has expired. Please sign in again." };
    }

    const userId = user.id;

    // 1. Fetch booking record
    const [bookingRecord] = await db
      .select({
        id: bookings.id,
        taskId: bookings.taskId,
        customerId: bookings.customerId,
        taskerId: bookings.taskerId,
        status: bookings.status,
      })
      .from(bookings)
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

    // 2. Perform transaction to cancel booking and reopen task
    await db.transaction(async (tx: any) => {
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

    // 3. Revalidate path caches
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