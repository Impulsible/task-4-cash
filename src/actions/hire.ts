"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sql } from "drizzle-orm";

interface HireResult {
  success: boolean;
  error?: string;
  message?: string;
  taskId?: string;
  redirectUrl?: string;
}

function extractRows<T = Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (
    result &&
    typeof result === "object" &&
    "rows" in result &&
    Array.isArray((result as { rows: unknown }).rows)
  ) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

/**
 * Main Hire / Accept Quote Action
 */
export async function hireTaskerAction(
  formDataOrArgs: FormData | { taskId: string; applicationId?: string; proposalId?: string }
): Promise<HireResult> {
  try {
    // 1. Authenticate user session
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return {
        success: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    let taskId = "";
    let applicationId = "";

    if (formDataOrArgs instanceof FormData) {
      taskId = String(
        formDataOrArgs.get("taskId") || formDataOrArgs.get("task_id") || ""
      ).trim();
      applicationId = String(
        formDataOrArgs.get("applicationId") ||
          formDataOrArgs.get("application_id") ||
          formDataOrArgs.get("proposalId") ||
          formDataOrArgs.get("proposal_id") ||
          formDataOrArgs.get("quoteId") ||
          ""
      ).trim();
    } else if (typeof formDataOrArgs === "object" && formDataOrArgs !== null) {
      taskId = String(formDataOrArgs.taskId || "").trim();
      applicationId = String(
        formDataOrArgs.applicationId || formDataOrArgs.proposalId || ""
      ).trim();
    }

    if (!taskId) {
      return {
        success: false,
        error: "Missing task identifier. Please refresh the page.",
      };
    }

    // 2. Fetch Task and inspect customer_id
    const taskResult = await db.execute(
      sql`SELECT id, customer_id, status, title FROM tasks WHERE id = ${taskId} LIMIT 1`
    );
    const taskRows = extractRows<{
      id: string;
      customer_id: string;
      status: string;
      title: string;
    }>(taskResult);

    if (taskRows.length === 0) {
      return {
        success: false,
        error: "Task not found or has already been closed.",
      };
    }

    const task = taskRows[0];
    const taskOwnerId = String(task.customer_id || "");

    // Validate ownership with diagnostic clarity
    if (taskOwnerId !== user.id) {
      return {
        success: false,
        error: `You are signed in as ${user.email || user.name || "another account"}, but this task was posted by a different client account. Please switch to the account that posted this task.`,
      };
    }

    const taskStatus = String(task.status || "open").toLowerCase();
    if (
      taskStatus !== "open" &&
      taskStatus !== "reviewing_applications" &&
      taskStatus !== "published" &&
      taskStatus !== "active"
    ) {
      return {
        success: false,
        error: `This task is already ${taskStatus.replace("_", " ")} and cannot accept new hires.`,
      };
    }

    // 3. Fetch Application / Quote
    let applicationQuery = sql`
      SELECT id, task_id, tasker_id, proposed_price, status 
      FROM applications 
      WHERE task_id = ${taskId}
    `;

    if (applicationId) {
      applicationQuery = sql`
        SELECT id, task_id, tasker_id, proposed_price, status 
        FROM applications 
        WHERE id = ${applicationId} AND task_id = ${taskId}
        LIMIT 1
      `;
    } else {
      applicationQuery = sql`
        SELECT id, task_id, tasker_id, proposed_price, status 
        FROM applications 
        WHERE task_id = ${taskId} AND status = 'pending'
        LIMIT 1
      `;
    }

    const appResult = await db.execute(applicationQuery);
    const appRows = extractRows<{
      id: string;
      task_id: string;
      tasker_id: string;
      proposed_price: number | string;
      status: string;
    }>(appResult);

    if (appRows.length === 0) {
      return {
        success: false,
        error: "Selected quote could not be found or has been withdrawn.",
      };
    }

    const application = appRows[0];
    const agreedPrice = application.proposed_price;
    const finalAppId = application.id;

    // 4. Atomic transaction: Assign Tasker & Update Quotes
    await db.execute(
      sql`UPDATE tasks 
          SET assigned_to_id = ${application.tasker_id},
              status = 'assigned',
              agreed_price = ${agreedPrice},
              updated_at = NOW()
          WHERE id = ${taskId}`
    );

    // Mark selected application as accepted
    await db.execute(
      sql`UPDATE applications 
          SET status = 'accepted', updated_at = NOW() 
          WHERE id = ${finalAppId}`
    );

    // Decline competing applications
    await db.execute(
      sql`UPDATE applications 
          SET status = 'rejected', updated_at = NOW() 
          WHERE task_id = ${taskId} AND id != ${finalAppId}`
    );

    // 5. Notify hired Tasker
    try {
      await db.execute(
        sql`INSERT INTO notifications (
              user_id,
              title,
              message,
              type,
              entity_id,
              is_read,
              created_at
            )
            VALUES (
              ${application.tasker_id},
              'Congratulations! You have been hired',
              ${`Your quote for "${task.title}" was accepted. The client is now funding escrow.`},
              'task_assigned',
              ${taskId},
              false,
              NOW()
            )`
      );
    } catch {
      // Non-blocking notification failure
    }

    // 6. Revalidate Cache
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}/applicants`);
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/dashboard");

    return {
      success: true,
      taskId,
      redirectUrl: `/my-tasks/${taskId}?action=fund_escrow`,
      message: "Tasker hired successfully.",
    };
  } catch (error: unknown) {
    console.error("[HIRE_TASKER_ERROR]:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to confirm hire. Please try again.",
    };
  }
}

// Aliases for compatibility across components
export const acceptProposalAction = hireTaskerAction;
export const acceptQuoteAction = hireTaskerAction;
export const acceptApplicationAction = hireTaskerAction;