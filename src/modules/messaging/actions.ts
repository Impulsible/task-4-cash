"use server";

import { db } from "@/db";
import { bookings, tasks } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const CONTACT_INFO_PATTERN =
  /(?:https?:\/\/(?:www\.)?(?:instagram|facebook|tiktok|twitter|x|snapchat|linkedin|telegram)\.com\/[^\s]+|wa\.me\/[^\s]+|[\w.%+-]+@[\w.-]+\.[A-Z]{2,}|\B@[A-Z0-9_][A-Z0-9_.]{1,29}\b|(?:\+?234|0)[789][01]\d{8}|\+?\d(?:[\d\s().-]{5,}\d))/gi;

function maskMessageContent(
  content: string,
  isEscrowFunded: boolean
): { cleanContent: string; hasViolations: boolean } {
  if (isEscrowFunded) {
    return { cleanContent: content, hasViolations: false };
  }

  const hasViolations = CONTACT_INFO_PATTERN.test(content);
  CONTACT_INFO_PATTERN.lastIndex = 0;

  return {
    cleanContent: content.replace(CONTACT_INFO_PATTERN, "[contact info hidden until escrow is funded]"),
    hasViolations,
  };
}

export interface SendMessageInput {
  taskId?: string;
  bookingId?: string;
  receiverId: string;
  content: string;
}

export interface SendMessageResult {
  success: boolean;
  messageId?: string;
  masked?: boolean;
  error?: string;
}

/**
 * Helper to verify whether Escrow is funded for a given task or booking.
 */
async function checkIsEscrowFunded(taskId?: string, bookingId?: string): Promise<boolean> {
  try {
    if (bookingId) {
      const [booking] = await db
        .select({ status: bookings.status })
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .limit(1);

      if (booking) {
        const s = String(booking.status).toLowerCase();
        return s === "confirmed" || s === "in_progress" || s === "completed";
      }
    }

    if (taskId) {
      const [task] = await db
        .select({ status: tasks.status })
        .from(tasks)
        .where(eq(tasks.id, taskId))
        .limit(1);

      if (task) {
        const s = String(task.status).toLowerCase();
        return s === "in_progress" || s === "completed" || s === "assigned";
      }
    }
  } catch (err) {
    console.warn("Escrow verification query error:", err);
  }

  return false;
}

/**
 * Server action to send a sanitized message.
 * Masks contact numbers/handles if escrow is not funded yet.
 */
export async function sendMessageAction(
  input: SendMessageInput
): Promise<SendMessageResult> {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return { success: false, error: "Please sign in to send messages." };
    }

    const content = input.content?.trim();
    if (!content) {
      return { success: false, error: "Message cannot be empty." };
    }

    if (!input.receiverId) {
      return { success: false, error: "Recipient is required." };
    }

    // 1. Verify Escrow Status
    const isEscrowFunded = await checkIsEscrowFunded(input.taskId, input.bookingId);

    // 2. 🛡️ ANTI-CIRCUMVENTION: Mask phone numbers/socials if not funded
    const { cleanContent, hasViolations } = maskMessageContent(content, isEscrowFunded);

    // 3. Insert into Database
    const result = await db.execute(sql`
      INSERT INTO messages (
        sender_id,
        receiver_id,
        task_id,
        booking_id,
        content,
        is_masked,
        created_at
      ) VALUES (
        ${user.id},
        ${input.receiverId},
        ${input.taskId || null},
        ${input.bookingId || null},
        ${cleanContent},
        ${hasViolations},
        NOW()
      )
      RETURNING id
    `);

    const rows = Array.isArray(result)
      ? result
      : (result as { rows?: Array<{ id: string }> })?.rows || [];
    const messageId = rows[0]?.id ? String(rows[0].id) : undefined;

    if (input.taskId) {
      revalidatePath(`/tasks/${input.taskId}`);
      revalidatePath(`/my-tasks/${input.taskId}`);
    }
    if (input.bookingId) {
      revalidatePath(`/bookings/${input.bookingId}`);
    }

    return {
      success: true,
      messageId,
      masked: hasViolations,
    };
  } catch (error) {
    console.error("[SEND_MESSAGE_ERROR]:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send message.",
    };
  }
}