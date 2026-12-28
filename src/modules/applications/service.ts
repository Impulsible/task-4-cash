/* eslint-disable @typescript-eslint/no-unused-vars */
import { db } from "@/db";
import {
  applications,
  tasks,
  users,
  categories,
  taskerProfiles,
} from "@/db/schema";
import { eq, and, desc, ne } from "drizzle-orm";

export interface SubmitApplicationInput {
  taskId: string;
  taskerId: string;
  proposedPrice: number | string;
  estimatedDuration?: string | null;
  proposal?: string | null;
  message?: string | null;
  currency?: string | null;
}

export async function createApplication(input: SubmitApplicationInput) {
  const price = Math.round(Number(input.proposedPrice));
  const proposalText =
    input.proposal?.trim() ||
    input.message?.trim() ||
    "Ready to complete this job as specified.";
  const currency = input.currency || "NGN";

  return await db.transaction(async (tx) => {
    // 1. Verify task exists & allows applications
    const [task] = await tx
      .select({
        id: tasks.id,
        customerId: tasks.customerId,
        status: tasks.status,
      })
      .from(tasks)
      .where(eq(tasks.id, input.taskId))
      .limit(1);

    if (!task) {
      throw new Error("Task not found");
    }

    if (task.status !== "open" && task.status !== "reviewing_applications") {
      throw new Error("This task is no longer accepting quotes.");
    }

    if (task.customerId === input.taskerId) {
      throw new Error("You cannot apply to your own task.");
    }

    // 2. Check for an existing application from this tasker
    const [existing] = await tx
      .select({ id: applications.id, status: applications.status })
      .from(applications)
      .where(
        and(
          eq(applications.taskId, input.taskId),
          eq(applications.taskerId, input.taskerId),
        ),
      )
      .limit(1);

    let applicationRecord;

    if (existing) {
      if (existing.status === "accepted") {
        throw new Error("You have already been hired for this task.");
      }
      if (existing.status === "pending") {
        throw new Error(
          "You have already submitted a pending quote for this task.",
        );
      }

      // Re-activate a previously withdrawn/rejected bid
      const [updated] = await tx
        .update(applications)
        .set({
          proposedPrice: price,
          currency,
          proposal: proposalText,
          estimatedDuration: input.estimatedDuration?.trim() || null,
          status: "pending",
          updatedAt: new Date(),
        })
        .where(eq(applications.id, existing.id))
        .returning();

      applicationRecord = updated;
    } else {
      // Create new application
      const [inserted] = await tx
        .insert(applications)
        .values({
          taskId: input.taskId,
          taskerId: input.taskerId,
          proposedPrice: price,
          currency,
          proposal: proposalText,
          estimatedDuration: input.estimatedDuration?.trim() || null,
          status: "pending",
        })
        .returning();

      applicationRecord = inserted;
    }

    // 3. Move task to 'reviewing_applications' if currently 'open'
    if (task.status === "open") {
      await tx
        .update(tasks)
        .set({
          status: "reviewing_applications",
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, input.taskId));
    }

    return applicationRecord;
  });
}

export const submitApplication = createApplication;

export async function withdrawApplication(
  applicationId: string,
  taskerId: string,
) {
  return await db.transaction(async (tx) => {
    const [app] = await tx
      .select()
      .from(applications)
      .where(
        and(
          eq(applications.id, applicationId),
          eq(applications.taskerId, taskerId),
        ),
      )
      .limit(1);

    if (!app) {
      throw new Error(
        "Application not found or you are not authorized to withdraw it",
      );
    }

    if (app.status !== "pending") {
      throw new Error(
        `Cannot withdraw an application with status: ${app.status}`,
      );
    }

    const [updated] = await tx
      .update(applications)
      .set({
        status: "withdrawn",
        updatedAt: new Date(),
      })
      .where(eq(applications.id, applicationId))
      .returning();

    return updated;
  });
}

export async function listApplicationsForTasker(taskerId: string) {
  return db
    .select({
      id: applications.id,
      taskId: applications.taskId,
      taskerId: applications.taskerId,
      proposedPrice: applications.proposedPrice,
      currency: applications.currency,
      estimatedDuration: applications.estimatedDuration,
      proposal: applications.proposal,
      status: applications.status,
      createdAt: applications.createdAt,
      updatedAt: applications.updatedAt,
      taskTitle: tasks.title,
      taskStatus: tasks.status,
      taskCity: tasks.city,
      taskState: tasks.state,
      taskBudgetMin: tasks.budgetMin,
      taskBudgetMax: tasks.budgetMax,
      categoryName: categories.name,
    })
    .from(applications)
    .leftJoin(tasks, eq(applications.taskId, tasks.id))
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(applications.taskerId, taskerId))
    .orderBy(desc(applications.createdAt));
}

export async function getTaskApplications(taskId: string) {
  return db
    .select({
      id: applications.id,
      taskId: applications.taskId,
      taskerId: applications.taskerId,
      proposedPrice: applications.proposedPrice,
      currency: applications.currency,
      estimatedDuration: applications.estimatedDuration,
      proposal: applications.proposal,
      status: applications.status,
      createdAt: applications.createdAt,
      taskerName: users.name,
      taskerAvatar: users.image,
      taskerPhone: users.phone,
      taskerHeadline: taskerProfiles.headline,
      taskerVerified: taskerProfiles.isVerified,
    })
    .from(applications)
    .leftJoin(users, eq(applications.taskerId, users.id))
    .leftJoin(taskerProfiles, eq(applications.taskerId, taskerProfiles.userId))
    .where(eq(applications.taskId, taskId))
    .orderBy(desc(applications.createdAt));
}

export async function getApplicationById(id: string) {
  const [app] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, id))
    .limit(1);

  return app ?? null;
}
