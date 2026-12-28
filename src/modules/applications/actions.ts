"use server";

import { db } from "@/db";
import { applications, tasks } from "@/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

/**
 * Server action to decline/reject an tasker's application/quote for a task.
 * Only the customer who owns the task is authorized to reject bids.
 */
export async function rejectApplicationAction(
  applicationId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized. Please sign in." };
    }

    if (!applicationId) {
      return { success: false, error: "Invalid application ID." };
    }

    // 1. Fetch application and verify task customer ownership
    const [appRecord] = await db
      .select({
        id: applications.id,
        taskId: applications.taskId,
        status: applications.status,
        taskCustomerId: tasks.customerId,
      })
      .from(applications)
      .innerJoin(tasks, eq(applications.taskId, tasks.id))
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!appRecord) {
      return { success: false, error: "Application not found." };
    }

    if (appRecord.taskCustomerId !== session.user.id) {
      return {
        success: false,
        error: "Forbidden. You do not have permission to manage this task.",
      };
    }

    if (appRecord.status === "accepted") {
      return {
        success: false,
        error: "Cannot reject an application that has already been accepted.",
      };
    }

    // 2. Update status to rejected
    await db
      .update(applications)
      .set({
        status: "rejected",
        updatedAt: new Date(),
      })
      .where(eq(applications.id, applicationId));

    // 3. Revalidate applicant review & task views
    revalidatePath(`/my-tasks/${appRecord.taskId}`);
    revalidatePath(`/my-tasks/${appRecord.taskId}/applicants`);
    revalidatePath(`/tasks/${appRecord.taskId}`);

    return { success: true };
  } catch (err: unknown) {
    console.error("Error rejecting application:", err);
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

export type WithdrawApplicationInput = string | { applicationId: string };

/**
 * Server action for an tasker to withdraw their submitted quote/bid from a task.
 * Only the tasker who submitted the application can withdraw it.
 */
export async function withdrawApplicationAction(
  input: WithdrawApplicationInput,
): Promise<{ success: boolean; error?: string }> {
  try {
    const applicationId =
      typeof input === "string" ? input : input?.applicationId;

    if (!applicationId) {
      return { success: false, error: "Application ID is required." };
    }

    const session = await auth();

    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized. Please sign in." };
    }

    // 1. Fetch application and verify tasker ownership
    const [appRecord] = await db
      .select({
        id: applications.id,
        taskId: applications.taskId,
        taskerId: applications.taskerId,
        status: applications.status,
      })
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!appRecord) {
      return { success: false, error: "Application not found." };
    }

    if (appRecord.taskerId !== session.user.id) {
      return {
        success: false,
        error: "Forbidden. You can only withdraw your own applications.",
      };
    }

    if (appRecord.status === "accepted") {
      return {
        success: false,
        error: "Cannot withdraw a quote that has already been accepted.",
      };
    }

    if (appRecord.status === "withdrawn") {
      return {
        success: false,
        error: "This application has already been withdrawn.",
      };
    }

    // 2. Update status to withdrawn
    await db
      .update(applications)
      .set({
        status: "withdrawn",
        updatedAt: new Date(),
      })
      .where(eq(applications.id, applicationId));

    // 3. Revalidate paths for tasker and customer views
    revalidatePath(`/tasks/${appRecord.taskId}`);
    revalidatePath(`/my-tasks/${appRecord.taskId}/applicants`);
    revalidatePath("/my-applications");
    revalidatePath("/proposals");

    return { success: true };
  } catch (err: unknown) {
    console.error("Error withdrawing application:", err);
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to withdraw application.",
    };
  }
}
