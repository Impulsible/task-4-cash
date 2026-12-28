"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sql } from "drizzle-orm";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MIN_PRICE = 500;
const MAX_PRICE = 100_000_000;

export interface ApplicationActionResult {
  success?: boolean;
  error?: string;
  message?: string;
  applicationId?: string;
  taskId?: string;
  isUpdate?: boolean;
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
 * 1. Submit or Update a Tasker Offer / Quote
 */
async function handleApplicationSubmission(
  formData: FormData,
): Promise<ApplicationActionResult> {
  const user = await getCurrentUser();

  if (!user || !user.id) {
    return {
      success: false,
      error: "You must be signed in to submit an offer.",
    };
  }

  const taskId = String(
    formData.get("taskId") || formData.get("task_id") || "",
  ).trim();

  const rawPrice = String(
    formData.get("amount") ||
      formData.get("proposedPrice") ||
      formData.get("price") ||
      "",
  ).replace(/[^0-9.]/g, "");

  const proposal = String(
    formData.get("coverLetter") ||
      formData.get("proposal") ||
      formData.get("pitch") ||
      "",
  ).trim();

  const rawDuration =
    formData.get("estimatedDays") || formData.get("estimatedDuration") || "1";

  const estimatedDuration =
    typeof rawDuration === "number" || /^\d+$/.test(String(rawDuration))
      ? `${rawDuration} day${Number(rawDuration) > 1 ? "s" : ""}`
      : String(rawDuration).trim();

  if (!taskId || !UUID_REGEX.test(taskId)) {
    return { success: false, error: "Invalid task reference ID." };
  }

  const numericPrice = parseFloat(rawPrice);
  if (isNaN(numericPrice) || numericPrice < MIN_PRICE) {
    return {
      success: false,
      error: `Minimum offer amount is ₦${MIN_PRICE.toLocaleString()}.`,
    };
  }

  if (numericPrice > MAX_PRICE) {
    return {
      success: false,
      error: `Offer amount exceeds maximum allowed limit.`,
    };
  }

  const intPrice = Math.round(numericPrice);

  if (proposal.length < 10) {
    return {
      success: false,
      error: "Please write at least 10 characters explaining your offer.",
    };
  }

  try {
    const taskResult = await db.execute(
      sql`SELECT * FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );

    const taskRows = extractRows<Record<string, unknown>>(taskResult);
    if (taskRows.length === 0) {
      return { success: false, error: "Task not found or has been removed." };
    }

    const taskRow = taskRows[0];
    // FIX: Read lowercase customer_id from Postgres
    const taskOwnerId = String(
      taskRow.customer_id || taskRow.customerId || taskRow.creator_id || taskRow.user_id || "",
    );

    if (taskOwnerId === user.id) {
      return {
        success: false,
        error: "You cannot submit an offer on a task you created.",
      };
    }

    const taskStatus = String(taskRow.status || "open").toLowerCase();
    if (
      taskStatus !== "open" &&
      taskStatus !== "published" &&
      taskStatus !== "active" &&
      taskStatus !== "reviewing_applications"
    ) {
      return {
        success: false,
        error: "This task is no longer accepting new or updated offers.",
      };
    }

    const existingOfferResult = await db.execute(
      sql`SELECT id, status FROM applications 
          WHERE task_id = ${taskId} AND tasker_id = ${user.id} 
          LIMIT 1`,
    );
    const existingOfferRows = extractRows<{ id: string; status: string }>(
      existingOfferResult,
    );

    const isUpdate = existingOfferRows.length > 0;

    if (isUpdate) {
      const currentStatus = String(
        existingOfferRows[0].status || "",
      ).toLowerCase();

      if (
        currentStatus === "accepted" ||
        currentStatus === "assigned" ||
        currentStatus === "hired" ||
        currentStatus === "completed"
      ) {
        return {
          success: false,
          error: "Your offer has already been accepted and cannot be modified.",
        };
      }

      if (currentStatus === "rejected" || currentStatus === "declined") {
        return {
          success: false,
          error: "This offer was declined and cannot be updated.",
        };
      }
    }

    const result = await db.execute(
      sql`INSERT INTO applications (
            task_id,
            tasker_id,
            proposed_price,
            currency,
            proposal,
            estimated_duration,
            status,
            created_at,
            updated_at
          )
          VALUES (
            ${taskId},
            ${user.id},
            ${intPrice},
            'NGN',
            ${proposal},
            ${estimatedDuration},
            'pending',
            NOW(),
            NOW()
          )
          ON CONFLICT (task_id, tasker_id)
          DO UPDATE SET
            proposed_price = EXCLUDED.proposed_price,
            proposal = EXCLUDED.proposal,
            estimated_duration = EXCLUDED.estimated_duration,
            status = 'pending',
            updated_at = NOW()
          RETURNING id`,
    );

    const insRows = extractRows<{ id: string }>(result);
    const applicationId = insRows[0]?.id ? String(insRows[0].id) : undefined;

    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/tasks/${taskId}/make-offer`);
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}/applicants`);
    revalidatePath("/my-applications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      applicationId,
      isUpdate,
      message: isUpdate
        ? "Your offer has been updated successfully."
        : "Your offer has been submitted successfully.",
    };
  } catch (error: unknown) {
    console.error("[SUBMIT_APPLICATION_ERROR]:", error);
    const errMessage =
      error instanceof Error
        ? error.message
        : "Failed to submit offer. Please try again.";
    return {
      success: false,
      error: errMessage,
    };
  }
}

/**
 * 2. Accept a Quote and Hire a Tasker (Client Action)
 */
export async function acceptApplicationAction(
  formDataOrPrevState: unknown,
  maybeFormData?: FormData,
): Promise<ApplicationActionResult> {
  const formData =
    maybeFormData instanceof FormData
      ? maybeFormData
      : formDataOrPrevState instanceof FormData
        ? formDataOrPrevState
        : null;

  const user = await getCurrentUser();
  if (!user || !user.id) {
    return {
      success: false,
      error: "You must be signed in to hire a tasker.",
    };
  }

  const taskId = String(
    formData?.get("taskId") || formData?.get("task_id") || "",
  ).trim();

  const applicationId = String(
    formData?.get("applicationId") || formData?.get("application_id") || "",
  ).trim();

  if (!taskId || !applicationId) {
    return {
      success: false,
      error: "Missing required task or proposal identifier.",
    };
  }

  try {
    // 1. Fetch Task and validate Client Ownership
    const taskResult = await db.execute(
      sql`SELECT id, customer_id, status, title FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );
    const taskRows = extractRows<{
      id: string;
      customer_id: string;
      status: string;
      title: string;
    }>(taskResult);

