"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks, applications, bookings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export interface DeleteTaskResult {
  success: boolean;
  error?: string;
}

/**
 * Server Action to delete or cancel an open/draft task owned by the client.
 * Enforces ownership and guarantees no active escrow contracts are compromised.
 */
export async function deleteCustomerTask(taskId: string): Promise<DeleteTaskResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Authentication required." };
    }

    if (!taskId || typeof taskId !== "string") {
      return { success: false, error: "Invalid task ID." };
    }

    // 1. Fetch task and verify ownership
    const [task] = await db
      .select({
        id: tasks.id,
        customerId: tasks.customerId,
        status: tasks.status,
        assignedToId: tasks.assignedToId,
      })
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.customerId, user.id)))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found or unauthorized." };
    }

    // 2. Disallow deletion if task is assigned or locked in progress
    const cancellableStatuses = ["draft", "open", "reviewing_applications"];
    if (!cancellableStatuses.includes(String(task.status).toLowerCase()) || task.assignedToId) {
      return {
        success: false,
        error: "This task cannot be deleted because a tasker has already been assigned or work is in progress.",
      };
    }

    // 3. Verify no active bookings exist
    const existingBookings = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.taskId, taskId))
      .limit(1);

    if (existingBookings.length > 0) {
      return {
        success: false,
        error: "Cannot delete task with associated bookings.",
      };
    }

    // 4. Cascade delete quotes/proposals first, then delete task
    await db.delete(applications).where(eq(applications.taskId, taskId));
    await db.delete(tasks).where(eq(tasks.id, taskId));

    // 5. Revalidate affected routes
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    revalidatePath("/tasks");

    return { success: true };
  } catch (err) {
    console.error("[deleteCustomerTask Error]:", err);
    return {
      success: false,
      error: "Failed to delete task. Please try again.",
    };
  }
}