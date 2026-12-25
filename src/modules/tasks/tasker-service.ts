import { db } from "@/db";
import { tasks, applications } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function checkTaskerApplicationStatus(taskId: string, taskerId: string) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!task) return { task: null, existingApplication: null };

  const [existingApplication] = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.taskId, taskId),
        eq(applications.taskerId, taskerId)
      )
    )
    .limit(1);

  return {
    task,
    existingApplication: existingApplication ?? null,
  };
}