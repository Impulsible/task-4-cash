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
 * Core handler for submitting or updating an offer/application.
 */
async function handleApplicationSubmission(
  formData: FormData
): Promise<ApplicationActionResult> {
  const user = await getCurrentUser();

  if (!user || !user.id) {
    return {
      success: false,
      error: "You must be signed in to submit an offer.",
    };
  }

  const taskId = String(
    formData.get("taskId") || formData.get("task_id") || ""
  ).trim();

  const rawPrice = String(
    formData.get("amount") ||
      formData.get("proposedPrice") ||
      formData.get("price") ||
      ""
  ).replace(/[^0-9.]/g, "");

  const proposal = String(
    formData.get("coverLetter") ||
      formData.get("proposal") ||
      formData.get("pitch") ||
      ""
  ).trim();

  const rawDuration =
    formData.get("estimatedDays") ||
    formData.get("estimatedDuration") ||
    "1";

  const estimatedDuration =
    typeof rawDuration === "number" || /^\d+$/.test(String(rawDuration))
      ? `${rawDuration} day${Number(rawDuration) > 1 ? "s" : ""}`
      : String(rawDuration).trim();

  // 1. Basic validation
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
    // 2. Fetch Task using SELECT * to safely inspect status and ownership
    const taskResult = await db.execute(
      sql`SELECT * FROM tasks WHERE id = ${taskId} LIMIT 1`
    );

    const taskRows = extractRows<Record<string, unknown>>(taskResult);
    if (taskRows.length === 0) {
      return { success: false, error: "Task not found or has been removed." };
    }

    const taskRow = taskRows[0];
    const taskOwnerId = String(
      taskRow.customer_id || taskRow.creator_id || taskRow.user_id || ""
    );

    // RULE 1: Customer cannot bid on their own task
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
      taskStatus !== "active"
    ) {
      return {
        success: false,
        error: "This task is no longer accepting new or updated offers.",
      };
    }

    // 3. Status Lock Check: Check if an existing offer is already accepted or rejected
    const existingOfferResult = await db.execute(
      sql`SELECT id, status FROM applications 
          WHERE task_id = ${taskId} AND tasker_id = ${user.id} 
          LIMIT 1`
    );
    const existingOfferRows = extractRows<{ id: string; status: string }>(
      existingOfferResult
    );

    const isUpdate = existingOfferRows.length > 0;

    if (isUpdate) {
      const currentStatus = String(existingOfferRows[0].status || "").toLowerCase();
      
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

    // 4. Atomic Upsert (Prevents duplicate rows while allowing pending updates)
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
          RETURNING id`
    );

    const insRows = extractRows<{ id: string }>(result);
    const applicationId = insRows[0]?.id ? String(insRows[0].id) : undefined;

    // 5. Cache Revalidation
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
 * Signature 1: Direct FormData handler (e.g. submitApplicationAction(formData))
 */
export async function submitApplicationAction(
  formDataOrPrevState: unknown,
  maybeFormData?: FormData
): Promise<ApplicationActionResult> {
  const formData =
    maybeFormData instanceof FormData
      ? maybeFormData
      : formDataOrPrevState instanceof FormData
      ? formDataOrPrevState
      : null;

  if (!formData) {
    return { success: false, error: "Invalid form data submission." };
  }

  return handleApplicationSubmission(formData);
}

/**
 * Signature 2: useActionState / Quote Action alias (e.g. submitQuoteAction(prevState, formData))
 */
export async function submitQuoteAction(
  prevState: unknown,
  formData: FormData
): Promise<ApplicationActionResult> {
  return handleApplicationSubmission(formData);
}