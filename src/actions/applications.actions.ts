// src/actions/applications.actions.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { db } from "@/db";
import { applications, tasks } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function submitApplicationAction(formData: FormData) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Please sign in to submit a quote." };
    }

    const taskId = String(formData.get("taskId") || "").trim();
    const rawPrice = String(formData.get("price") || "").replace(
      /[^0-9.]/g,
      "",
    );
    const proposal = String(
      formData.get("proposal") || formData.get("coverLetter") || "",
    ).trim();

    if (!taskId) {
      return { success: false, error: "Invalid task identifier." };
    }

    const numericPrice = parseFloat(rawPrice);
    if (isNaN(numericPrice) || numericPrice <= 0) {
      return {
        success: false,
        error: "Please enter a valid price for your quote.",
      };
    }

    // Verify task exists
    const [task] = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found." };
    }

    // Check for existing application
    const [existing] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(
        and(
          eq(applications.taskId, taskId),
          eq(applications.taskerId, user.id),
        ),
      )
      .limit(1);

    if (existing) {
      // Update existing application with whole Naira price
      await db
        .update(applications)
        .set({
          price: numericPrice.toString(),
          proposal: proposal,
          status: "pending",
          updatedAt: new Date(),
        } as any)
        .where(eq(applications.id, existing.id));
    } else {
      // Insert new quote using whole Naira amount (never divided by 100)
      await db.insert(applications).values({
        taskId: taskId,
        taskerId: user.id,
        price: numericPrice.toString(),
        proposal: proposal,
        status: "pending",
      } as any);
    }

    revalidatePath("/my-applications");
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/dashboard");

    return {
      success: true,
      message: "Your quote has been submitted to the customer successfully.",
    };
  } catch (error) {
    console.error("[SUBMIT_APPLICATION_ERROR]:", error);
    return {
      success: false,
      error: "An error occurred while submitting your quote. Please try again.",
    };
  }
}
