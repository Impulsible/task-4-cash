"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { notifications } from "@/db/schema";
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
  taskerName?: string | null;
  taskerImage?: string | null;
  metadata?: Record<string, unknown> | null;
}

interface ApplicationRow extends Record<string, unknown> {
  id: string;
  taskId: string;
  taskTitle: string;
  taskerName: string | null;
  taskerImage: string | null;
  createdAt: string | Date;
}

interface AcceptedRow extends Record<string, unknown> {
  id: string;
  taskId: string;
  taskTitle: string;
  createdAt: string | Date;
}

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

      // Extract tasker details if stored in metadata JSON
      const metadata = (r.metadata || {}) as Record<string, unknown>;
      const taskerName =
        typeof metadata.taskerName === "string" ? metadata.taskerName : null;
      const taskerImage =
        typeof metadata.taskerImage === "string" ? metadata.taskerImage : null;

      resultList.push({
        id: String(r.id),
        title: String(r.title ?? "Notification"),
        message,
        type: String(r.type ?? "system"),
        isRead,
        link,
        createdAt,
        roleContext: "all",
        taskerName,
        taskerImage,
        metadata: Object.keys(metadata).length > 0 ? metadata : null,
      });
    }
  } catch (error) {
    console.error("Failed to query notifications table:", error);
  }

  // 2. CUSTOMER: Fetch pending task applications / bids with tasker Name and Image
  if (role === "customer" || !role || role === "all") {
    let customerRows: ApplicationRow[] = [];

    // Attempt A: task_applications table with applicant_id
    try {
      const res = await db.execute<ApplicationRow>(sql`
        SELECT 
          ta.id::text AS "id",
          t.id::text AS "taskId",
          t.title AS "taskTitle",
          COALESCE(u.name, 'An tasker') AS "taskerName",
          u.image AS "taskerImage",
          COALESCE(ta.created_at, t.updated_at, NOW()) AS "createdAt"
        FROM task_applications ta
        JOIN tasks t ON t.id = ta.task_id
        LEFT JOIN users u ON u.id = ta.applicant_id
        WHERE t.customer_id = ${userId}::uuid
          AND ta.status = 'pending'
        ORDER BY "createdAt" DESC
        LIMIT 10
      `);
      customerRows = (
        Array.isArray(res)
          ? res
          : (res as { rows?: ApplicationRow[] })?.rows || []
      ) as ApplicationRow[];
    } catch {
      // Attempt B: task_applications with text customer_id
      try {
        const res = await db.execute<ApplicationRow>(sql`
          SELECT 
            ta.id::text AS "id",
            t.id::text AS "taskId",
            t.title AS "taskTitle",
            COALESCE(u.name, 'An tasker') AS "taskerName",
            u.image AS "taskerImage",
            COALESCE(ta.created_at, t.updated_at, NOW()) AS "createdAt"
          FROM task_applications ta
          JOIN tasks t ON t.id = ta.task_id
          LEFT JOIN users u ON u.id = ta.tasker_id
          WHERE t.customer_id = ${userId}
            AND ta.status = 'pending'
          ORDER BY "createdAt" DESC
          LIMIT 10
        `);
        customerRows = (
          Array.isArray(res)
            ? res
            : (res as { rows?: ApplicationRow[] })?.rows || []
        ) as ApplicationRow[];
      } catch {
        // Attempt C: fallback to bids table
        try {
          const res = await db.execute<ApplicationRow>(sql`
            SELECT 
              b.id::text AS "id",
              t.id::text AS "taskId",
              t.title AS "taskTitle",
              COALESCE(u.name, 'An tasker') AS "taskerName",
              u.image AS "taskerImage",
              COALESCE(b.created_at, t.updated_at, NOW()) AS "createdAt"
            FROM bids b
            JOIN tasks t ON t.id = b.task_id
            LEFT JOIN users u ON u.id = b.tasker_id
            WHERE t.customer_id = ${userId}::uuid
              AND b.status = 'pending'
            ORDER BY "createdAt" DESC
            LIMIT 10
          `);
          customerRows = (
            Array.isArray(res)
              ? res
              : (res as { rows?: ApplicationRow[] })?.rows || []
          ) as ApplicationRow[];
        } catch {
          customerRows = [];
        }
      }
    }

    for (const row of customerRows) {
      const alreadyExists = resultList.some(
        (n) => n.id === `app-${row.id}` || n.link?.includes(row.taskId),
      );

      if (!alreadyExists) {
        const createdAt =
          row.createdAt instanceof Date
            ? row.createdAt.toISOString()
            : typeof row.createdAt === "string"
              ? row.createdAt
              : new Date().toISOString();

        const taskerDisplayName = row.taskerName?.trim() || "An tasker";

        resultList.unshift({
          id: `app-${row.id}`,
          title: `New Quote from ${taskerDisplayName}`,
          message: `${taskerDisplayName} submitted an offer for "${row.taskTitle}". Click to review their proposal.`,
          type: "quote_received",
          isRead: false,
          link: `/tasks/${row.taskId}`,
          createdAt,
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
  }

  // 3. tasker: Fetch accepted jobs
  if (role === "tasker" || role === "all") {
    let acceptedRows: AcceptedRow[] = [];

    // Attempt A: task_applications table
    try {
      const res = await db.execute<AcceptedRow>(sql`
        SELECT 
          ta.id::text AS "id",
          t.id::text AS "taskId",
          t.title AS "taskTitle",
          COALESCE(ta.created_at, t.updated_at, NOW()) AS "createdAt"
        FROM task_applications ta
        JOIN tasks t ON t.id = ta.task_id
        WHERE ta.applicant_id = ${userId}::uuid
          AND ta.status = 'accepted'
        ORDER BY "createdAt" DESC
        LIMIT 5
      `);
      acceptedRows = (
        Array.isArray(res) ? res : (res as { rows?: AcceptedRow[] })?.rows || []
      ) as AcceptedRow[];
    } catch {
      // Attempt B: bids table
      try {
        const res = await db.execute<AcceptedRow>(sql`
          SELECT 
            b.id::text AS "id",
            t.id::text AS "taskId",
            t.title AS "taskTitle",
            COALESCE(b.created_at, t.updated_at, NOW()) AS "createdAt"
          FROM bids b
          JOIN tasks t ON t.id = b.task_id
          WHERE b.tasker_id = ${userId}::uuid
            AND b.status = 'accepted'
          ORDER BY "createdAt" DESC
          LIMIT 5
        `);
        acceptedRows = (
          Array.isArray(res)
            ? res
            : (res as { rows?: AcceptedRow[] })?.rows || []
        ) as AcceptedRow[];
      } catch {
        acceptedRows = [];
      }
    }

    for (const row of acceptedRows) {
      const alreadyExists = resultList.some((n) => n.id === `tasker-${row.id}`);
      if (!alreadyExists) {
        const createdAt =
          row.createdAt instanceof Date
            ? row.createdAt.toISOString()
            : typeof row.createdAt === "string"
              ? row.createdAt
              : new Date().toISOString();

        resultList.unshift({
          id: `tasker-${row.id}`,
          title: "Quote Accepted! You're Hired 🎉",
          message: `Your quote for "${row.taskTitle}" was accepted. Escrow is funded.`,
          type: "quote_accepted",
          isRead: false,
          link: `/tasker/dashboard`,
          createdAt,
          roleContext: "tasker",
          metadata: {
            taskId: row.taskId,
            taskTitle: row.taskTitle,
          },
        });
      }
    }
  }

  return resultList.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getUnreadNotificationCount(
  providedUserId?: string,
  role?: "customer" | "tasker" | string,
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
        and(eq(notifications.userId, userId), eq(notifications.isRead, false)),
      );
    let unreadTotal = Number(notifCountRes?.total ?? 0);

    // 2. Customer pending quote offers count
    if (role === "customer" || !role) {
      try {
        const offerRes = await db.execute<{ total: number }>(sql`
          SELECT COUNT(*)::int AS "total"
          FROM task_applications ta
          JOIN tasks t ON t.id = ta.task_id
          WHERE t.customer_id = ${userId}::uuid
            AND ta.status = 'pending'
        `);
        const rows = Array.isArray(offerRes)
          ? offerRes
          : (offerRes as { rows?: Array<{ total: number }> })?.rows || [];
        const pendingOffers = Number(rows[0]?.total ?? 0);
        unreadTotal = Math.max(unreadTotal, pendingOffers);
      } catch {
        try {
          const offerRes = await db.execute<{ total: number }>(sql`
            SELECT COUNT(*)::int AS "total"
            FROM bids b
            JOIN tasks t ON t.id = b.task_id
            WHERE t.customer_id = ${userId}::uuid
              AND b.status = 'pending'
          `);
          const rows = Array.isArray(offerRes)
            ? offerRes
            : (offerRes as { rows?: Array<{ total: number }> })?.rows || [];
          const pendingOffers = Number(rows[0]?.total ?? 0);
          unreadTotal = Math.max(unreadTotal, pendingOffers);
        } catch {}
      }
    } else if (role === "tasker") {
      try {
        const taskerRes = await db.execute<{ total: number }>(sql`
          SELECT COUNT(*)::int AS "total"
          FROM task_applications ta
          WHERE ta.applicant_id = ${userId}::uuid
            AND ta.status = 'accepted'
        `);
        const rows = Array.isArray(taskerRes)
          ? taskerRes
          : (taskerRes as { rows?: Array<{ total: number }> })?.rows || [];
        const acceptedTotal = Number(rows[0]?.total ?? 0);
        unreadTotal = Math.max(unreadTotal, acceptedTotal);
      } catch {}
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
    if (
      !notificationId.startsWith("app-") &&
      !notificationId.startsWith("tasker-")
    ) {
      await db
        .update(notifications)
        .set({ isRead: true })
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
    if (
      !notificationId.startsWith("app-") &&
      !notificationId.startsWith("tasker-")
    ) {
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
