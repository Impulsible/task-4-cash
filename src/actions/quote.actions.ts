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
  const coverLetter = String(formData.get("coverLetter") || "").trim();

  if (!taskId || !UUID_REGEX.test(taskId)) {
    return { error: "Invalid task reference ID." };
  }

  const quoteAmount = parseInt(amountRaw, 10);
  if (isNaN(quoteAmount) || quoteAmount < 500) {
    return { error: "Minimum quote amount is ₦500." };
  }

  const estimatedDays = parseInt(estimatedDaysRaw, 10) || 1;

  if (coverLetter.length < 10) {
    return { error: "Please write at least 10 characters for your pitch." };
  }

  try {
    // 1. Check task existence & customer ownership
    const taskCheck = await db.execute(
      sql`SELECT id, customer_id, status FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );

    const rows = Array.isArray(taskCheck)
      ? taskCheck
      : (taskCheck as { rows?: Record<string, unknown>[] }).rows || [];

    if (rows.length === 0) {
      return { error: "Task not found or has been removed." };
    }

    const taskRow = rows[0] as {
      id: string;
      customer_id?: string;
      status?: string;
    };

    if (taskRow.customer_id === user.id) {
      return { error: "You cannot submit an offer on your own task." };
    }

    if (
      taskRow.status &&
      taskRow.status.toLowerCase() !== "open" &&
      taskRow.status.toLowerCase() !== "published"
    ) {
      return { error: "This task is no longer open for new offers." };
    }

    // 2. Insert or update into task applications / quotes
    let insertedId: string | null = null;

    try {
      const result = await db.execute(
        sql`INSERT INTO applications (
              task_id,
              artisan_id,
              quote_amount,
              estimated_days,
              cover_letter,
              status,
              created_at,
              updated_at
            )
            VALUES (
              ${taskId},
              ${user.id},
              ${quoteAmount},
              ${estimatedDays},
              ${coverLetter},
              'pending',
              NOW(),
              NOW()
            )
            ON CONFLICT (task_id, artisan_id)
            DO UPDATE SET
              quote_amount = EXCLUDED.quote_amount,
              estimated_days = EXCLUDED.estimated_days,
              cover_letter = EXCLUDED.cover_letter,
              updated_at = NOW()
            RETURNING id`,
      );

      const insRows = Array.isArray(result)
        ? result
        : (result as { rows?: Record<string, unknown>[] }).rows || [];

      if (insRows.length > 0 && insRows[0]?.id) {
        insertedId = String(insRows[0].id);
      }
    } catch {
      // Fallback for alternative task_applications schema table
      const fallbackResult = await db.execute(
        sql`INSERT INTO task_applications (
              task_id,
              user_id,
              amount,
              pitch,
              estimated_days,
              status,
              created_at
            )
            VALUES (
              ${taskId},
              ${user.id},
              ${quoteAmount},
              ${coverLetter},
              ${estimatedDays},
              'pending',
              NOW()
            )
            RETURNING id`,
      );

      const fbRows = Array.isArray(fallbackResult)
        ? fallbackResult
        : (fallbackResult as { rows?: Record<string, unknown>[] }).rows || [];

      if (fbRows.length > 0 && fbRows[0]?.id) {
        insertedId = String(fbRows[0].id);
      }
    }

    // 3. Revalidate paths
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/tasks/${taskId}/make-offer`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      applicationId: insertedId || undefined,
    };
  } catch (error: unknown) {
    console.error("Quote submission action error:", error);
    const message = error instanceof Error ? error.message : "Failed to submit quote. Please try again.";
    return {
      error: message,
    };
  }
}