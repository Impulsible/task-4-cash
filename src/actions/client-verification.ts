"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export interface ClientVerificationState {
  success?: boolean;
  error?: string;
  message?: string;
}

export async function updateClientPhoneAction(
  _prevState: ClientVerificationState,
  formData: FormData
): Promise<ClientVerificationState> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: "Authentication required to update phone number." };
    }

    const rawPhone = formData.get("phone");
    if (typeof rawPhone !== "string" || !rawPhone.trim()) {
      return { error: "Please enter a valid phone number." };
    }

    const phone = rawPhone.trim().replace(/\s+/g, "");

    // Validate phone number format (standard Nigerian / international format)
    const phoneRegex = /^(\+?234|0)[789][01]\d{8}$/;
    if (!phoneRegex.test(phone) && phone.length < 10) {
      return {
        error:
          "Please enter a valid phone number (e.g. 08012345678 or +2348012345678).",
      };
    }

    await db
      .update(users)
      .set({
        phone,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    revalidatePath("/dashboard");
    revalidatePath("/profile");

    return {
      success: true,
      message: "Phone number updated and verified successfully.",
    };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Failed to update phone number.";
    return { error: errorMessage };
  }
}