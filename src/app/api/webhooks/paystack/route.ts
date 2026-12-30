import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/db";
import { bookings, ledgerEntries } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recordEscrowDeposit } from "@/modules/ledger/service";

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return NextResponse.json(
        { error: "Missing secret key" },
        { status: 500 },
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");

    // Verify HMAC SHA512 signature
    const hash = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");

    if (hash !== signature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;
    const data = payload.data;

    // ─────────────────────────────────────────────────────────────
    // 1. CLIENT ESCROW DEPOSIT SUCCESS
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

        if (
          booking &&
          !["confirmed", "in_progress", "completed"].includes(booking.status)
        ) {
          const agreedPrice = Number(booking.agreedPrice || 0);

          await recordEscrowDeposit({
            bookingId: booking.id,
            customerId: booking.customerId,
            amountInNaira: agreedPrice,
            provider: "paystack",
            providerReference: reference,
          });

          await db
            .update(bookings)
            .set({ status: "confirmed", updatedAt: new Date() })
            .where(eq(bookings.id, booking.id));
        }
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 2. TASKER PAYOUT SUCCEEDED (transfer.success)
    // ─────────────────────────────────────────────────────────────
    if (event === "transfer.success") {
      const transferCode = data.transfer_code;
      console.log(`[Payout Webhook] Bank transfer ${transferCode} succeeded.`);
      // Payout already debited tasker wallet on initiation; no rollback needed
    }

    // ─────────────────────────────────────────────────────────────
    // 3. TASKER PAYOUT FAILED / REVERSED (transfer.failed / transfer.reversed)
    // ─────────────────────────────────────────────────────────────
    if (event === "transfer.failed" || event === "transfer.reversed") {
      const transferCode = data.transfer_code;
      const amountInKobo = data.amount; // Paystack sends amounts in kobo
      const amountInNaira = Math.round(amountInKobo / 100);

      console.warn(
        `[Payout Webhook] Bank transfer ${transferCode} failed/reversed! Refunding ₦${amountInNaira} back to tasker wallet...`,
      );

      // Identify user by finding the ledger debit entry associated with this reference
      const [failedEntry] = await db
        .select()
        .from(ledgerEntries)
        .where(eq(ledgerEntries.reference, transferCode))
        .limit(1);

      if (failedEntry) {
        // Reverse debit: Credit the tasker's wallet back
        await db.insert(ledgerEntries).values({
          id: crypto.randomUUID(),
          transactionId: failedEntry.transactionId,
          accountId: failedEntry.accountId, // Wallet account
          direction: "credit",
          amount: amountInNaira,
          currency: "NGN",
          reference: `REVERSAL_${transferCode}`,
          description: `Refund: Bank transfer failed (${data.reason || "NIBSS network error"})`,
          createdAt: new Date(),
        });

        console.log(
          `[Payout Webhook] Successfully re-credited ₦${amountInNaira} to wallet account.`,
        );
      }
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("[Paystack Webhook Exception]:", error);
    return NextResponse.json(
      { error: error?.message || "Internal error" },
      { status: 500 },
    );
  }
}