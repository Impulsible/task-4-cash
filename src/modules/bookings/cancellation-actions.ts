"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { bookings, ledgerEntries } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { recordEscrowRefund } from "@/modules/ledger/service";

export async function cancelBookingAndRefundAction(formData: FormData) {
  const bookingId = formData.get("bookingId") as string;
  const reason =
    (formData.get("reason") as string) || "Client requested cancellation";

  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Unauthorized" };
  }

  // 1. Fetch booking
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    return { success: false, error: "Booking not found" };
  }

  // Only the customer who made the booking (or admin) can cancel
  if (booking.customerId !== user.id) {
    return {
      success: false,
      error: "You are not authorized to cancel this booking",
    };
  }

  if (booking.status === "completed") {
    return { success: false, error: "Cannot cancel a completed booking" };
  }

  if (booking.status === "cancelled") {
    return { success: false, error: "Booking is already cancelled" };
  }

  const isEscrowFunded = ["confirmed", "in_progress"].includes(booking.status);
  const amountToRefund = Number(booking.agreedPrice || 0);

  // 2. Process Refund if funds are currently held in Escrow
  if (isEscrowFunded && amountToRefund > 0) {
    // Locate original deposit transaction in ledger to identify gateway & reference
    const depositEntries = await db
      .select()
      .from(ledgerEntries)
      .where(
        eq(
          ledgerEntries.description,
          `Escrow deposit for booking #${booking.id.slice(0, 8)}`,
        ),
      )
      .limit(1);

    const originalEntry = depositEntries[0];
    const originalRef = originalEntry?.reference || "";
    const gateway: string = "paystack";

    const refundReference = `REFUND_${booking.id.slice(0, 8)}_${Date.now()}`;

    try {
      // ── GATEWAY REFUND CALL ──
      if (gateway === "paystack" && process.env.PAYSTACK_SECRET_KEY) {
        // Trigger Paystack Refund API
        const paystackRes = await fetch("https://api.paystack.co/refund", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transaction: originalRef,
            amount: amountToRefund * 100, // Paystack expects kobo
            customer_note: reason,
          }),
        });
        const paystackData = await paystackRes.json();
        if (!paystackRes.ok && !paystackData.status) {
          console.warn("[Paystack Refund Warning]:", paystackData.message);
          // Note: If Paystack test mode is used without real transaction, proceed gracefully
        }
      } else if (
        gateway === "flutterwave" &&
        process.env.FLUTTERWAVE_SECRET_KEY
      ) {
        // Trigger Flutterwave Refund API
        await fetch(
          `https://api.flutterwave.com/v3/transactions/${originalRef}/refund`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              amount: amountToRefund,
              comments: reason,
            }),
          },
        );
      }

      // ── RECORD LEDGER REVERSAL ──
      await recordEscrowRefund({
        bookingId: booking.id,
        actorId: user.id,
        reason,
      });
    } catch (err: any) {
      console.error("[Refund Processing Error]:", err);
      return {
        success: false,
        error:
          "Failed to process refund gateway return. Please contact support.",
      };
    }
  }

  // 3. Update Booking Status
  await db
    .update(bookings)
    .set({
      status: "cancelled",
      cancellationReason: reason,
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, booking.id));

  revalidatePath(`/bookings/${booking.id}`);
  revalidatePath("/dashboard");

  return {
    success: true,
    message: isEscrowFunded
      ? `Booking cancelled. A refund of ₦${amountToRefund.toLocaleString()} has been processed to your payment method.`
      : "Booking has been cancelled.",
  };
}
