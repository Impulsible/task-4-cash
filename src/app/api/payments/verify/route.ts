// src/app/api/payments/verify/route.ts
import { NextRequest, NextResponse } from "next/server";
import { finalizeVerifiedPayment } from "@/modules/payments/actions";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookingId = searchParams.get("bookingId");
  const reference = searchParams.get("reference") || searchParams.get("tx_ref") || searchParams.get("transaction_id");
  const provider = (searchParams.get("provider") as "paystack" | "flutterwave") || "paystack";

  if (!bookingId || !reference) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  try {
    await finalizeVerifiedPayment({
      bookingId,
      reference,
      provider,
    });

    return NextResponse.redirect(new URL(`/bookings/${bookingId}`, req.url));
  } catch (err) {
    console.error("[PAYMENT_VERIFY_ERROR]:", err);
    return NextResponse.redirect(new URL(`/checkout/escrow?bookingId=${bookingId}&error=verification_failed`, req.url));
  }
}