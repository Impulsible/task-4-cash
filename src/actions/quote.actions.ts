// src/actions/quote.actions.ts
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
const MAX_REVISIONS = 2;
const PLATFORM_FEE_RATE = 0.10; // 10% platform fee
const TASKER_PAYOUT_RATE = 0.90; // 90% tasker net payout

export interface ApplicationActionResult {
  success?: boolean;
  error?: string;
  message?: string;
  applicationId?: string;
  taskId?: string;
  bookingId?: string;
  redirectUrl?: string;
  isUpdate?: boolean;
  isRevision?: boolean;
  revisionCount?: number;
  price?: number;
  platformFee?: number;
  netPayout?: number;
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
 * Ensure revision_count and rejection_reason columns exist on applications table.
 */
let columnsInitialized = false;
async function ensureApplicationColumns(): Promise<void> {
  if (columnsInitialized) return;
  try {
    await db.execute(sql`
      ALTER TABLE applications 
      ADD COLUMN IF NOT EXISTS rejection_reason text,
      ADD COLUMN IF NOT EXISTS revision_count integer DEFAULT 0;
    `);
    columnsInitialized = true;
  } catch {
    columnsInitialized = true;
  }
}

/**
 * Ensure agreed_price column exists on tasks table so the agreed price shows on task [id] page.
 */
let taskColumnsInitialized = false;
async function ensureTaskColumns(): Promise<void> {
  if (taskColumnsInitialized) return;
  try {
    await db.execute(sql`
      ALTER TABLE tasks 
      ADD COLUMN IF NOT EXISTS agreed_price integer;
    `);
    taskColumnsInitialized = true;
  } catch {
    taskColumnsInitialized = true;
  }
}

/**
 * 1. Submit, Update, or Revise a Tasker Offer / Quote
 */
async function handleApplicationSubmission(
  prevState: ApplicationActionResult | null,
  formData: FormData,
): Promise<ApplicationActionResult> {
  await ensureApplicationColumns();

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

  // 🛡️ Anti-circumvention validation
  const contentCheck = validatePreEscrowContent(proposal);
  if (!contentCheck.isValid || !contentCheck.isClean) {
    return {
      success: false,
      error:
        contentCheck.error ||
        contentCheck.errorMessage ||
        "Offers cannot contain direct phone numbers, email addresses, WhatsApp links, or social media handles.",
    };
  }

  const platformFee = Math.round(intPrice * PLATFORM_FEE_RATE);
  const netPayout = Math.round(intPrice * TASKER_PAYOUT_RATE);

  try {
    const taskResult = await db.execute(
      sql`SELECT id, customer_id, status, title FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );

    const taskRows = extractRows<Record<string, unknown>>(taskResult);
    if (taskRows.length === 0) {
      return { success: false, error: "Task not found or has been removed." };
    }

    const taskRow = taskRows[0];
    const taskOwnerId = String(
      taskRow.customer_id || taskRow.customerId || "",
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
        error: "This task is no longer accepting new or modified offers.",
      };
    }

    const existingOfferResult = await db.execute(
      sql`SELECT id, status, proposed_price, 
                 COALESCE(revision_count, 0) AS revision_count,
                 rejection_reason
          FROM applications 
          WHERE task_id = ${taskId} AND tasker_id = ${user.id} 
          LIMIT 1`,
    );
    const existingOfferRows = extractRows<{
      id: string;
      status: string;
      proposed_price: number | string;
      revision_count: number;
      rejection_reason: string | null;
    }>(existingOfferResult);

    const isExisting = existingOfferRows.length > 0;
    let isUpdate = false;
    let isRevision = false;
    let currentRevisionCount = 0;
    let previousPrice = 0;

    if (isExisting) {
      const existing = existingOfferRows[0];
      const currentStatus = String(existing.status || "").toLowerCase();
      const rejectionReason = String(existing.rejection_reason || "").toLowerCase();
      currentRevisionCount = Number(existing.revision_count || 0);
      previousPrice = Number(existing.proposed_price || 0);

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

      if (rejectionReason === "not_a_fit" || rejectionReason === "declined_permanently") {
        return {
          success: false,
          error: "The client has declined this offer and closed applications from your profile for this task.",
        };
      }

      if (currentStatus === "rejected") {
        if (currentRevisionCount >= MAX_REVISIONS) {
          return {
            success: false,
            error: `You have reached the maximum allowed number of revisions (${MAX_REVISIONS}) for this task.`,
          };
        }
        isRevision = true;
        currentRevisionCount += 1;
      } else {
        isUpdate = true;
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
            revision_count,
            rejection_reason,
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
            ${currentRevisionCount},
            NULL,
            NOW(),
            NOW()
          )
          ON CONFLICT (task_id, tasker_id)
          DO UPDATE SET
            proposed_price = EXCLUDED.proposed_price,
            proposal = EXCLUDED.proposal,
            estimated_duration = EXCLUDED.estimated_duration,
            status = 'pending',
            revision_count = ${currentRevisionCount},
            rejection_reason = NULL,
            updated_at = NOW()
          RETURNING id`,
    );

    const insRows = extractRows<{ id: string }>(result);
    const applicationId = insRows[0]?.id ? String(insRows[0].id) : undefined;

    try {
      const notifTitle = isRevision
        ? `Revised Offer from ${user.name || "A Tasker"}`
        : isUpdate
          ? `Updated Offer from ${user.name || "A Tasker"}`
          : `New Offer from ${user.name || "A Tasker"}`;

      const notifBody = isRevision
        ? `${user.name || "A Tasker"} submitted a revised counter-offer of ₦${intPrice.toLocaleString()} (was ₦${previousPrice.toLocaleString()}) for "${taskRow.title || "your task"}".`
        : isUpdate
          ? `${user.name || "A Tasker"} updated their offer to ₦${intPrice.toLocaleString()} for "${taskRow.title || "your task"}".`
          : `${user.name || "A Tasker"} submitted an offer of ₦${intPrice.toLocaleString()} for "${taskRow.title || "your task"}".`;

      const notifData = JSON.stringify({
        taskId,
        applicationId,
        taskerName: user.name || "A Tasker",
        taskerImage: user.image || null,
        isRevision,
        revisionCount: currentRevisionCount,
        link: `/my-tasks/${taskId}/applicants`,
      });

      await db.execute(
        sql`INSERT INTO notifications (
              user_id,
              title,
              body,
              type,
              data,
              is_read,
              created_at
            )
            VALUES (
              ${taskOwnerId},
              ${notifTitle},
              ${notifBody},
              ${isRevision ? "quote_revised" : isUpdate ? "quote_updated" : "quote_received"},
              ${notifData}::jsonb,
              false,
              NOW()
            )`,
      );
    } catch (notifErr) {
      console.warn("Notification insert skipped on offer submission:", notifErr);
    }

    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/tasks/${taskId}/make-offer`);
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}/applicants`);
    revalidatePath("/my-applications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/notifications");

    const message = isRevision
      ? `Your revised counter-offer of ₦${intPrice.toLocaleString()} has been sent to the client.`
      : isUpdate
        ? "Your offer has been updated successfully."
        : "Your offer has been submitted successfully.";

    return {
      success: true,
      applicationId,
      taskId,
      isUpdate,
      isRevision,
      revisionCount: currentRevisionCount,
      price: intPrice,
      platformFee,
      netPayout,
      message,
    };
  } catch (error: unknown) {
    console.error("[SUBMIT_APPLICATION_ERROR]:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to submit offer.",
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
  // Ensure both applications and tasks tables have the necessary columns
  await ensureApplicationColumns();
  await ensureTaskColumns();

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
      sql`SELECT id, customer_id, status, title, description, due_date 
          FROM tasks 
          WHERE id = ${taskId} 
          LIMIT 1`,
    );
    const taskRows = extractRows<{
      id: string;
      customer_id: string;
      status: string;
      title: string;
      description: string | null;
      due_date: string | Date | null;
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

    // 2. Fetch Selected Application
    const appResult = await db.execute(
      sql`SELECT id, task_id, tasker_id, proposed_price, proposal, status 
          FROM applications 
          WHERE id = ${applicationId} AND task_id = ${taskId} 
          LIMIT 1`,
    );
    const appRows = extractRows<{
      id: string;
      task_id: string;
      tasker_id: string;
      proposed_price: number | string;
      proposal: string | null;
      status: string;
    }>(appResult);

    if (appRows.length === 0) {
      return { success: false, error: "Selected quote was not found." };
    }

    const application = appRows[0];
    const agreedPrice = Math.round(Number(application.proposed_price || 0));

    // 3. Find competing taskers on this task
    const otherAppsResult = await db.execute(
      sql`SELECT id, tasker_id 
          FROM applications 
          WHERE task_id = ${taskId} 
            AND id != ${applicationId} 
            AND status = 'pending'`,
    );
    const otherApplicants = extractRows<{ id: string; tasker_id: string }>(
      otherAppsResult,
    );

    // 4. Update Task with assigned_to_id AND agreed_price (Now safe with ensureTaskColumns!)
    await db.execute(
      sql`UPDATE tasks 
          SET assigned_to_id = ${application.tasker_id},
              status = 'assigned',
              agreed_price = ${agreedPrice},
              updated_at = NOW() 
          WHERE id = ${taskId}`,
    );

    // 5. Mark accepted application
    await db.execute(
      sql`UPDATE applications 
          SET status = 'accepted', updated_at = NOW() 
          WHERE id = ${applicationId}`,
    );

    // 6. Mark competing applications as rejected
    await db.execute(
      sql`UPDATE applications 
          SET status = 'rejected', 
              rejection_reason = 'competitor_selected',
              updated_at = NOW() 
          WHERE task_id = ${taskId} AND id != ${applicationId}`,
    );

    // 7. Create or update Booking record
    const agreedScope =
      application.proposal?.trim() ||
      task.description?.trim() ||
      task.title ||
      "Standard task specification agreed during quote acceptance.";

    const bookingResult = await db.execute(
      sql`INSERT INTO bookings (
            task_id,
            application_id,
            tasker_id,
            customer_id,
            agreed_price,
            agreed_scope,
            currency,
            status,
            created_at,
            updated_at
          )
          VALUES (
            ${taskId},
            ${applicationId},
            ${application.tasker_id},
            ${task.customer_id},
            ${agreedPrice},
            ${agreedScope},
            'NGN',
            'awaiting_payment',
            NOW(),
            NOW()
          )
          RETURNING id`,
    );

    const bookingRows = extractRows<{ id: string }>(bookingResult);
    const bookingId = bookingRows[0]?.id ? String(bookingRows[0].id) : undefined;

    // 8. Log booking creation event
    if (bookingId) {
      try {
        await db.execute(
          sql`INSERT INTO booking_events (
                booking_id,
                actor_id,
                event_type,
                description,
                metadata,
                created_at
              )
              VALUES (
                ${bookingId},
                ${user.id},
                'booking.created',
                ${`Tasker hired at agreed price of ₦${agreedPrice.toLocaleString()}. Escrow awaiting deposit.`},
                ${JSON.stringify({ applicationId, agreedPrice })}::jsonb,
                NOW()
              )`,
        );
      } catch (evtErr) {
        console.warn("Booking event skipped:", evtErr);
      }
    }

    // 9. In-App Notifications
    try {
      const hiredData = JSON.stringify({
        taskId,
        bookingId,
        agreedPrice,
        link: `/tasker/dashboard`,
      });
      await db.execute(
        sql`INSERT INTO notifications (
              user_id,
              title,
              body,
              type,
              data,
              is_read,
              created_at
            )
            VALUES (
              ${application.tasker_id},
              'Congratulations! You have been hired 🎉',
              ${`Your quote for "${task.title}" was accepted at ₦${agreedPrice.toLocaleString()}. Escrow is being funded.`},
              'quote_accepted',
              ${hiredData}::jsonb,
              false,
              NOW()
            )`,
      );

      for (const unselected of otherApplicants) {
        const rejectedData = JSON.stringify({
          taskId,
          link: `/tasks`,
        });
        await db.execute(
          sql`INSERT INTO notifications (
                user_id,
                title,
                body,
                type,
                data,
                is_read,
                created_at
              )
              VALUES (
                ${unselected.tasker_id},
                'Task Update',
                ${`Another tasker was selected for "${task.title}". Keep exploring open tasks!`},
                'quote_rejected',
                ${rejectedData}::jsonb,
                false,
                NOW()
              )`,
        );
      }
    } catch (notifErr) {
      console.warn("Notification skipped:", notifErr);
    }

    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}/applicants`);
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/notifications");

    return {
      success: true,
      taskId,
      applicationId,
      bookingId,
      price: agreedPrice,
      redirectUrl: bookingId ? `/checkout/escrow?bookingId=${bookingId}` : `/dashboard`,
      message: `Tasker hired at agreed price of ₦${agreedPrice.toLocaleString()}. Proceed to escrow checkout.`,
    };
  } catch (error: unknown) {
    console.error("[ACCEPT_APPLICATION_ERROR]:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to hire tasker.",
    };
  }
}

/**
 * 3. Reject a Quote (Client Action)
 */
export async function rejectApplicationAction(
  formDataOrPrevState: unknown,
  maybeFormData?: FormData,
): Promise<ApplicationActionResult> {
  await ensureApplicationColumns();

  const formData =
    maybeFormData instanceof FormData
      ? maybeFormData
      : formDataOrPrevState instanceof FormData
        ? formDataOrPrevState
        : null;

  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Please sign in to manage proposals." };
  }

  const taskId = String(formData?.get("taskId") || "").trim();
  const applicationId = String(formData?.get("applicationId") || "").trim();

  const reason = String(
    formData?.get("reason") || formData?.get("declineReason") || "other",
  )
    .trim()
    .toLowerCase();

  const feedback = String(
    formData?.get("feedback") || formData?.get("note") || "",
  ).trim();

  if (!taskId || !applicationId) {
    return { success: false, error: "Missing required reference ID." };
  }

  if (feedback) {
    const feedbackCheck = validatePreEscrowContent(feedback);
    if (!feedbackCheck.isValid || !feedbackCheck.isClean) {
      return {
        success: false,
        error: "Decline notes cannot contain direct contact numbers or off-platform payment info.",
      };
    }
  }

  try {
    const taskResult = await db.execute(
      sql`SELECT id, customer_id, title FROM tasks WHERE id = ${taskId} LIMIT 1`,
    );
    const taskRows = extractRows<{ id: string; customer_id: string; title: string }>(taskResult);
    if (taskRows.length === 0 || taskRows[0].customer_id !== user.id) {
      return { success: false, error: "Unauthorized access." };
    }

    const appResult = await db.execute(
      sql`SELECT id, tasker_id, revision_count FROM applications WHERE id = ${applicationId} LIMIT 1`,
    );
    const appRows = extractRows<{ id: string; tasker_id: string; revision_count: number }>(appResult);
    if (appRows.length === 0) {
      return { success: false, error: "Proposal not found." };
    }

    const taskerId = appRows[0].tasker_id;
    const canRevise = reason !== "not_a_fit" && Number(appRows[0].revision_count || 0) < MAX_REVISIONS;

    await db.execute(
      sql`UPDATE applications 
          SET status = 'rejected', 
              rejection_reason = ${reason},
              updated_at = NOW() 
          WHERE id = ${applicationId} AND task_id = ${taskId}`,
    );

    try {
      let notifTitle = "Offer Status Update";
      let notifBody = `Your quote for "${taskRows[0].title}" was declined by the client.`;

      if (reason === "price_too_high") {
        notifTitle = "Quote Declined - Price Exceeds Budget";
        notifBody = feedback
          ? `Your quote for "${taskRows[0].title}" was declined: "${feedback}". You can submit a revised offer.`
          : `Your quote for "${taskRows[0].title}" was declined as it exceeds the client's budget. You are invited to submit a revised offer.`;
      } else if (reason === "timing_mismatch") {
        notifTitle = "Quote Declined - Schedule Conflict";
        notifBody = feedback
          ? `Your quote for "${taskRows[0].title}" was declined: "${feedback}".`
          : `Your quote for "${taskRows[0].title}" was declined due to timing/schedule availability.`;
      } else if (reason === "not_a_fit") {
        notifTitle = "Offer Declined";
        notifBody = `Your quote for "${taskRows[0].title}" was declined. The client is exploring other profiles for this task.`;
      }

