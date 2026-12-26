// src/app/api/notifications/route.ts
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { tasks, applications, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

type ColumnExpression = Parameters<typeof eq>[0];

interface ExtendedUser {
  role?: string;
  isTasker?: boolean;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ notifications: [] }, { status: 200 });
    }

    const notifications = [];

    // Safely resolve the creator/customer column on the tasks table
    const tasksTable = tasks as unknown as Record<
      string,
      ColumnExpression | undefined
    >;
    const taskCustomerColumn =
      tasksTable.customerId ??
      tasksTable.posterId ??
      tasksTable.userId ??
      tasksTable.createdById ??
      tasksTable.creatorId ??
      tasks.assignedToId;

    // 1. If user is a Customer: Fetch recent applications received on their tasks
    const customerTasks = await db
      .select({
        id: tasks.id,
        title: tasks.title,
      })
      .from(tasks)
      .where(eq(taskCustomerColumn, user.id))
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
          notifications.push({
            id: `quote-${q.applicationId}`,
            title: `New Offer on "${t.title}"`,
            message: `${q.taskerName || "An artisan"} submitted a quote of ₦${Number(q.price).toLocaleString()} for your task.`,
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

    // 2. If user is a Tasker: Fetch their submitted applications and statuses
    const extendedUser = user as typeof user & ExtendedUser;
    const userRole = extendedUser.role;
    const isTasker = extendedUser.isTasker;

    if (userRole === "tasker" || isTasker) {
      const taskerQuotes = await db
        .select({
          applicationId: applications.id,
          price: applications.proposedPrice,
          status: applications.status,
          createdAt: applications.createdAt,
          taskTitle: tasks.title,
          taskId: tasks.id,
        })
        .from(applications)
        .leftJoin(tasks, eq(applications.taskId, tasks.id))
        .where(eq(applications.taskerId, user.id))
        .orderBy(desc(applications.createdAt))
        .limit(4);

      for (const tq of taskerQuotes) {
        notifications.push({
          id: `tasker-quote-${tq.applicationId}`,
          title: `Quote ${tq.status === "accepted" ? "Accepted!" : "Submitted"}`,
          message: `Your quote of ₦${Number(tq.price).toLocaleString()} for "${tq.taskTitle || "Task"}" is ${
            tq.status === "accepted"
              ? "accepted! Customer hired you."
              : "currently under customer review."
          }`,
          timestamp: tq.createdAt
            ? new Date(tq.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Recently",
          link: `/my-applications`,
          read: tq.status !== "accepted",
          type: "quote_status" as const,
        });
      }
    }

    return NextResponse.json({ notifications }, { status: 200 });
  } catch (error) {
    console.error("[NOTIFICATIONS_API_ERROR]:", error);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}