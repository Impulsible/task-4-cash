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

      // 4. Update Task with assigned tasker
      await tx
        .update(tasks)
        .set({
          assignedToId: appRecord.taskerId,
          status: "assigned",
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
 * Both Tasker and Client confirm work completion.
 * When Client confirms, the 90/10 double-entry ledger settlement executes automatically.
 */
export async function confirmWorkDoneAction(
  bookingId: string,
  notes?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await resolveAuthUser();
    if (!user || !user.id) {
      return { success: false, error: "Unauthorized session" };
    }

    const [bookingData] = await db
      .select({
        booking: bookings,
        taskTitle: tasks.title,
      })
      .from(bookings)
      .innerJoin(tasks, eq(bookings.taskId, tasks.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!bookingData) return { success: false, error: "Booking not found" };

    const booking = bookingData.booking;
    const taskTitle = bookingData.taskTitle || "Task";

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

    // 2. Process Tasker Confirmation (Tasker submits work for review)
    if (isTasker) {
      if (!hasTaskerConfirmed) {
        await db
          .update(bookings)
          .set({
            submittedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(bookings.id, bookingId));

        try {
          await db.insert(bookingEvents).values({
            bookingId,
            actorId: user.id,
            eventType: "work.tasker_confirmed",
            description: notes
              ? `Tasker finished work and submitted with note: "${notes}"`
              : "Tasker completed work and submitted for client review.",
            metadata: notes ? { notes } : undefined,
            createdAt: new Date(),
          });
        } catch (e) {
          console.warn("[EVENT_LOG_WARN]:", e);
        }
        hasTaskerConfirmed = true;

        // Notify client to inspect work
        try {
          await db.insert(notifications).values({
            userId: booking.customerId,
            title: "Job Finished — Please Inspect 🔍",
            body: `Your tasker marked "${taskTitle}" as completed. Please inspect their work and approve payout release.`,
            type: "booking",
            data: {
              entityId: booking.id,
              link: `/bookings/${booking.id}`,
              taskId: booking.taskId,
            },
            isRead: false,
            createdAt: new Date(),
          });
        } catch (notifErr) {
          console.warn("[NOTIF_LOG_WARN]:", notifErr);
        }
      }
    }

    // 3. Process Client Confirmation (Client inspects & approves release)
    if (isClient) {
      if (!hasClientConfirmed) {
        try {
          await db.insert(bookingEvents).values({
            bookingId,
            actorId: user.id,
            eventType: "work.client_confirmed",
            description: "Client approved task completion and authorized escrow payout release.",
            createdAt: new Date(),
          });
        } catch (e) {
          console.warn("[EVENT_LOG_WARN]:", e);
        }
        hasClientConfirmed = true;
      }
    }

    // 4. When Client Approves -> Trigger Escrow Settlement (90% Tasker / 10% Platform)
    if (hasClientConfirmed) {
      await recordEscrowSettlement(bookingId, user.id);
    }

    revalidatePath(`/bookings/${bookingId}`);
    revalidatePath(`/my-tasks/${booking.taskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/tasker/wallet");
    return { success: true };
  } catch (err) {
    console.error("Error in confirmWorkDoneAction:", err);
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
 * Tasker marks the job as finished and submits for client review.
 */
export async function markTaskCompleteAction(
  bookingId: string,
  notes?: string,
): Promise<{ success: boolean; error?: string }> {
  return confirmWorkDoneAction(bookingId, notes);
}

/**
 * Client approves work & releases Escrow payout (triggers 90/10 ledger settlement).
 */
export async function releaseEscrowPayoutAction(
  bookingId: string,
): Promise<{ success: boolean; error?: string }> {
  return confirmWorkDoneAction(bookingId);
}

/**
 * Client requests revision / adjustments before releasing funds.
 */
export async function requestTaskRevisionAction(
  bookingId: string,
  revisionNotes: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await resolveAuthUser();
    if (!user || !user.id) {
      return { success: false, error: "Unauthorized session" };
    }

    if (!revisionNotes || revisionNotes.trim().length < 5) {
      return { success: false, error: "Please provide specific details on what needs to be revised." };
    }

    const [bookingData] = await db
      .select({
        booking: bookings,
        taskTitle: tasks.title,
      })
      .from(bookings)
      .innerJoin(tasks, eq(bookings.taskId, tasks.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!bookingData) return { success: false, error: "Booking not found" };
    const booking = bookingData.booking;

    if (booking.customerId !== user.id) {
      return { success: false, error: "Only the client can request revisions." };
    }

    if (booking.status === "completed") {
      return { success: false, error: "Cannot request revisions on a completed booking." };
    }

    // Reset submitted_at so tasker can re-submit after fixing
    await db
      .update(bookings)
      .set({
        submittedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // Log revision event
    try {
      await db.insert(bookingEvents).values({
        bookingId,
        actorId: user.id,
        eventType: "work.revision_requested",
        description: `Client requested adjustments: "${revisionNotes.trim()}"`,
        metadata: { revisionNotes: revisionNotes.trim() },
        createdAt: new Date(),
      });
    } catch (e) {
      console.warn("[EVENT_LOG_WARN]:", e);
    }

    // Notify Tasker
    try {
      await db.insert(notifications).values({
        userId: booking.taskerId,
        title: "Revision Requested on Task 🛠️",
        body: `The client requested changes for "${bookingData.taskTitle}": "${revisionNotes.trim()}"`,
        type: "booking",
        data: {
          entityId: booking.id,
          link: `/bookings/${booking.id}`,
          taskId: booking.taskId,
        },
        isRead: false,
        createdAt: new Date(),
      });
    } catch (notifErr) {
      console.warn("[NOTIF_LOG_WARN]:", notifErr);
    }

    revalidatePath(`/bookings/${bookingId}`);
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to submit revision request",
    };
  }
}

/**
 * Helper to fetch escrow confirmation status flags for Workspace UI
 */
export async function getBookingEscrowStatusAction(bookingId: string) {
  const [booking] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      agreedPrice: bookings.agreedPrice,
      currency: bookings.currency,
      submittedAt: bookings.submittedAt,
      completedAt: bookings.completedAt,
      customerId: bookings.customerId,
      taskerId: bookings.taskerId,
    })
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) return null;

  const events = await db
    .select({ eventType: bookingEvents.eventType })
    .from(bookingEvents)
    .where(eq(bookingEvents.bookingId, bookingId));

  const hasTaskerSubmitted =
    Boolean(booking.submittedAt) ||
    events.some((e) => e.eventType === "work.tasker_confirmed");

  const hasClientApproved =
    booking.status === "completed" ||
    events.some((e) => e.eventType === "work.client_confirmed");

  return {
    booking,
    hasTaskerSubmitted,
    hasClientApproved,
    isEscrowFunded: booking.status === "confirmed" || booking.status === "in_progress" || booking.status === "completed",
    isCompleted: booking.status === "completed",
    isCancelled: booking.status === "cancelled",
  };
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