import { db } from "@/db";
import { users, tasks, userVerifications } from "@/db/schema";
import { eq, and, or, sql } from "drizzle-orm";

export interface ClientTrustProfile {
  id: string;
  name: string;
  image: string | null;
  createdAt: Date;
  phone: string | null;
  isPhoneVerified: boolean;
  isPaymentVerified: boolean;
  isIdVerified: boolean;
  totalTasksPosted: number;
  totalTasksCompleted: number;
  totalSpentNgn: number;
  trustTier: "new" | "contact_verified" | "payment_verified" | "id_verified";
  trustLabel: string;
}

export async function getClientTrustProfile(
  clientId: string
): Promise<ClientTrustProfile | null> {
  try {
    // 1. Fetch Client User record
    const [client] = await db
      .select({
        id: users.id,
        name: users.name,
        image: users.image,
        phone: users.phone,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, clientId))
      .limit(1);

    if (!client) return null;

    // 2. Fetch Task statistics for this client
    const taskStats = await db
      .select({
        status: tasks.status,
        count: sql<number>`count(${tasks.id})::int`,
      })
      .from(tasks)
      .where(eq(tasks.customerId, clientId))
      .groupBy(tasks.status);

    let totalTasksPosted = 0;
    let totalTasksCompleted = 0;

    for (const stat of taskStats) {
      totalTasksPosted += stat.count;
      if (stat.status === "completed" || stat.status === "closed") {
        totalTasksCompleted += stat.count;
      }
    }

    // 3. Check for successful Escrow Funding / Transactions
    let totalSpentNgn = 0;
    let isPaymentVerified = false;

    try {
      // Direct database query without coupling to an unexported Drizzle table
      const txResult = await db.execute(sql`
        SELECT amount 
        FROM transactions 
        WHERE user_id = ${clientId} AND status = 'successful'
      `);

      const rows = Array.isArray(txResult)
        ? txResult
        : ((txResult as { rows?: unknown[] })?.rows ?? []);

      if (rows.length > 0) {
        isPaymentVerified = true;
        totalSpentNgn = rows.reduce((acc: number, row: unknown) => {
          const r = row as { amount?: number | string | null };
          return acc + (Number(r?.amount) || 0);
        }, 0);
      }
    } catch {
      // If transactions table is unavailable or empty, inspect funded task escrow states
    }

    // Fallback: If client has tasks that reached escrow or completion, mark payment verified
    if (!isPaymentVerified) {
      try {
        const fundedTasks = await db
          .select({
            budgetMin: tasks.budgetMin,
            budgetMax: tasks.budgetMax,
            status: tasks.status,
          })
          .from(tasks)
          .where(
            and(
              eq(tasks.customerId, clientId),
              or(
                eq(tasks.status, "assigned"),
                eq(tasks.status, "in_progress"),
                eq(tasks.status, "submitted_for_completion"),
                eq(tasks.status, "completed")
              )
            )
          );

        if (fundedTasks.length > 0) {
          isPaymentVerified = true;
          if (totalSpentNgn === 0) {
            totalSpentNgn = fundedTasks.reduce((acc, t) => {
              const b = Number(t.budgetMax || t.budgetMin || 0);
              return acc + (Number.isNaN(b) ? 0 : b);
            }, 0);
          }
        }
      } catch {
        isPaymentVerified = false;
      }
    }

    // 4. Check for Approved Government ID (NIN)
    let isIdVerified = false;
    try {
      const [approvedId] = await db
        .select({ id: userVerifications.id })
        .from(userVerifications)
        .where(
          and(
            eq(userVerifications.userId, clientId),
            eq(userVerifications.documentType, "NIN"),
            eq(userVerifications.status, "approved")
          )
        )
        .limit(1);

      isIdVerified = Boolean(approvedId);
    } catch {
      isIdVerified = false;
    }

    // 5. Determine Phone verification
    const isPhoneVerified = Boolean(
      client.phone && client.phone.trim().length >= 10
    );

    // 6. Calculate highest earned trust tier
    let trustTier: ClientTrustProfile["trustTier"] = "new";
    let trustLabel = "New Client";

    if (isIdVerified) {
      trustTier = "id_verified";
      trustLabel = "ID & Payment Verified";
    } else if (isPaymentVerified) {
      trustTier = "payment_verified";
      trustLabel = "Payment Verified";
    } else if (isPhoneVerified) {
      trustTier = "contact_verified";
      trustLabel = "Contact Verified";
    }

    return {
      id: client.id,
      name: client.name || "Task Client",
      image: client.image,
      createdAt: client.createdAt,
      phone: client.phone,
      isPhoneVerified,
      isPaymentVerified,
      isIdVerified,
      totalTasksPosted,
      totalTasksCompleted,
      totalSpentNgn,
      trustTier,
      trustLabel,
    };
  } catch (error) {
    console.error("Error fetching client trust profile:", error);
    return null;
  }
}