      const notifData = JSON.stringify({
        taskId,
        applicationId,
        reason,
        canRevise,
        link: canRevise ? `/tasks/${taskId}` : "/tasks",
      });

      await db.execute(
        sql`INSERT INTO notifications (
              user_id,
              title,
              body,
              type,
              data,
              is_read,
              created_at
            )
            VALUES (
              ${taskerId},
              ${notifTitle},
              ${notifBody},
              'quote_rejected',
              ${notifData}::jsonb,
              false,
              NOW()
            )`,
      );
    } catch (notifErr) {
      console.warn("Notification skipped:", notifErr);
    }

    revalidatePath(`/my-tasks/${taskId}/applicants`);
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/notifications");
    revalidatePath("/tasker/dashboard");

    return {
      success: true,
      message: canRevise
        ? "Quote declined. The tasker has been invited to submit a counter-offer."
        : "Quote declined permanently.",
    };
  } catch (error) {
    console.error("[REJECT_APPLICATION_ERROR]:", error);
    return { success: false, error: "Failed to decline quote." };
  }
}

/**
 * 4. Withdraw an Offer (Tasker Action)
 */
export async function withdrawApplicationAction(
  formData: FormData,
): Promise<ApplicationActionResult> {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Please sign in to manage your proposals." };
  }

  const taskId = String(formData.get("taskId") || "").trim();
  const applicationId = String(formData.get("applicationId") || "").trim();

  if (!taskId && !applicationId) {
    return { success: false, error: "Missing task or application reference ID." };
  }

  try {
    const result = await db.execute(
      sql`UPDATE applications 
          SET status = 'withdrawn', updated_at = NOW() 
          WHERE (id = ${applicationId} OR (task_id = ${taskId} AND tasker_id = ${user.id}))
            AND tasker_id = ${user.id}
            AND status IN ('pending', 'rejected')
          RETURNING id`,
    );

    const rows = extractRows(result);
    if (rows.length === 0) {
      return {
        success: false,
        error: "Offer not found or cannot be withdrawn.",
      };
    }

    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/my-applications");
    revalidatePath("/tasker/dashboard");

    return { success: true, message: "Your offer has been withdrawn." };
  } catch (error) {
    console.error("[WITHDRAW_APPLICATION_ERROR]:", error);
    return { success: false, error: "Failed to withdraw offer." };
  }
}

