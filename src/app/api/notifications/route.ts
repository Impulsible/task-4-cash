// src/app/api/notifications/route.ts
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { notifications as notifTable, tasks, applications, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

interface ExtendedUser {
  role?: string;
  isTasker?: boolean;
}

function isNextInternalError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if ("digest" in error && typeof (error as { digest: unknown }).digest === "string") {
    return true;
  }
  const message = (error as { message?: string })?.message || "";
  return (
    message.includes("cookies()") ||
    message.includes("headers()") ||
    message.includes("Dynamic server usage") ||
    message.includes("prerender") ||
    message.includes("HANGING_PROMISE_REJECTION")
  );
}

export async function GET() {
  try {
    await connection();

    const user = await getCurrentUser();
    if (!user || !user.id) {
      return NextResponse.json({ notifications: [] }, { status: 200 });
    }

    const resultList = [];

    // 1. Direct user notifications from notifications table
    const dbNotifs = await db
      .select()
      .from(notifTable)
      .where(eq(notifTable.userId, user.id))
      .orderBy(desc(notifTable.createdAt))
      .limit(25);

    for (const r of dbNotifs) {
      const rawData = (r.data || {}) as Record<string, unknown>;
      resultList.push({
        id: String(r.id),
        title: r.title,
        message: r.body,
        timestamp: r.createdAt
          ? new Date(r.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Recently",
        link: typeof rawData.link === "string" ? rawData.link : "/notifications",
        read: Boolean(r.isRead),
        type: r.type,
      });
    }

    // 2. If Customer: Fetch recent applications received on their tasks if not already stored
    const customerTasks = await db
      .select({
        id: tasks.id,
        title: tasks.title,
      })
      .from(tasks)
      .where(eq(tasks.customerId, user.id))
      .limit(5);

    if (customerTasks.length > 0) {
      for (const t of customerTasks) {
        const quotesOnTask = await db
          .select({
            applicationId: applications.id,
            price: applications.proposedPrice,
            createdAt: applications.createdAt,
            taskerName: users.name,
          })
          .from(applications)
          .leftJoin(users, eq(applications.taskerId, users.id))
          .where(eq(applications.taskId, t.id))
          .orderBy(desc(applications.createdAt))
          .limit(3);

        for (const q of quotesOnTask) {
          const exists = resultList.some((n) => n.id.includes(q.applicationId));
          if (!exists) {
            resultList.push({
              id: `quote-${q.applicationId}`,
              title: `New Offer on "${t.title}"`,
              message: `${q.taskerName || "A Tasker"} submitted a quote of ₦${Number(q.price).toLocaleString()} for your task.`,
              timestamp: q.createdAt
                ? new Date(q.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Recently",
              link: `/tasks/${t.id}`,
              read: false,
              type: "quote_received" as const,
            });
          }
        }
      }
    }

    return NextResponse.json({ notifications: resultList }, { status: 200 });
  } catch (error) {
    if (isNextInternalError(error)) {
      throw error;
    }
    console.error("[NOTIFICATIONS_API_ERROR]:", error);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}