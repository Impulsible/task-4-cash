"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sql } from "drizzle-orm";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface QuoteActionResult {
  success?: boolean;
  error?: string;
  applicationId?: string;
}

function extractRows<T = Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result && typeof result === "object" && "rows" in result && Array.isArray((result as { rows: unknown }).rows)) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

export async function submitQuoteAction(
  prevState: unknown,
  formData: FormData,
): Promise<QuoteActionResult> {
  const user = await getCurrentUser();

  if (!user || !user.id) {
    return {
      error: "You must be logged in to submit an offer.",
    };
  }

  const taskId = String(formData.get("taskId") || "").trim();
  const amountRaw = String(formData.get("amount") || "").trim();
  const estimatedDaysRaw = String(formData.get("estimatedDays") || "1").trim();
  const coverLetter = String(
    formData.get("coverLetter") || formData.get("pitch") || formData.get("proposal") || ""
  ).trim();

  if (!taskId || !UUID_REGEX.test(taskId)) {
    return { error: "Invalid task reference ID." };
  }

  const quoteAmount = parseInt(amountRaw, 10);
  if (isNaN(quoteAmount) || quoteAmount < 500) {
    return { error: "Minimum quote amount is ₦500." };
  }

  const estimatedDays = parseInt(estimatedDaysRaw, 10) || 1;
  const estimatedDurationText = `${estimatedDays} day${estimatedDays > 1 ? "s" : ""}`;

  if (coverLetter.length < 10) {
    return { error: "Please write at least 10 characters for your pitch." };
  }

  try {
    // 1. Check task existence & customer ownership
    const taskCheck = await db.execute(
      sql`SELECT id, customer_id, status FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );

    const taskRows = extractRows<{ id: string; customer_id?: string; status?: string }>(taskCheck);

    if (taskRows.length === 0) {
      return { error: "Task not found or has been removed." };
    }

    const taskRow = taskRows[0];

    // Creator cannot bid on their own task
    if (taskRow.customer_id === user.id) {
      return { error: "You cannot submit an offer on a task you created." };
    }

    if (
      taskRow.status &&
      taskRow.status.toLowerCase() !== "open" &&
      taskRow.status.toLowerCase() !== "published"
    ) {
      return { error: "This task is no longer open for new offers." };
    }

    // 2. Insert or update into applications (prevents duplicate offers from same tasker)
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
            ${quoteAmount},
            'NGN',
            ${coverLetter},
            ${estimatedDurationText},
            'pending',
            NOW(),
            NOW()
          )
          ON CONFLICT (task_id, tasker_id)
          DO UPDATE SET
            proposed_price = EXCLUDED.proposed_price,
            proposal = EXCLUDED.proposal,
            estimated_duration = EXCLUDED.estimated_duration,
            updated_at = NOW()
          RETURNING id`,
    );

    const insRows = extractRows<{ id: string }>(result);
    const insertedId = insRows[0]?.id ? String(insRows[0].id) : undefined;

    // 3. Revalidate paths
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/tasks/${taskId}/make-offer`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      applicationId: insertedId,
    };
  } catch (error: unknown) {
    console.error("Quote submission action error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to submit quote. Please try again.";
    return {
      error: message,
    };
  }
}