export interface TaskerQuoteItem {
  id: string;
  taskId: string;
  taskTitle: string;
  category: string;
  location: string;
  clientBudget: number;
  quotedAmount: number;
  proposal: string;
  estimatedDuration: string;
  status: "pending" | "accepted" | "rejected" | "withdrawn" | string;
  revisionCount: number;
  rejectionReason: string | null;
  createdAt: string;
}

/**
 * Fetch all quotes submitted by the current authenticated tasker
 */
export async function getMyTaskerQuotesAction(): Promise<{
  success: boolean;
  quotes: TaskerQuoteItem[];
  error?: string;
}> {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return {
        success: false,
        quotes: [],
        error: "Please sign in to view your quotes.",
      };
    }

    // 1. We use LEFT JOIN so quotes are NEVER dropped if task details change
    // 2. We use ::text casting so UUID vs String comparisons never fail
    // 3. We use to_jsonb(t) so it never crashes if tasks.budget is named target_budget
    const result = await db.execute(sql`
      SELECT 
        a.id,
        a.task_id AS "taskId",
        a.proposed_price AS "quotedAmount",
        a.proposal,
        a.estimated_duration AS "estimatedDuration",
        a.status,
        COALESCE(a.revision_count, 0) AS "revisionCount",
        a.rejection_reason AS "rejectionReason",
        a.created_at AS "createdAt",
        COALESCE(t.title, 'Untitled Task') AS "taskTitle",
        COALESCE(to_jsonb(t)->>'category', to_jsonb(t)->>'category_name', 'General') AS "category",
        COALESCE(to_jsonb(t)->>'location', to_jsonb(t)->>'address', 'Nigeria') AS "location",
        COALESCE(
          NULLIF(to_jsonb(t)->>'budget', '')::numeric,
          NULLIF(to_jsonb(t)->>'target_budget', '')::numeric,
          NULLIF(to_jsonb(t)->>'estimated_budget', '')::numeric,
          0
        ) AS "clientBudget"
      FROM applications a
      LEFT JOIN tasks t ON a.task_id::text = t.id::text
      WHERE a.tasker_id::text = ${String(user.id)}::text
      ORDER BY a.created_at DESC
      LIMIT 30
    `);

    const rows = extractRows<Record<string, unknown>>(result);

    const quotes: TaskerQuoteItem[] = rows.map((r) => ({
      id: String(r.id),
      taskId: String(r.taskId || ""),
      taskTitle: String(r.taskTitle || "Untitled Task"),
      category: String(r.category || "General"),
      location: String(r.location || "Nigeria"),
      clientBudget: Number(r.clientBudget) || 0,
      quotedAmount: Number(r.quotedAmount) || 0,
      proposal: String(r.proposal || ""),
      estimatedDuration: String(r.estimatedDuration || "1 day"),
      status: String(r.status || "pending").toLowerCase(),
      revisionCount: Number(r.revisionCount) || 0,
      rejectionReason: r.rejectionReason ? String(r.rejectionReason) : null,
      createdAt: r.createdAt
        ? new Date(String(r.createdAt)).toLocaleDateString("en-NG", {
            month: "short",
            day: "numeric",
          })
        : "Recently",
    }));

    return {
      success: true,
      quotes,
    };
  } catch (error: unknown) {
    console.error("[GET_MY_TASKER_QUOTES_ERROR]:", error);
    return {
      success: false,
      quotes: [],
      error: error instanceof Error ? error.message : "Failed to load quotes from database.",
    };
  }
}
export const submitApplicationAction = handleApplicationSubmission;
export const submitQuoteAction = handleApplicationSubmission;
export const hireTaskerAction = acceptApplicationAction;