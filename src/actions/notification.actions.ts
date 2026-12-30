// src/actions/notification.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { notifications, applications, tasks, users } from "@/db/schema";
import { eq, and, desc, count } from "drizzle-orm";

export interface DBNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
  roleContext?: "customer" | "tasker" | "all";
  taskerName?: string | null;
  taskerImage?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Fetch all notifications for the current user
 */
export async function getUserNotifications(
  providedUserId?: string,
  role?: "customer" | "tasker" | string,
): Promise<DBNotification[]> {
  let userId = providedUserId;
  if (!userId) {
    const user = await getCurrentUser();
    userId = user?.id;
  }
  if (!userId) return [];

  const resultList: DBNotification[] = [];

  // 1. Direct notifications from notifications table
  try {
    const records = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    for (const r of records) {
      const rawData = (r.data || {}) as Record<string, unknown>;

      const link =
        typeof rawData.link === "string"
          ? rawData.link
          : typeof rawData.url === "string"
            ? rawData.url
            : null;

      const taskerName =
        typeof rawData.taskerName === "string" ? rawData.taskerName : null;
      const taskerImage =
        typeof rawData.taskerImage === "string" ? rawData.taskerImage : null;

      resultList.push({
        id: String(r.id),
        title: r.title,
        message: r.body,
        type: r.type,
        isRead: Boolean(r.isRead),
        link,
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
        roleContext: "all",
        taskerName,
        taskerImage,
        metadata: Object.keys(rawData).length > 0 ? rawData : null,
      });
    }
  } catch (error) {
    console.error("Failed to query notifications table:", error);
  }

  // 2. CUSTOMER: If customer, also surface pending applications on their tasks
  if (role === "customer" || !role || role === "all") {
    try {
      const pendingApps = await db
        .select({
          id: applications.id,
          taskId: applications.taskId,
          proposedPrice: applications.proposedPrice,
          createdAt: applications.createdAt,
          taskTitle: tasks.title,
          taskerName: users.name,
          taskerImage: users.image,
        })
        .from(applications)
        .innerJoin(tasks, eq(applications.taskId, tasks.id))
        .leftJoin(users, eq(applications.taskerId, users.id))
        .where(
          and(
            eq(tasks.customerId, userId),
            eq(applications.status, "pending"),
          ),
        )
        .orderBy(desc(applications.createdAt))
        .limit(10);

      for (const row of pendingApps) {
        const alreadyExists = resultList.some(
          (n) => n.id === `app-${row.id}` || n.link === `/tasks/${row.taskId}`,
        );

        if (!alreadyExists) {
          const taskerDisplayName = row.taskerName?.trim() || "A Tasker";
          resultList.unshift({
            id: `app-${row.id}`,
            title: `New Quote from ${taskerDisplayName}`,
            message: `${taskerDisplayName} submitted an offer of ₦${Number(row.proposedPrice).toLocaleString()} for "${row.taskTitle}". Click to review their proposal.`,
            type: "quote",
            isRead: false,
            link: `/tasks/${row.taskId}`,
            createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
            roleContext: "customer",
            taskerName: row.taskerName,
            taskerImage: row.taskerImage,
            metadata: {
              taskId: row.taskId,
              taskTitle: row.taskTitle,
              taskerName: row.taskerName,
              taskerImage: row.taskerImage,
            },
          });
        }
      }
    } catch (err) {
      console.warn("Could not fetch customer pending apps:", err);
    }
  }

  return resultList.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/**
 * Get count of unread notifications for badge rendering
 */
export async function getUnreadNotificationCount(
providedUserId?: string, p0?: string,
): Promise<number> {
  let userId = providedUserId;
  if (!userId) {
    const user = await getCurrentUser();
    userId = user?.id;
  }
  if (!userId) return 0;

  try {
    const [notifCountRes] = await db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), eq(notifications.isRead, false)),
      );

    return Number(notifCountRes?.total ?? 0);
  } catch (error) {
    console.error("Failed to count unread notifications:", error);
    return 0;
  }
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    if (!notificationId.startsWith("app-") && !notificationId.startsWith("tasker-")) {
      await db
        .update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, user.id),
          ),
        );
    }

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to mark notification read:", error);
    return { success: false };
  }
}

/**
 * Mark all user notifications as read
 */
export async function markAllNotificationsAsRead() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(notifications.userId, user.id));

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to mark all notifications read:", error);
    return { success: false };
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    if (!notificationId.startsWith("app-") && !notificationId.startsWith("tasker-")) {
      await db
        .delete(notifications)
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, user.id),
          ),
        );
    }

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete notification:", error);
    return { success: false };
  }
}

/**
 * Clear all read notifications
 */
export async function clearAllReadNotifications() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    await db
      .delete(notifications)
      .where(
        and(eq(notifications.userId, user.id), eq(notifications.isRead, true)),
      );

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to clear read notifications:", error);
    return { success: false };
  }
}