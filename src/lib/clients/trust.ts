import { db } from "@/db";
import { users, profiles, tasks, userVerifications } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export type ClientTrustTier =
  | "new"
  | "contact_verified"
  | "payment_verified"
  | "id_verified"
  | "fully_verified";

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
  trustTier: ClientTrustTier;
  trustLabel: string;
}

export async function getClientTrustProfile(
  clientId: string
): Promise<ClientTrustProfile | null> {
  try {
    if (!clientId) return null;

    // 1. Fetch Client User and Profile record
    const [userRecord] = await db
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

    if (!userRecord) return null;

    // Check auxiliary profile table if available
    let profileData: {
      isPhoneVerified?: boolean;
      isPaymentVerified?: boolean;
      isIdentityVerified?: boolean;
      totalSpent?: number;
    } | null = null;

    try {
      const [p] = await db
        .select({
          isPhoneVerified: profiles.isPhoneVerified,
          isPaymentVerified: profiles.isPaymentVerified,
          isIdentityVerified: profiles.isIdentityVerified,
          totalSpent: profiles.totalSpent,
        })
        .from(profiles)
        .where(eq(profiles.userId, clientId))
        .limit(1);
      profileData = p ?? null;
    } catch {
      // Profile table might be optional or unmigrated; proceed with fallbacks
      profileData = null;
    }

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
      totalTasksPosted += Number(stat.count) || 0;
      if (stat.status === "completed" || stat.status === "closed") {
        totalTasksCompleted += Number(stat.count) || 0;
      }
    }

    // 3. Resolve Escrow / Transaction Spend & Payment Verification
    let totalSpentNgn = 0;
    let isPaymentVerified = Boolean(profileData?.isPaymentVerified);

    if (profileData?.totalSpent && profileData.totalSpent > 0) {
      // If totalSpent is in minor units (kobo), convert to Naira
      totalSpentNgn = Math.round(profileData.totalSpent / 100);
      isPaymentVerified = true;
    } else {
      // Query transactions table
      try {
        const txResult = await db.execute(sql`
          SELECT amount, currency 
          FROM transactions 
          WHERE user_id = ${clientId} 
            AND LOWER(status) IN ('successful', 'paid', 'completed', 'escrow_funded')
        `);

        const rows = Array.isArray(txResult)
          ? txResult
          : ((txResult as { rows?: unknown[] })?.rows ?? []);

        if (rows.length > 0) {
          const rawSpent = rows.reduce((acc: number, row: unknown) => {
            const r = row as { amount?: number | string | null };
            return acc + (Number(r?.amount) || 0);
          }, 0);

          if (rawSpent > 0) {
            isPaymentVerified = true;
            // Normalize if amount stored in kobo vs standard NGN
            totalSpentNgn = rawSpent > 10000000 ? Math.round(rawSpent / 100) : rawSpent;
          }
        }
      } catch {
        // Fallback to bookings / escrow_transactions if transactions table differs
        try {
          const escrowResult = await db.execute(sql`
            SELECT agreed_price 
            FROM bookings 
            WHERE customer_id = ${clientId} 
              AND LOWER(status) IN ('confirmed', 'in_progress', 'completed')
          `);

          const escrowRows = Array.isArray(escrowResult)
            ? escrowResult
            : ((escrowResult as { rows?: unknown[] })?.rows ?? []);

          if (escrowRows.length > 0) {
            isPaymentVerified = true;
            const rawAgreed = escrowRows.reduce((acc: number, row: unknown) => {
              const r = row as { agreed_price?: number | string | null };
              return acc + (Number(r?.agreed_price) || 0);
            }, 0);
            totalSpentNgn = rawAgreed > 10000000 ? Math.round(rawAgreed / 100) : rawAgreed;
          }
        } catch {
          // Leave isPaymentVerified as-is
        }
      }
    }

    // 4. Check for Approved Government ID (NIN)
    let isIdVerified = Boolean(profileData?.isIdentityVerified);

    if (!isIdVerified) {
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
    }

    // 5. Determine Phone verification
    const rawPhone = userRecord.phone?.trim() ?? null;
    const isPhoneVerified = Boolean(
      profileData?.isPhoneVerified || (rawPhone && rawPhone.length >= 10)
    );

    // 6. Calculate highest earned trust tier
    let trustTier: ClientTrustTier = "new";
    let trustLabel = "New Client";

    if (isIdVerified && isPaymentVerified) {
      trustTier = "fully_verified";
      trustLabel = "ID & Payment Verified";
    } else if (isIdVerified) {
      trustTier = "id_verified";
      trustLabel = "Government ID Verified";
    } else if (isPaymentVerified) {
      trustTier = "payment_verified";
      trustLabel = "Payment Verified";
    } else if (isPhoneVerified) {
      trustTier = "contact_verified";
      trustLabel = "Phone Verified";
    }

    return {
      id: userRecord.id,
      name: userRecord.name || "Task Client",
      image: userRecord.image,
      createdAt: userRecord.createdAt,
      phone: rawPhone,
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