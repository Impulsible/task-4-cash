"use server";

import { db } from "@/db";
import { reviews, bookings, taskerProfiles, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

export async function submitBookingReviewAction(data: {
  bookingId: string;
  rating: number;
  comment: string;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser?.id) {
    throw new Error("Unauthorized. Please log in to submit a review.");
  }

  // 1. Fetch booking to verify client & get tasker ID
  const [booking] = await db
    .select({
      id: bookings.id,
      customerId: bookings.customerId,
      taskerId: bookings.taskerId,
      status: bookings.status,
    })
    .from(bookings)
    .where(eq(bookings.id, data.bookingId))
    .limit(1);

  if (!booking) {
    throw new Error("Booking not found.");
  }

  if (booking.customerId !== currentUser.id) {
    throw new Error("Only the customer of this booking can submit a review.");
  }

  if (!booking.taskerId) {
    throw new Error("Cannot review a booking without an assigned tasker.");
  }

  // 2. Insert the review (authorId is the reviewer client, targetId is the tasker)
  await db.insert(reviews).values({
    bookingId: booking.id,
    authorId: currentUser.id,
    targetId: booking.taskerId,
    rating: Math.min(5, Math.max(1, Math.round(data.rating))),
    comment: data.comment.trim(),
  });

  // 3. Compute the new average rating & count for this tasker
  const [stats] = await db
    .select({
      avgRating: sql<number>`COALESCE(AVG(${reviews.rating})::numeric(2,1), 5.0)::float`,
      reviewCount: sql<number>`COUNT(${reviews.id})::int`,
    })
    .from(reviews)
    .where(eq(reviews.targetId, booking.taskerId));

  const newAvgRating = stats ? Number(stats.avgRating) : Number(data.rating);
  const newReviewCount = stats ? Number(stats.reviewCount) : 1;

  // 4. Update the tasker profile timestamp
  try {
    await db
      .update(taskerProfiles)
      .set({
        updatedAt: new Date(),
      })
      .where(eq(taskerProfiles.userId, booking.taskerId));
  } catch (err) {
    console.warn("Non-fatal: could not update taskerProfiles rollup:", err);
  }

  // 5. Revalidate relevant Next.js paths
  try {
    revalidatePath("/taskers");
    revalidatePath(`/taskers/${booking.taskerId}`);
    revalidatePath(`/tasker/${booking.taskerId}`);
    revalidatePath(`/bookings/${booking.id}`);
  } catch (err) {
    console.warn("Revalidation warning:", err);
  }

  return { success: true, avgRating: newAvgRating, reviewCount: newReviewCount };
}