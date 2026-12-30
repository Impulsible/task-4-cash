// src/modules/disputes/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { disputes, bookings, bookingEvents, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";
import { recordDisputeSettlement } from "@/modules/ledger/service";

interface DisputeInputObject {
  bookingId: string;
  reason?: string;
  category?: string;
  description: string;
  evidenceUrls?: string[];
  evidenceUrl?: string;
}

/**
 * 1. Client or Tasker creates a dispute
 * Accepts both JSON Object payload and FormData
 */
export async function createDisputeAction(
  input: DisputeInputObject | FormData
) {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Please log in to submit a dispute" };
  }

  let bookingId = "";
  let reason = "";
  let description = "";
  let evidenceUrls: string[] = [];

  if (input instanceof FormData) {
    bookingId = (input.get("bookingId") as string) || "";
    reason = (input.get("reason") as string)?.trim() || "";
    description = (input.get("description") as string)?.trim() || "";
    const evidenceUrl = (input.get("evidenceUrl") as string)?.trim();
    if (evidenceUrl) evidenceUrls.push(evidenceUrl);
  } else {
    bookingId = input.bookingId;
    reason = (input.reason || input.category || "").trim();
    description = (input.description || "").trim();
    if (input.evidenceUrls && input.evidenceUrls.length > 0) {
      evidenceUrls = input.evidenceUrls;
    } else if (input.evidenceUrl) {
      evidenceUrls.push(input.evidenceUrl);
    }
  }

  if (!bookingId || !reason || !description) {
    return {
      success: false,
      error: "Please provide a reason and description for this dispute.",
    };
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) return { success: false, error: "Booking not found" };

  // Only participant can raise dispute
  const customerId = (booking as any).customerId || (booking as any).clientId;
  const isCustomer = customerId === user.id;
  const isTasker = booking.taskerId === user.id;

  if (!isCustomer && !isTasker) {
    return { success: false, error: "Unauthorized" };
  }

  const disputeId = crypto.randomUUID();

  // Combine description and evidence links for tribunal review
  const fullDescription =
    evidenceUrls.length > 0
      ? `${description}\n\nEvidence Links:\n${evidenceUrls.map((u) => `- ${u}`).join("\n")}`
      : description;

  await db.transaction(async (tx) => {
    await tx.insert(disputes).values({
      bookingId: booking.id,
      raisedBy: user.id,
      category: reason,
      description: fullDescription,
      status: "opened",
    } as any);

    try {
      await tx.insert(bookingEvents).values({
        bookingId: booking.id,
        actorId: user.id,
        eventType: "dispute.opened",
        description: `Dispute opened by ${isCustomer ? "Client" : "Tasker"}: "${reason}"`,
        metadata: { disputeId, reason, description, evidenceUrls },
      } as any);
    } catch {
      // Non-fatal if bookingEvents table has slight variances
    }
  });

  revalidatePath(`/bookings/${booking.id}`);
  revalidatePath("/admin/disputes");

  return { success: true, disputeId };
}

// Re-export alias
export const raiseDisputeAction = createDisputeAction;

/**
 * 2. Admin resolves a dispute (Refund Client, Pay Tasker, or Custom Split)
 */
export async function resolveDisputeAction({
  disputeId,
  resolutionType,
  clientPercentage = 0,
  adminNotes,
}: {
  disputeId: string;
  resolutionType: "client_refund" | "tasker_payout" | "split";
  clientPercentage?: number;
  adminNotes: string;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { success: false, error: "Only admin can resolve disputes." };
  }

  const [dispute] = await db
    .select()
    .from(disputes)
    .where(eq(disputes.id, disputeId))
    .limit(1);

  if (!dispute) return { success: false, error: "Dispute record not found." };
  if (dispute.status.startsWith("resolved")) {
    return { success: false, error: "Dispute has already been resolved." };
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, dispute.bookingId))
    .limit(1);

  if (!booking) return { success: false, error: "Booking missing." };

  const totalVaultKobo = Math.round(Number(booking.agreedPrice || 0) * 100);

  let clientRefundKobo = 0;
  let taskerPayoutKobo = 0;
  let platformFeeKobo = 0;

  if (resolutionType === "client_refund") {
    // 100% back to client
    clientRefundKobo = totalVaultKobo;
  } else if (resolutionType === "tasker_payout") {
    // Standard 90/10 split
    platformFeeKobo = Math.round(totalVaultKobo * 0.1);
    taskerPayoutKobo = totalVaultKobo - platformFeeKobo;
  } else if (resolutionType === "split") {
    // Admin custom split: e.g. 50% to Client, 45% to Tasker, 5% platform
    const clientRatio = Math.min(100, Math.max(0, clientPercentage)) / 100;
    clientRefundKobo = Math.round(totalVaultKobo * clientRatio);
    const remainder = totalVaultKobo - clientRefundKobo;
    platformFeeKobo = Math.round(remainder * 0.1);
    taskerPayoutKobo = remainder - platformFeeKobo;
  }

  await recordDisputeSettlement({
    disputeId: dispute.id,
    bookingId: booking.id,
    resolutionType,
    clientRefundKobo,
    taskerPayoutKobo,
    platformFeeKobo,
    adminId: user.id,
    adminNotes,
  });

  revalidatePath("/admin/disputes");
  revalidatePath("/admin/reconciliation");
  revalidatePath(`/bookings/${booking.id}`);

  return { success: true };
}