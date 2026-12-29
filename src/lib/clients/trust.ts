import { db } from "@/db";
import { users, tasks, userVerifications } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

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
  trustTier: "new" | "contact_verified" | "payment_verified" | "id_verified" | "fully_verified";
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

    // 3. Strictly check for REAL Successful Transactions or Funded Escrow
    let totalSpentNgn = 0;
    let isPaymentVerified = false;

    try {
      // Check transactions table (case-insensitive for 'successful', 'paid', 'completed')
      const txResult = await db.execute(sql`
        SELECT amount 
        FROM transactions 
        WHERE user_id = ${clientId} 
          AND LOWER(status) IN ('successful', 'paid', 'completed', 'escrow_funded')
      `);

      const rows = Array.isArray(txResult)
        ? txResult
        : ((txResult as { rows?: unknown[] })?.rows ?? []);

      if (rows.length > 0) {
        const spent = rows.reduce((acc: number, row: unknown) => {
          const r = row as { amount?: number | string | null };
          return acc + (Number(r?.amount) || 0);
        }, 0);

        if (spent > 0) {
          isPaymentVerified = true;
          totalSpentNgn = spent;
        }
      }
    } catch {
      // If transactions table query fails, try escrow_transactions
      try {
        const escrowResult = await db.execute(sql`
          SELECT amount 
          FROM escrow_transactions 
          WHERE client_id = ${clientId} 
            AND LOWER(status) IN ('funded', 'held', 'released', 'completed')
        `);

        const escrowRows = Array.isArray(escrowResult)
          ? escrowResult
          : ((escrowResult as { rows?: unknown[] })?.rows ?? []);

        if (escrowRows.length > 0) {
          isPaymentVerified = true;
          totalSpentNgn = escrowRows.reduce((acc: number, row: unknown) => {
            const r = row as { amount?: number | string | null };
            return acc + (Number(r?.amount) || 0);
          }, 0);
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

    // 6. Calculate highest earned trust tier accurately
    let trustTier: ClientTrustProfile["trustTier"] = "new";
    let trustLabel = "New Client";

    if (isIdVerified && isPaymentVerified) {
      trustTier = "fully_verified";
      trustLabel = "ID & Payment Verified";
    } else if (isIdVerified) {
      trustTier = "id_verified";
      trustLabel = "ID Verified";
    } else if (isPaymentVerified) {
      trustTier = "payment_verified";
      trustLabel = "Payment Verified";
    } else if (isPhoneVerified) {
      trustTier = "contact_verified";
      trustLabel = "Phone Verified";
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