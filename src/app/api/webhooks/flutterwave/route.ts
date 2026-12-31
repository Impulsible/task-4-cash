export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/db";
import { bookings, tasks, profiles, ledgerEntries } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { recordEscrowDeposit } from "@/modules/ledger/service";
import { verifyFlutterwaveTransaction } from "@/lib/payments/flutterwave";

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get("verif-hash");
    const secretHash =
      process.env.FLUTTERWAVE_SECRET_HASH || process.env.FLW_SECRET_HASH;

    // 1. Verify Secret Hash Header
    if (secretHash && signature !== secretHash) {
      console.warn("[Flutterwave Webhook] Invalid verif-hash signature received.");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = await req.json();
    const event = payload.event;
    const data = payload.data;

    // ─────────────────────────────────────────────────────────────
    // 1. CLIENT ESCROW FUNDING (charge.completed)
    // ─────────────────────────────────────────────────────────────
    if (event === "charge.completed" && data?.status === "successful") {
      const transactionId = data.id;
      const txRef = data.tx_ref;

      // Server-side verification directly with Flutterwave API for fraud prevention
      const verification = await verifyFlutterwaveTransaction(transactionId);
      if (!verification.success) {
        console.error(
          "[Flutterwave Webhook] Verification mismatch:",
          verification
        );
        return NextResponse.json(
          { error: "Verification mismatch" },
          { status: 400 }
        );
      }

      // Extract booking ID from metadata or tx_ref (Format: ESCROW_{bookingId}_{timestamp})
      let bookingId = data.meta?.bookingId || data.customer?.meta?.bookingId;

      const effectiveTxRef = txRef || verification.reference;
      if (
        !bookingId &&
        typeof effectiveTxRef === "string" &&
        effectiveTxRef.startsWith("ESCROW_")
      ) {
        const parts = effectiveTxRef.split("_");
        if (parts.length >= 2) bookingId = parts[1];
      }

      if (bookingId) {
        const [booking] = await db
          .select()
          .from(bookings)
          .where(eq(bookings.id, bookingId))
          .limit(1);

        // Idempotency: verify booking has not already been confirmed
        if (
          booking &&
          !["confirmed", "in_progress", "completed"].includes(booking.status)
        ) {
          const agreedPrice = Number(booking.agreedPrice || 0);
          const amountInKobo = Math.round(agreedPrice * 100);

          // A. Double-Entry Ledger: Debit Flutterwave Asset, Credit Escrow Vault Liability
          await recordEscrowDeposit({
            bookingId: booking.id,
            customerId: booking.customerId,
            amountInNaira: agreedPrice,
            provider: "flutterwave",
            providerReference: String(transactionId),
          });

          // B. Update booking status to confirmed (Escrow is locked)
          await db
            .update(bookings)
            .set({ 
              status: "confirmed", 
              updatedAt: new Date() 
            })
            .where(eq(bookings.id, booking.id));

          // C. If associated with a Task, mark Task as 'in_progress'
          if (booking.taskId) {
            await db
              .update(tasks)
              .set({
                status: "in_progress",
                updatedAt: new Date(),
              })
              .where(eq(tasks.id, booking.taskId));
          }

          // D. AUTOMATIC CLIENT VERIFICATION UPGRADE
          if (booking.customerId) {
            await db
              .update(profiles)
              .set({
                isPaymentVerified: true,
                customerVerificationTier: sql`
                  CASE 
                    WHEN ${profiles.customerVerificationTier} = 'nin_verified' THEN 'nin_verified'
                    ELSE 'payment_verified'
                  END
                `,
                totalSpent: sql`COALESCE(${profiles.totalSpent}, 0) + ${amountInKobo}`,
                updatedAt: new Date(),
              })
              .where(eq(profiles.userId, booking.customerId));

            console.log(
              `[Flutterwave Webhook] Client ${booking.customerId} verified via 3DS Escrow payment for booking ${booking.id}.`
            );
          }
        }
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 2. TASKER PAYOUT TRANSFER COMPLETED / FAILED (transfer.completed)
    // ─────────────────────────────────────────────────────────────
    if (event === "transfer.completed") {
      const transferReference = data.reference;
      const status = (data.status || "").toUpperCase();
      const amount = Math.round(Number(data.amount || 0));

      if (status === "FAILED" || status === "REVERSED") {
        console.warn(
          `[Flutterwave Payout Webhook] Transfer ${transferReference} failed/reversed. Refunding ₦${amount} to tasker wallet...`
        );

        // Find the original debit ledger entry
        const [failedEntry] = await db
          .select()
          .from(ledgerEntries)
          .where(eq(ledgerEntries.reference, transferReference))
          .limit(1);

        if (failedEntry) {
          // Re-credit the tasker's wallet account in the ledger
          await db.insert(ledgerEntries).values({
            id: crypto.randomUUID(),
            transactionId: failedEntry.transactionId,
            accountId: failedEntry.accountId,
            direction: "credit",
            amount: amount,
            currency: data.currency || "NGN",
            reference: `FLW_REVERSAL_${transferReference}`,
            description: `Refund: Bank transfer failed (${data.complete_message || "Bank network error"}). Gateway: flutterwave. Original transfer ID: ${data.id}`,
            createdAt: new Date(),
          });

          console.log(
            `[Flutterwave Webhook] Successfully re-credited ₦${amount} to tasker wallet.`
          );
        }
      } else if (status === "SUCCESSFUL") {
        console.log(
          `[Flutterwave Payout Webhook] Transfer ${transferReference} succeeded.`
        );
      }
    }

    return NextResponse.json({ status: "success", received: true });
  } catch (error: any) {
    console.error("[Flutterwave Webhook Error]:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}