// src/app/api/payments/verify/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { payments, bookings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPaystackTransaction } from "@/lib/payments/paystack";
import { verifyFlutterwaveTransaction } from "@/lib/payments/flutterwave";
import { finalizeVerifiedPayment } from "@/modules/payments/actions";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookingId = searchParams.get("bookingId");
  
  // Paystack returns 'reference' or 'trxref'
  // Flutterwave returns 'tx_ref', 'transaction_id', and 'status'
  const reference =
    searchParams.get("reference") ||
    searchParams.get("trxref") ||
    searchParams.get("tx_ref") ||
    searchParams.get("transaction_id");

  const transactionId = searchParams.get("transaction_id");
  const flwStatus = searchParams.get("status");
  const provider =
    (searchParams.get("provider") as "paystack" | "flutterwave") || "paystack";

  if (!bookingId || !reference) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // 1. Handle user cancellation on Flutterwave
  if (flwStatus === "cancelled") {
    return NextResponse.redirect(
      new URL(
        `/checkout/escrow?bookingId=${bookingId}&error=${encodeURIComponent(
          "Payment was cancelled by user"
        )}`,
        req.url
      )
    );
  }

  try {
    // 2. Idempotency Check: If already marked successful (e.g. Webhook finished first), redirect immediately
    const [existingPayment] = await db
      .select()
      .from(payments)
      .where(eq(payments.reference, reference))
      .limit(1);

    if (existingPayment?.status === "successful") {
      return NextResponse.redirect(
        new URL(`/bookings/${bookingId}?payment=already_confirmed`, req.url)
      );
    }

    // 3. Live Server-to-Server Verification with Gateway API
    let verifiedRef = reference;

    if (provider === "paystack") {
      const result = await verifyPaystackTransaction(reference);
      verifiedRef = result.reference;
    } else {
      const result = await verifyFlutterwaveTransaction({
        transactionId,
        reference,
      });
      verifiedRef = result.reference;
    }

    // 4. Lock real cash into Escrow Vault and update ledger
    await finalizeVerifiedPayment({
      bookingId,
      reference: verifiedRef,
      provider,
    });

    return NextResponse.redirect(
      new URL(`/bookings/${bookingId}?payment=success`, req.url)
    );
  } catch (err) {
    console.error("[PAYMENT_VERIFY_ERROR]:", err);
    const message =
      err instanceof Error ? err.message : "Payment verification failed";

    return NextResponse.redirect(
      new URL(
        `/checkout/escrow?bookingId=${bookingId}&error=${encodeURIComponent(
          message
        )}`,
        req.url
      )
    );
  }
}