/* eslint-disable @typescript-eslint/no-unused-vars */
"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { notifications, tasks } from "@/db/schema";
import { eq, and, desc, count, sql } from "drizzle-orm";

export interface DBNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
  roleContext?: "customer" | "tasker" | "all";
}

export async function getUserNotifications(
  providedUserId?: string,
  role?: "customer" | "tasker" | string
): Promise<DBNotification[]> {
  let userId = providedUserId;
  if (!userId) {
    const user = await getCurrentUser();
    userId = user?.id;
  }
  if (!userId) return [];

  const resultList: DBNotification[] = [];

  // 1. Direct user notifications from notifications table
  try {
    const records = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(20);

    for (const r of records as Record<string, unknown>[]) {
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

      resultList.push({
        id: String(r.id),
        title: String(r.title ?? "Notification"),
        message,
        type: String(r.type ?? "system"),
        isRead,
        link,
        createdAt,
        roleContext: "all",
      });
    }
  } catch (error) {
    console.error("Failed to query notifications table:", error);
  }

  // 2. CUSTOMER: Fetch pending task applications (offers awaiting review)
  if (role === "customer" || !role || role === "all") {
    try {
      const offersRes = await db.execute<{
        id: string;
        taskId: string;
        taskTitle: string;
        createdAt: string | Date;
      }>(sql`
        SELECT 
          ta.id::text AS "id",
          t.id::text AS "taskId",
          t.title AS "taskTitle",
          COALESCE(ta.created_at, t.updated_at, NOW()) AS "createdAt"
        FROM task_applications ta
        JOIN tasks t ON t.id = ta.task_id
        WHERE t.customer_id = ${userId}
          AND ta.status = 'pending'
        ORDER BY "createdAt" DESC
        LIMIT 5
      `);

      const rows = Array.isArray(offersRes)
        ? offersRes
        : (offersRes as { rows?: Array<{ id: string; taskId: string; taskTitle: string; createdAt: string | Date }> })?.rows || [];

      for (const row of rows) {
        const alreadyExists = resultList.some(
          (n) => n.link?.includes(row.taskId) || n.id === `app-${row.id}`
        );

        if (!alreadyExists) {
          const createdAt =
            row.createdAt instanceof Date
              ? row.createdAt.toISOString()
              : typeof row.createdAt === "string"
              ? row.createdAt
              : new Date().toISOString();

          resultList.unshift({
            id: `app-${row.id}`,
            title: "Artisans have submitted quotes!",
            message: `Quotes ready for: "${row.taskTitle}". Review offers now.`,
            type: "quote_received",
            isRead: false,
            link: `/tasks/${row.taskId}`,
            createdAt,
            roleContext: "customer",
          });
        }
      }
    } catch {
      // Safe fallback if table structure is still migrating
    }
  }

  // 3. ARTISAN: Fetch accepted jobs
  if (role === "tasker" || role === "all") {
    try {
      const acceptedRes = await db.execute<{
        id: string;
        taskId: string;
        taskTitle: string;
        createdAt: string | Date;
      }>(sql`
        SELECT 
          ta.id::text AS "id",
          t.id::text AS "taskId",
          t.title AS "taskTitle",
          COALESCE(ta.created_at, t.updated_at, NOW()) AS "createdAt"
        FROM task_applications ta
        JOIN tasks t ON t.id = ta.task_id
        WHERE (ta.applicant_id = ${userId} OR ta.tasker_id = ${userId})
          AND ta.status = 'accepted'
        ORDER BY "createdAt" DESC
        LIMIT 5
      `);

      const rows = Array.isArray(acceptedRes)
        ? acceptedRes
        : (acceptedRes as { rows?: Array<{ id: string; taskId: string; taskTitle: string; createdAt: string | Date }> })?.rows || [];

      for (const row of rows) {
        const alreadyExists = resultList.some((n) => n.id === `artisan-${row.id}`);
        if (!alreadyExists) {
          const createdAt =
            row.createdAt instanceof Date
              ? row.createdAt.toISOString()
              : typeof row.createdAt === "string"
              ? row.createdAt
              : new Date().toISOString();

          resultList.unshift({
            id: `artisan-${row.id}`,
            title: "Quote Accepted! You're Hired 🎉",
            message: `Your quote for "${row.taskTitle}" was accepted. Escrow is funded.`,
            type: "quote_accepted",
            isRead: false,
            link: `/tasker/dashboard`,
            createdAt,
            roleContext: "tasker",
          });
        }
      }
    } catch {
      // Safe fallback
    }
  }

  return resultList.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getUnreadNotificationCount(
  providedUserId?: string,
  role?: "customer" | "tasker" | string
): Promise<number> {
  let userId = providedUserId;
  if (!userId) {
    const user = await getCurrentUser();
    userId = user?.id;
  }
  if (!userId) return 0;

  try {
    // 1. Direct unread count in notifications table
    const [notifCountRes] = await db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.isRead, false)
        )
      );
    let unreadTotal = Number(notifCountRes?.total ?? 0);

    // 2. Customer pending quote offers
    if (role === "customer" || !role) {
      try {
        const offerRes = await db.execute<{ total: number }>(sql`
          SELECT COUNT(*)::int AS "total"
          FROM task_applications ta
          JOIN tasks t ON t.id = ta.task_id
          WHERE t.customer_id = ${userId}
            AND ta.status = 'pending'
        `);
        const rows = Array.isArray(offerRes)
          ? offerRes
          : (offerRes as { rows?: Array<{ total: number }> })?.rows || [];
        const pendingOffers = Number(rows[0]?.total ?? 0);
        unreadTotal = Math.max(unreadTotal, pendingOffers);
      } catch {
        // Safe fallback
      }
    } else if (role === "tasker") {
      try {
        const artisanRes = await db.execute<{ total: number }>(sql`
          SELECT COUNT(*)::int AS "total"
          FROM task_applications ta
          WHERE (ta.applicant_id = ${userId} OR ta.tasker_id = ${userId})
            AND ta.status = 'accepted'
        `);
        const rows = Array.isArray(artisanRes)
          ? artisanRes
          : (artisanRes as { rows?: Array<{ total: number }> })?.rows || [];
        const acceptedTotal = Number(rows[0]?.total ?? 0);
        unreadTotal = Math.max(unreadTotal, acceptedTotal);
      } catch {
        // Safe fallback
      }
    }

    return unreadTotal;
  } catch (error) {
    console.error("Failed to count unread notifications:", error);
    return 0;
  }
}

export async function markNotificationAsRead(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    if (!notificationId.startsWith("app-") && !notificationId.startsWith("artisan-")) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, user.id)
          )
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
    console.error("Failed to mark all notifications read:", error);
    return { success: false };
  }
}

export async function deleteNotification(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    if (!notificationId.startsWith("app-") && !notificationId.startsWith("artisan-")) {
      await db
        .delete(notifications)
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, user.id)
          )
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
    return { success: false };
  }
}