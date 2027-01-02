// src/app/api/webhooks/paystack/route.ts

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/db";
import {
  bookings,
  tasks,
  profiles,
  ledgerAccounts,
  ledgerEntries,
  notifications,
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import {
  recordEscrowDeposit,
  CODE_PAYSTACK_ASSET,
  getOrCreateSystemAccount,
} from "@/modules/ledger/service";

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      console.error(
        "[Paystack Webhook Error]: Missing PAYSTACK_SECRET_KEY in environment variables."
      );
      return NextResponse.json({ error: "Missing secret key" }, { status: 500 });
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");

    // 1. Verify HMAC SHA512 signature from Paystack
    const hash = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");

    if (hash !== signature) {
      console.warn("[Paystack Webhook] Invalid HMAC SHA512 signature rejected.");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;
    const data = payload.data;

    // ─────────────────────────────────────────────────────────────
    // 1. CLIENT ESCROW DEPOSIT SUCCESS (charge.success)
    // ─────────────────────────────────────────────────────────────
    if (event === "charge.success") {
      const reference = data.reference;
      let bookingId = data.metadata?.bookingId;

      if (!bookingId && reference?.startsWith("ESCROW_")) {
        const parts = reference.split("_");
        if (parts.length >= 2) bookingId = parts[1];
      }

      if (bookingId) {
        const [booking] = await db
          .select()
          .from(bookings)
          .where(eq(bookings.id, bookingId))
          .limit(1);

        // Idempotency: only process if not already confirmed/active/completed
        if (
          booking &&
          !["confirmed", "in_progress", "completed"].includes(booking.status)
        ) {
          const amountInKobo = Number(data.amount || 0);
          const agreedPrice =
            amountInKobo > 0
              ? Math.round(amountInKobo / 100)
              : Number(booking.agreedPrice || 0);

          // A. Double-Entry Ledger: Debit Gateway Asset, Credit Escrow Vault Liability
          await recordEscrowDeposit({
            bookingId: booking.id,
            customerId: booking.customerId,
            amountInNaira: agreedPrice,
            provider: "paystack",
            providerReference: reference,
          });

          // B. Update Booking Status to 'confirmed' (Escrow Locked in Vault)
          await db
            .update(bookings)
            .set({
              status: "confirmed",
              updatedAt: new Date(),
            })
            .where(eq(bookings.id, booking.id));

          // C. If tied to a Task, transition Task to 'in_progress'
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
              `[Paystack Webhook] Client ${booking.customerId} verified via 3DS Escrow payment for booking ${booking.id}.`
            );
          }
        }
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 2. TASKER PAYOUT SUCCEEDED (transfer.success)
    // ─────────────────────────────────────────────────────────────
    if (event === "transfer.success") {
      const transferCode = data.transfer_code;
      console.log(
        `[Paystack Payout Webhook] Bank transfer ${transferCode} succeeded.`
      );
    }

    // ─────────────────────────────────────────────────────────────
    // 3. TASKER PAYOUT FAILED / REVERSED (transfer.failed / transfer.reversed)
    // ─────────────────────────────────────────────────────────────
    if (event === "transfer.failed" || event === "transfer.reversed") {
      const transferCode = data.transfer_code;
      const amountInKobo = Number(data.amount || 0);
      const amountInNaira = Math.round(amountInKobo / 100);

      console.warn(
        `[Paystack Payout Webhook] Bank transfer ${transferCode} failed/reversed. Refunding ₦${amountInNaira} back to tasker wallet...`
      );

      // Find the original debit ledger entry
      const [failedDebitEntry] = await db
        .select({
          id: ledgerEntries.id,
          accountId: ledgerEntries.accountId,
          amount: ledgerEntries.amount,
          transactionId: ledgerEntries.transactionId,
        })
        .from(ledgerEntries)
        .where(eq(ledgerEntries.reference, transferCode))
        .limit(1);

      if (failedDebitEntry) {
        // Find the tasker's wallet account
        const [walletAccount] = await db
          .select()
          .from(ledgerAccounts)
          .where(eq(ledgerAccounts.id, failedDebitEntry.accountId))
          .limit(1);

        const [paystackAsset] = await db
          .select()
          .from(ledgerAccounts)
          .where(eq(ledgerAccounts.code, CODE_PAYSTACK_ASSET))
          .limit(1);

        if (walletAccount && paystackAsset) {
          await db.transaction(async (tx) => {
            const txId = crypto.randomUUID();

            // A. Debit Paystack Gateway Asset (Funds were not disbursed)
            await tx.insert(ledgerEntries).values({
              id: crypto.randomUUID(),
              transactionId: txId,
              accountId: paystackAsset.id,
              direction: "debit",
              amount: amountInNaira,
              currency: "NGN",
              reference: `REVERSAL_PAYSTACK_${transferCode}`,
              description: `Reversal: Restoring Paystack asset for failed transfer ${transferCode}`,
              createdAt: new Date(),
            });

            // B. Credit Tasker Wallet (Restoring Tasker Available Balance)
            await tx.insert(ledgerEntries).values({
              id: crypto.randomUUID(),
              transactionId: txId,
              accountId: walletAccount.id,
              direction: "credit",
              amount: amountInNaira,
              currency: "NGN",
              reference: `REVERSAL_WALLET_${transferCode}`,
              description: `Refund: Bank transfer failed (${data.reason || "NIBSS network error"})`,
              createdAt: new Date(),
            });

            // C. Notify Tasker of Failed Transfer and Refund
            if (walletAccount.userId) {
              await tx.insert(notifications).values({
                id: crypto.randomUUID(),
                userId: walletAccount.userId,
                type: "payment",
                title: "Bank Transfer Failed — Funds Refunded",
                body: `Your bank withdrawal of ₦${amountInNaira.toLocaleString()} failed (${data.reason || "Bank network error"}). The funds have been restored to your Task4Cash wallet balance.`,
                data: {
                  transferCode,
                  amount: amountInNaira,
                  reason: data.reason || "Bank network error",
                },
                isRead: false,
                createdAt: new Date(),
              });
            }
          });

          console.log(
            `[Paystack Payout Webhook] Balanced reversal completed for ₦${amountInNaira} to wallet account ${walletAccount.code}.`
          );
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("[Paystack Webhook Exception]:", error);
    return NextResponse.json(
      { error: error?.message || "Internal error" },
      { status: 500 }
    );
  }
}