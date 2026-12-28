// src/actions/admin.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { taskerProfiles, userVerifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq, and } from "drizzle-orm";

/**
 * ADMIN: Approve a tasker's NIN & BVN verification
 */
export async function adminApproveTaskerAction(targetUserId: string) {
  const adminUser = await getCurrentUser();
  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Unauthorized: Admin privileges required." };
  }

  try {
    await db.transaction(async (tx) => {
      // 1. Mark all pending verification documents for this user as approved
      await tx
        .update(userVerifications)
        .set({
          status: "approved",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(userVerifications.userId, targetUserId),
            eq(userVerifications.status, "pending"),
          ),
        );

      // 2. Grant the verified badge on tasker profile
      await tx
        .update(taskerProfiles)
        .set({
          isVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(taskerProfiles.userId, targetUserId));
    });

    revalidatePath(`/taskers/${targetUserId}`);
    revalidatePath("/admin/verifications");
    return { success: true, message: "Tasker verified successfully." };
  } catch (err) {
    console.error("Admin approve error:", err);
    return { error: "Failed to approve tasker verification." };
  }
}

/**
 * ADMIN: Reject a tasker's verification with a reason
 */
export async function adminRejectTaskerAction(targetUserId: string, reason: string) {
  const adminUser = await getCurrentUser();
  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Unauthorized: Admin privileges required." };
  }

  try {
    await db.transaction(async (tx) => {
      // 1. Mark pending verifications as rejected
      await tx
        .update(userVerifications)
        .set({
          status: "rejected",
          rejectionReason: reason,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(userVerifications.userId, targetUserId),
            eq(userVerifications.status, "pending"),
          ),
        );

      // 2. Ensure verified status is false
      await tx
        .update(taskerProfiles)
        .set({
          isVerified: false,
          updatedAt: new Date(),
        })
        .where(eq(taskerProfiles.userId, targetUserId));
    });

    revalidatePath(`/taskers/${targetUserId}`);
    revalidatePath("/admin/verifications");
    return { success: true, message: "Tasker verification rejected." };
  } catch (err) {
    console.error("Admin reject error:", err);
    return { error: "Failed to reject tasker verification." };
  }
}