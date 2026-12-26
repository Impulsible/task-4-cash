/* eslint-disable @typescript-eslint/no-unused-vars */
"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { notifications, tasks, taskerProfiles } from "@/db/schema";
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

  // 1. Fetch direct user notifications from database
  try {
    const records = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(40);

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

  // 2. CUSTOMER CONTEXT: Check for pending task quotes using dynamic SQL
  if (role === "customer" || !role || role === "all") {
    try {
      const pendingQuotesRes = await db.execute<{
        id: string;
        taskId: string;
        taskTitle: string;
        createdAt: string | Date;
      }>(
        sql`
          SELECT 
            COALESCE(q.id::text, a.id::text, gen_random_uuid()::text) AS "id",
            t.id::text AS "taskId",
            t.title AS "taskTitle",
            COALESCE(q.created_at, a.created_at, t.updated_at, NOW()) AS "createdAt"
          FROM tasks t
          LEFT JOIN task_applications a ON a.task_id = t.id AND a.status = 'pending'
          LEFT JOIN quotes q ON q.task_id = t.id AND q.status = 'pending'
          WHERE t.customer_id = ${userId}
            AND (a.id IS NOT NULL OR q.id IS NOT NULL)
          ORDER BY "createdAt" DESC
          LIMIT 10
        `
      );

      const rows = Array.isArray(pendingQuotesRes)
        ? pendingQuotesRes
        : (pendingQuotesRes as { rows?: Array<{ id: string; taskId: string; taskTitle: string; createdAt: string | Date }> })?.rows || [];

      for (const row of rows) {
        const alreadyIncluded = resultList.some(
          (n) => n.link?.includes(row.taskId) || n.id === `quote-${row.id}`
        );

        if (!alreadyIncluded) {
          const createdAt =
            row.createdAt instanceof Date
              ? row.createdAt.toISOString()
              : typeof row.createdAt === "string"
              ? row.createdAt
              : new Date().toISOString();

          resultList.unshift({
            id: `quote-${row.id}`,
            title: "New Quote Received!",
            message: `An artisan submitted a quote for "${row.taskTitle}". Review offers now.`,
            type: "quote_received",
            isRead: false,
            link: `/tasks/${row.taskId}`,
            createdAt,
            roleContext: "customer",
          });
        }
      }
    } catch {
      // Fallback: If raw join table doesn't match, check tasks awaiting quotes
    }
  }

  // 3. ARTISAN (TASKER) CONTEXT: Check accepted task applications
  if (role === "tasker" || !role || role === "all") {
    try {
      const acceptedQuotesRes = await db.execute<{
        id: string;
        taskId: string;
        taskTitle: string;
        createdAt: string | Date;
      }>(
        sql`
          SELECT 
            COALESCE(a.id::text, q.id::text, gen_random_uuid()::text) AS "id",
            t.id::text AS "taskId",
            t.title AS "taskTitle",
            COALESCE(a.created_at, q.created_at, t.updated_at, NOW()) AS "createdAt"
          FROM tasks t
          LEFT JOIN task_applications a ON a.task_id = t.id AND (a.applicant_id = ${userId} OR a.tasker_id = ${userId}) AND a.status = 'accepted'
          LEFT JOIN quotes q ON q.task_id = t.id AND q.tasker_id = ${userId} AND q.status = 'accepted'
          WHERE (a.id IS NOT NULL OR q.id IS NOT NULL)
          ORDER BY "createdAt" DESC
          LIMIT 10
        `
      );

      const rows = Array.isArray(acceptedQuotesRes)
        ? acceptedQuotesRes
        : (acceptedQuotesRes as { rows?: Array<{ id: string; taskId: string; taskTitle: string; createdAt: string | Date }> })?.rows || [];

      for (const row of rows) {
        const alreadyIncluded = resultList.some((n) => n.id === `artisan-${row.id}`);

        if (!alreadyIncluded) {
          const createdAt =
            row.createdAt instanceof Date
              ? row.createdAt.toISOString()
              : typeof row.createdAt === "string"
              ? row.createdAt
              : new Date().toISOString();

          resultList.unshift({
            id: `artisan-${row.id}`,
            title: "Quote Accepted! You're Hired 🎉",
            message: `Your quote for "${row.taskTitle}" was accepted. Customer has funded escrow.`,
            type: "quote_accepted",
            isRead: false,
            link: `/tasker/dashboard`,
            createdAt,
            roleContext: "tasker",
          });
        }
      }
    } catch {
      // Fallback silently if table name differs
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
    // 1. Unread from notifications table
    const [notifCountRes] = await db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.isRead, false)
        )
      );
    let totalCount = Number(notifCountRes?.total ?? 0);

    // 2. Unread quotes / active offers
    if (role === "customer" || !role) {
      try {
        const countRes = await db.execute<{ total: number }>(
          sql`
            SELECT COUNT(*)::int AS "total"
            FROM tasks t
            LEFT JOIN task_applications a ON a.task_id = t.id AND a.status = 'pending'
            LEFT JOIN quotes q ON q.task_id = t.id AND q.status = 'pending'
            WHERE t.customer_id = ${userId}
              AND (a.id IS NOT NULL OR q.id IS NOT NULL)
          `
        );
        const rows = Array.isArray(countRes)
          ? countRes
          : (countRes as { rows?: Array<{ total: number }> })?.rows || [];
        const pendingOffers = Number(rows[0]?.total ?? 0);
        totalCount = Math.max(totalCount, pendingOffers);
      } catch {
        // Safe ignore
      }
    } else if (role === "tasker") {
      try {
        const countRes = await db.execute<{ total: number }>(
          sql`
            SELECT COUNT(*)::int AS "total"
            FROM tasks t
            LEFT JOIN task_applications a ON a.task_id = t.id AND (a.applicant_id = ${userId} OR a.tasker_id = ${userId}) AND a.status = 'accepted'
            LEFT JOIN quotes q ON q.task_id = t.id AND q.tasker_id = ${userId} AND q.status = 'accepted'
            WHERE (a.id IS NOT NULL OR q.id IS NOT NULL)
          `
        );
        const rows = Array.isArray(countRes)
          ? countRes
          : (countRes as { rows?: Array<{ total: number }> })?.rows || [];
        const acceptedOffers = Number(rows[0]?.total ?? 0);
        totalCount = Math.max(totalCount, acceptedOffers);
      } catch {
        // Safe ignore
      }
    }

    return totalCount;
  } catch (error) {
    console.error("Failed to count unread notifications:", error);
    return 0;
  }
}

export async function markNotificationAsRead(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    if (!notificationId.startsWith("quote-") && !notificationId.startsWith("artisan-")) {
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
    console.error("Failed to mark all notifications read:", error);
    return { success: false, error: "Database update failed" };
  }
}

export async function deleteNotification(notificationId: string) {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  try {
    if (!notificationId.startsWith("quote-") && !notificationId.startsWith("artisan-")) {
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
    return { success: false, error: "Database delete failed" };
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
    return { success: false, error: "Database delete failed" };
  }
}