"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, and, desc, count } from "drizzle-orm";

export interface DBNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export async function getUserNotifications(providedUserId?: string): Promise<DBNotification[]> {
  let userId = providedUserId;
  if (!userId) {
    const user = await getCurrentUser();
    userId = user?.id;
  }
  if (!userId) return [];

  try {
    const records = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    return records.map((r: Record<string, unknown>) => {
      const message =
        typeof r.content === "string"
          ? r.content
          : typeof r.body === "string"
          ? r.body
          : typeof r.message === "string"
          ? r.message
          : typeof r.title === "string"
          ? r.title
          : "";

      const link =
        typeof r.link === "string"
          ? r.link
          : typeof r.actionUrl === "string"
          ? r.actionUrl
          : typeof r.url === "string"
          ? r.url
          : null;

      const isRead =
        typeof r.isRead === "boolean"
          ? r.isRead
          : typeof r.read === "boolean"
          ? r.read
          : false;

      const createdAt =
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : typeof r.createdAt === "string"
          ? r.createdAt
          : new Date().toISOString();

      return {
        id: String(r.id),
        title: String(r.title ?? "Notification"),
        message,
        type: String(r.type ?? "system"),
        isRead,
        link,
        createdAt,
      };
    });
  } catch (error) {
    console.error("Failed to fetch user notifications:", error);
    return [];
  }
}

export async function getUnreadNotificationCount(): Promise<number> {
  const user = await getCurrentUser();
  if (!user?.id) return 0;

  try {
    const [result] = await db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, user.id),
          eq(notifications.isRead, false)
        )
      );

    return Number(result?.total ?? 0);
  } catch (error) {
    console.error("Failed to count unread notifications:", error);
    return 0;
  }
}

export async function markNotificationAsRead(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, user.id)
        )
      );

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to mark notification as read:", error);
    return { success: false, error: "Database update failed" };
  }
}

export async function markAllNotificationsAsRead() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, user.id));

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to mark all notifications as read:", error);
    return { success: false, error: "Database update failed" };
  }
}

export async function deleteNotification(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    await db
      .delete(notifications)
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, user.id)
        )
      );

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete notification:", error);
    return { success: false, error: "Database deletion failed" };
  }
}

export async function clearAllReadNotifications() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    await db
      .delete(notifications)
      .where(
        and(
          eq(notifications.userId, user.id),
          eq(notifications.isRead, true)
        )
      );

    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to clear read notifications:", error);
    return { success: false, error: "Database deletion failed" };
  }
}