    if (taskRows.length === 0) {
      return { success: false, error: "Task not found." };
    }

    const task = taskRows[0];
    const taskOwnerId = String(task.customer_id || "");

    // Validates that the logged in user is the client who posted the task
    if (taskOwnerId !== user.id) {
      return {
        success: false,
        error: "Unauthorized. You can only hire taskers for tasks you posted.",
      };
    }

    const currentTaskStatus = String(task.status || "open").toLowerCase();
    if (
      currentTaskStatus !== "open" &&
      currentTaskStatus !== "reviewing_applications"
    ) {
      return {
        success: false,
        error: `This task is already ${currentTaskStatus.replace("_", " ")} and cannot accept new hires.`,
      };
    }

    // 2. Fetch Application
    const appResult = await db.execute(
      sql`SELECT id, task_id, tasker_id, proposed_price, status 
          FROM applications 
          WHERE id = ${applicationId} AND task_id = ${taskId} 
          LIMIT 1`,
    );
    const appRows = extractRows<{
      id: string;
      task_id: string;
      tasker_id: string;
      proposed_price: number | string;
      status: string;
    }>(appResult);

    if (appRows.length === 0) {
      return { success: false, error: "Selected quote was not found." };
    }

    const application = appRows[0];
    const agreedPrice = application.proposed_price;

    // 3. Update Task to assigned and set agreed price
    await db.execute(
      sql`UPDATE tasks 
          SET assigned_to_id = ${application.tasker_id},
              status = 'assigned',
              agreed_price = ${agreedPrice},
              updated_at = NOW()
          WHERE id = ${taskId}`,
    );

    // 4. Mark accepted application
    await db.execute(
      sql`UPDATE applications 
          SET status = 'accepted', updated_at = NOW() 
          WHERE id = ${applicationId}`,
    );

    // 5. Mark competing applications as rejected
    await db.execute(
      sql`UPDATE applications 
          SET status = 'rejected', updated_at = NOW() 
          WHERE task_id = ${taskId} AND id != ${applicationId}`,
    );

    // 6. In-app notification for the Tasker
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
            )`,
      );
    } catch {
      // Non-blocking notification failure
    }

    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}/applicants`);
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/dashboard");

    return {
      success: true,
      taskId,
      applicationId,
      message: "Tasker hired successfully. Proceed to escrow funding.",
    };
  } catch (error: unknown) {
    console.error("[ACCEPT_APPLICATION_ERROR]:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to hire tasker. Please try again.",
    };
  }
}

/**
 * 3. Reject a Quote (Client Action)
 */
export async function rejectApplicationAction(
  formData: FormData,
): Promise<ApplicationActionResult> {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Please sign in to manage proposals." };
  }

  const taskId = String(formData.get("taskId") || "").trim();
  const applicationId = String(formData.get("applicationId") || "").trim();

  if (!taskId || !applicationId) {
    return { success: false, error: "Missing required reference ID." };
  }

  try {
    const taskResult = await db.execute(
      sql`SELECT customer_id FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );
    const taskRows = extractRows<{ customer_id: string }>(taskResult);
    if (taskRows.length === 0 || taskRows[0].customer_id !== user.id) {
      return { success: false, error: "Unauthorized access." };
    }

    await db.execute(
      sql`UPDATE applications 
          SET status = 'rejected', updated_at = NOW() 
          WHERE id = ${applicationId} AND task_id = ${taskId}`,
    );

    revalidatePath(`/my-tasks/${taskId}/applicants`);

    return { success: true, message: "Quote has been declined." };
  } catch (error) {
    console.error("[REJECT_APPLICATION_ERROR]:", error);
    return { success: false, error: "Failed to decline quote." };
  }
}

// Aliases for component compatibility
export const submitApplicationAction = handleApplicationSubmission;
export const submitQuoteAction = handleApplicationSubmission;
export const hireTaskerAction = acceptApplicationAction;