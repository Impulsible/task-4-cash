// src/modules/escrow/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq } from "drizzle-orm";
import { recordEscrowDeposit } from "@/modules/ledger/service";

export async function fundEscrowAction(bookingId: string, paymentMethod = "card") {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    throw new Error("Unauthorized. Please log in.");
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found.");
  }

  if (booking.customerId !== user.id) {
    throw new Error("Unauthorized. Only the task client can fund escrow.");
  }

  if (["confirmed", "in_progress", "completed"].includes(booking.status)) {
    redirect(`/bookings/${booking.id}`);
  }

  const rawAgreedPrice = Number(booking.agreedPrice || 0);

  // 🛡️ Execute Double-Entry Escrow Deposit to Ledger & Payments
  await recordEscrowDeposit({
    bookingId: booking.id,
    customerId: user.id,
    amountInNaira: rawAgreedPrice,
    provider: "paystack",
  });

  revalidatePath(`/bookings/${booking.id}`);
  revalidatePath("/dashboard");
  revalidatePath("/tasker/dashboard");

  redirect(`/bookings/${booking.id}`);
}