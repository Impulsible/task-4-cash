import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { tasks, categories, users } from "@/db/schema";
import type { CreateTaskInput, UpdateTaskInput } from "./schemas";
import { isEditableStatus, isCancellableStatus } from "./state-machine";

function parseMediaUrls(media: unknown): string[] {
  if (!media) return [];
  if (Array.isArray(media)) {
    return media
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter((url) => url.length > 0);
  }
  if (typeof media === "string") {
    const trimmed = media.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter((url) => url.length > 0);
        }
      } catch {}
    }
    if (trimmed.includes(",") && !trimmed.startsWith("data:")) {
      return trimmed
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [trimmed];
  }
  return [];
}

export async function getTaskById(taskId: string, userId?: string) {
  const result = await db
    .select({
      task: tasks,
      category: categories,
      user: {
        id: users.id,
        email: users.email,
      },
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .leftJoin(users, eq(tasks.customerId, users.id))
    .where(eq(tasks.id, taskId))
    .limit(1);

  if (!result || result.length === 0) {
    return null;
  }

  const { task, category, user } = result[0];

  if (userId && task.customerId !== userId) {
    return null;
  }

  return {
    ...task,
    category,
    user,
    mediaUrls: parseMediaUrls(task.mediaUrls),
  };
}

export async function getTaskForOwner(taskId: string, userId: string) {
  return getTaskById(taskId, userId);
}

export async function listUserTasks(userId: string) {
  const userTasks = await db
    .select({
      task: tasks,
      category: categories,
    })
    .from(tasks)
    .leftJoin(categories, eq(tasks.categoryId, categories.id))
    .where(eq(tasks.customerId, userId))
    .orderBy(desc(tasks.createdAt));

  return userTasks.map(({ task, category }) => ({
    ...task,
    category,
    mediaUrls: parseMediaUrls(task.mediaUrls),
  }));
}

export async function createTask(userId: string, input: CreateTaskInput) {
  const rawInput = input as Record<string, unknown>;
  const rawMedia = rawInput.mediaUrls || rawInput.images || [];
  const safeMedia = Array.isArray(rawMedia)
    ? rawMedia.map((m) => String(m).trim()).filter(Boolean)
    : [];

  const valuesToInsert: Record<string, unknown> = {
    customerId: userId,
    title: input.title,
    description: input.description,
    categoryId: input.categoryId || null,
    type: input.type || "physical",
    budgetMin: input.budgetMin != null ? String(input.budgetMin) : null,
    budgetMax: input.budgetMax != null ? String(input.budgetMax) : null,
    city: input.city || null,
    state: input.state || null,
    location: (rawInput.location as string) || null,
    mediaUrls: safeMedia,
    status: "open",
  };

  const [newTask] = await db
    .insert(tasks)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .values(valuesToInsert as any)
    .returning();

  return newTask;
}

export async function updateTask(
  taskId: string,
  userId: string,
  input: UpdateTaskInput,
) {
  const existing = await getTaskById(taskId, userId);
  if (!existing) {
    throw new Error("Task not found or access denied");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!isEditableStatus(existing.status as any)) {
    throw new Error(`Cannot edit a task in '${existing.status}' status`);
  }

  const rawInput = input as Record<string, unknown>;
  const valuesToUpdate: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) valuesToUpdate.title = input.title;
  if (input.description !== undefined)
    valuesToUpdate.description = input.description;
  if (input.categoryId !== undefined)
    valuesToUpdate.categoryId = input.categoryId;
  if (input.type !== undefined) valuesToUpdate.type = input.type;
  if (input.budgetMin !== undefined)
    valuesToUpdate.budgetMin =
      input.budgetMin != null ? String(input.budgetMin) : null;
  if (input.budgetMax !== undefined)
    valuesToUpdate.budgetMax =
      input.budgetMax != null ? String(input.budgetMax) : null;
  if (input.city !== undefined) valuesToUpdate.city = input.city;
  if (input.state !== undefined) valuesToUpdate.state = input.state;
  if (rawInput.location !== undefined)
    valuesToUpdate.location = rawInput.location;

  if (rawInput.mediaUrls !== undefined || rawInput.images !== undefined) {
    const rawMedia =
      rawInput.mediaUrls !== undefined ? rawInput.mediaUrls : rawInput.images;
    valuesToUpdate.mediaUrls = Array.isArray(rawMedia)
      ? rawMedia.map((m) => String(m).trim()).filter(Boolean)
      : existing.mediaUrls;
  }

  const [updated] = await db
    .update(tasks)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .set(valuesToUpdate as any)
    .where(and(eq(tasks.id, taskId), eq(tasks.customerId, userId)))
    .returning();

  return updated;
}

export async function publishTask(taskId: string, userId: string) {
  const existing = await getTaskById(taskId, userId);
  if (!existing) {
    throw new Error("Task not found or access denied");
  }

  const [published] = await db
    .update(tasks)
    .set({
      status: "open",
      publishedAt: new Date(),
      updatedAt: new Date(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)
    .where(and(eq(tasks.id, taskId), eq(tasks.customerId, userId)))
    .returning();

  return published;
}

export async function cancelTask(taskId: string, userId: string) {
  const existing = await getTaskById(taskId, userId);
  if (!existing) {
    throw new Error("Task not found or access denied");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!isCancellableStatus(existing.status as any)) {
    throw new Error(`Cannot cancel a task in '${existing.status}' status`);
  }

  const [cancelled] = await db
    .update(tasks)
    .set({
      status: "cancelled",
      updatedAt: new Date(),
    })
    .where(and(eq(tasks.id, taskId), eq(tasks.customerId, userId)))
    .returning();

  return cancelled;
}

export async function deleteTask(taskId: string, userId: string) {
  const existing = await getTaskById(taskId, userId);
  if (!existing) {
    throw new Error("Task not found or access denied");
  }

  await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.customerId, userId)));

  return { success: true };
}

export async function deleteDraft(taskId: string, userId: string) {
  return deleteTask(taskId, userId);
}