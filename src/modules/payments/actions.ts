// src/modules/payments/actions.ts
"use server";

import { db } from "@/db";
import { bookings, payments, paymentAttempts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq } from "drizzle-orm";
import { initializePaystackPayment } from "@/lib/payments/paystack";
import { initializeFlutterwavePayment } from "@/lib/payments/flutterwave";
import { recordEscrowDeposit } from "@/modules/ledger/service";
import { revalidatePath } from "next/cache";

export async function initiateEscrowPaymentAction({
  bookingId,
  provider,
}: {
  bookingId: string;
  provider: "paystack" | "flutterwave";
}) {
  const user = await getCurrentUser();
  if (!user || !user.id || !user.email) {
    throw new Error("You must be logged in to fund escrow.");
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) throw new Error("Booking not found");
  if (booking.customerId !== user.id) {
    throw new Error("Unauthorized. You are not the client for this booking.");
  }

  const totalNaira = Number(booking.agreedPrice || 0);
  if (totalNaira <= 0) {
    throw new Error("Booking agreed price is invalid.");
  }

  const totalKobo = Math.round(totalNaira * 100);
  const commissionKobo = Math.round(totalKobo * 0.10); // 10% Platform commission fee
  const reference = `T4C-${provider.toUpperCase()}-${booking.id.slice(0, 8).toUpperCase()}-${Date.now()}`;

  // 1. Create pending payment record with lowercase customerId and 10% commission
  const [payment] = await db
    .insert(payments)
    .values({
      reference,
      bookingId: booking.id,
      customerId: user.id, // FIXED: Lowercase matches database column
      amount: totalKobo,
      currency: "NGN",
      provider,
      platformCommission: commissionKobo,
      status: "pending",
      metadata: {
        bookingId: booking.id,
        customerId: user.id,
        taskerId: booking.taskerId,
        totalNaira,
        platformCommissionNaira: totalNaira * 0.10,
        taskerNetNaira: totalNaira * 0.90,
      },
    })
    .returning();

  // 2. Initialize with selected Provider
  const host = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const callbackUrl = `${host}/api/payments/verify?bookingId=${booking.id}&reference=${reference}&provider=${provider}`;

  let paymentUrl = "";

  if (provider === "paystack") {
    const paystack = await initializePaystackPayment({
      email: user.email,
      amountInKobo: totalKobo,
      reference,
      callbackUrl,
      metadata: { bookingId: booking.id, paymentId: payment.id },
    });
    paymentUrl = paystack.authorizationUrl;
  } else {
    const flutterwave = await initializeFlutterwavePayment({
      email: user.email,
      amountInNaira: totalNaira,
      reference,
      redirectUrl: callbackUrl,
      metadata: { bookingId: booking.id, paymentId: payment.id },
    });
    paymentUrl = flutterwave.link;
  }

  // 3. Log initial attempt
  await db.insert(paymentAttempts).values({
    paymentId: payment.id,
    status: "processing",
    providerResponse: { paymentUrl, reference },
  });

  return { redirectUrl: paymentUrl };
}

/**
 * Verifies payment when user returns from Paystack or Flutterwave
 */
export async function finalizeVerifiedPayment({
  bookingId,
  reference,
  provider,
}: {
  bookingId: string;
  reference: string;
  provider: "paystack" | "flutterwave";
}) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) throw new Error("Booking not found");

  const totalNaira = Number(booking.agreedPrice || 0);

  // Execute Double-Entry Escrow Deposit to Ledger & Payments
  await recordEscrowDeposit({
    bookingId: booking.id,
    customerId: booking.customerId,
    amountInNaira: totalNaira,
    provider,
    providerReference: reference,
  });

  revalidatePath(`/bookings/${booking.id}`);
  revalidatePath("/dashboard");
}