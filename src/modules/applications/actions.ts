"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sql } from "drizzle-orm";
import { validatePreEscrowContent } from "@/lib/security/anti-circumvention";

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
 * Helper to safely extract string values whether payload is FormData or a plain JS object
 */
function getFormValue(data: unknown, ...keys: string[]): string {
  if (!data) return "";

  if (typeof FormData !== "undefined" && data instanceof FormData) {
    for (const key of keys) {
      const val = data.get(key);
      if (val !== null && val !== undefined && String(val).trim() !== "") {
        return String(val).trim();
      }
    }
    return "";
  }

  if (typeof data === "object" && data !== null) {
    const record = data as Record<string, unknown>;
    for (const key of keys) {
      const val = record[key];
      if (val !== null && val !== undefined && String(val).trim() !== "") {
        return String(val).trim();
      }
    }
  }

  return "";
}

/**
 * 1. Submit or Update a Tasker Offer / Quote
 */
async function handleApplicationSubmission(
  formDataOrObject: FormData | Record<string, unknown>,
): Promise<ApplicationActionResult> {
  const user = await getCurrentUser();

  if (!user || !user.id) {
    return {
      success: false,
      error: "You must be signed in to submit an offer.",
    };
  }

  // 1. Extract Task ID from all possible parameter names
  const taskId = getFormValue(formDataOrObject, "taskId", "task_id", "id");

  // 2. Extract Quoted Price safely from any matching field name
  const rawPriceString = getFormValue(
    formDataOrObject,
    "proposedPrice",
    "proposed_price",
    "quotedPrice",
    "quoted_price",
    "quotePrice",
    "quote_price",
    "amount",
    "price",
    "quote",
    "bidAmount",
    "bid",
  );

  // 3. Strip all currency symbols, commas, and whitespace
  const cleanPriceDigits = rawPriceString
    .replace(/,/g, "")
    .replace(/[^0-9.]/g, "")
    .trim();

  // 4. Extract proposal pitch text
  const proposal = getFormValue(
    formDataOrObject,
    "proposal",
    "coverLetter",
    "cover_letter",
    "pitch",
    "description",
    "message",
  );

  // 5. Extract timeline / estimated duration
  const rawDuration =
    getFormValue(
      formDataOrObject,
      "estimatedDuration",
      "estimated_duration",
      "estimatedDays",
      "estimated_days",
      "duration",
      "days",
    ) || "1";

  const estimatedDuration =
    /^\d+$/.test(rawDuration)
      ? `${rawDuration} day${Number(rawDuration) > 1 ? "s" : ""}`
      : rawDuration.trim();

  if (!taskId || !UUID_REGEX.test(taskId)) {
    return { success: false, error: "Invalid task reference ID." };
  }

  // 6. Validate price against minimum ₦500
  const numericPrice = Number(cleanPriceDigits);
  if (!cleanPriceDigits || isNaN(numericPrice) || numericPrice < MIN_PRICE) {
    return {
      success: false,
      error: `Minimum quote amount is ₦${MIN_PRICE.toLocaleString()}.`,
    };
  }

  if (numericPrice > MAX_PRICE) {
    return {
      success: false,
      error: `Offer amount exceeds maximum allowed limit (₦${MAX_PRICE.toLocaleString()}).`,
    };
  }

  const intPrice = Math.round(numericPrice);

  if (proposal.length < 10) {
    return {
      success: false,
      error: "Please write at least 10 characters explaining why you are the right fit for this task.",
    };
  }

  // 7. 🛡️ ANTI-CIRCUMVENTION: Block contact details & off-platform payment attempts in proposals
  const contentCheck = validatePreEscrowContent(proposal);
  if (!contentCheck.isValid) {
    return {
      success: false,
      error:
        contentCheck.error ||
        "Contact details (phone numbers, email, WhatsApp) cannot be shared in your proposal. All communication must stay on-platform for 10% escrow payment protection.",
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
    const taskOwnerId = String(
      taskRow.customer_id ||
        taskRow.customerId ||
        taskRow.creator_id ||
        taskRow.user_id ||
        "",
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
        ? "Your quote has been updated successfully."
        : "Your proposal and quote have been submitted successfully.",
    };
  } catch (error: unknown) {
    console.error("[SUBMIT_APPLICATION_ERROR]:", error);
    const errMessage =
      error instanceof Error
        ? error.message
        : "Failed to submit quote. Please try again.";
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

    // Update Task to assigned
    await db.execute(
      sql`UPDATE tasks 
          SET assigned_to_id = ${application.tasker_id},
              status = 'assigned',
              updated_at = NOW() 
          WHERE id = ${taskId}`,
    );

    await db.execute(
      sql`UPDATE applications 
          SET status = 'accepted', updated_at = NOW() 
          WHERE id = ${applicationId}`,
    );

    await db.execute(
      sql`UPDATE applications 
          SET status = 'rejected', updated_at = NOW() 
          WHERE task_id = ${taskId} AND id != ${applicationId}`,
    );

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
      // Notification fallback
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

export const submitApplicationAction = handleApplicationSubmission;
export const submitQuoteAction = handleApplicationSubmission;
export const hireTaskerAction = acceptApplicationAction;