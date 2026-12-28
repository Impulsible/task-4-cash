// src/actions/verification.ts
"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  users,
  profiles,
  taskerProfiles,
  userVerifications,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const taskerVerificationSchema = z.object({
  avatarUrl: z
    .string()
    .min(
      5,
      "A clear headshot photo is required for identity verification on Task 4 Cash.",
    ),
  ninNumber: z
    .string()
    .min(11, "National Identity Number (NIN) must be exactly 11 digits.")
    .max(11, "National Identity Number (NIN) must be exactly 11 digits.")
    .regex(/^\d{11}$/, "National Identity Number (NIN) must contain only 11 numeric digits."),
  headline: z
    .string()
    .min(5, "Professional title must be at least 5 characters."),
  tradeCategory: z.string().min(2, "Please select your primary trade/skill."),
  lga: z.string().min(2, "Please select your primary Lagos LGA territory."),
  yearsExperience: z.coerce.number().min(0).max(50).default(1),
  bio: z
    .string()
    .min(15, "Please provide at least 15 characters explaining your trade experience.")
    .max(1000),
  bankName: z.string().min(2, "Please select your settlement bank name."),
  accountNumber: z
    .string()
    .min(10, "Bank account number must be exactly 10 digits.")
    .max(10, "Bank account number must be exactly 10 digits.")
    .regex(/^\d{10}$/, "Account number must contain only numbers."),
  accountName: z.string().min(2, "Please enter your official bank account name."),
});

export type VerificationState = {
  success?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function submitTaskerVerificationAction(
  _prevState: VerificationState,
  formData: FormData,
): Promise<VerificationState> {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return {
        error: "You must be logged in to submit verification details.",
      };
    }

    const rawData = {
      avatarUrl: formData.get("avatarUrl")?.toString() || "",
      ninNumber: formData.get("ninNumber")?.toString().trim() || "",
      headline: formData.get("headline")?.toString().trim() || "",
      tradeCategory: formData.get("tradeCategory")?.toString().trim() || "",
      lga: formData.get("lga")?.toString().trim() || "",
      yearsExperience: formData.get("yearsExperience")?.toString() || "1",
      bio: formData.get("bio")?.toString().trim() || "",
      bankName: formData.get("bankName")?.toString().trim() || "",
      accountNumber: formData.get("accountNumber")?.toString().trim() || "",
      accountName: formData.get("accountName")?.toString().trim() || "",
    };

    const parsed = taskerVerificationSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        error: "Please fix the highlighted errors before submitting.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const {
      avatarUrl,
      ninNumber,
      headline,
      tradeCategory,
      lga,
      yearsExperience,
      bio,
      bankName,
      accountNumber,
      accountName,
    } = parsed.data;

    await db.transaction(async (tx) => {
      // 1. Update user headshot image
      if (avatarUrl && avatarUrl.startsWith("data:image")) {
        await tx
          .update(users)
          .set({
            image: avatarUrl,
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));
      }

      // 2. Upsert standard profile details
      const [existingProfile] = await tx
        .select({ id: profiles.id, skills: profiles.skills })
        .from(profiles)
        .where(eq(profiles.userId, user.id))
        .limit(1);

      const updatedSkills = Array.from(
        new Set([...(existingProfile?.skills || []), tradeCategory]),
      );

      if (existingProfile) {
        await tx
          .update(profiles)
          .set({
            bio,
            city: lga,
            state: "Lagos",
            skills: updatedSkills,
            updatedAt: new Date(),
          })
          .where(eq(profiles.userId, user.id));
      } else {
        await tx.insert(profiles).values({
          userId: user.id,
          bio,
          city: lga,
          state: "Lagos",
          skills: updatedSkills,
        });
      }

      // 3. Upsert tasker profile (Preserves existing isVerified status or defaults to false)
      const [existingTaskerProfile] = await tx
        .select({ id: taskerProfiles.id, isVerified: taskerProfiles.isVerified })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, user.id))
        .limit(1);

      if (existingTaskerProfile) {
        await tx
          .update(taskerProfiles)
          .set({
            headline,
            yearsExperience,
            isVerified: existingTaskerProfile.isVerified ?? false,
            updatedAt: new Date(),
          })
          .where(eq(taskerProfiles.userId, user.id));
      } else {
        await tx.insert(taskerProfiles).values({
          userId: user.id,
          headline,
          yearsExperience,
          isVerified: false,
        });
      }

      // 4. Upsert NIN verification record with status = "pending" for Admin review
      const [existingNinVerif] = await tx
        .select({ id: userVerifications.id })
        .from(userVerifications)
        .where(
          and(
            eq(userVerifications.userId, user.id),
            eq(userVerifications.documentType, "NIN"),
          ),
        )
        .limit(1);

      if (existingNinVerif) {
        await tx
          .update(userVerifications)
          .set({
            documentNumber: ninNumber,
            documentUrl: avatarUrl,
            status: "pending",
            rejectionReason: null,
            updatedAt: new Date(),
          })
          .where(eq(userVerifications.id, existingNinVerif.id));
      } else {
        await tx.insert(userVerifications).values({
          userId: user.id,
          type: "identity",
          documentType: "NIN",
          documentNumber: ninNumber,
          documentUrl: avatarUrl,
          status: "pending",
        });
      }

      // 5. Upsert Settlement Bank Account record
      const bankMetadata = JSON.stringify({
        bankName,
        accountNumber,
        accountName,
        submittedAt: new Date().toISOString(),
      });

      const [existingBankVerif] = await tx
        .select({ id: userVerifications.id })
        .from(userVerifications)
        .where(
          and(
            eq(userVerifications.userId, user.id),
            eq(userVerifications.documentType, "BANK_ACCOUNT"),
          ),
        )
        .limit(1);

      if (existingBankVerif) {
        await tx
          .update(userVerifications)
          .set({
            documentNumber: accountNumber,
            metadata: bankMetadata,
            status: "pending",
            rejectionReason: null,
            updatedAt: new Date(),
          })
          .where(eq(userVerifications.id, existingBankVerif.id));
      } else {
        await tx.insert(userVerifications).values({
          userId: user.id,
          type: "identity",
          documentType: "BANK_ACCOUNT",
          documentNumber: accountNumber,
          metadata: bankMetadata,
          status: "pending",
        });
      }
    });

    // Revalidate paths
    revalidatePath(`/taskers/${user.id}`);
    revalidatePath(`/tasker/${user.id}`);
    revalidatePath("/profile");
    revalidatePath("/profile/verification");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/dashboard");

    return {
      success: true,
      message:
        "Verification details submitted! Our compliance team will review your NIN & settlement account within 24-48 hours.",
    };
  } catch (error: unknown) {
    console.error("Verification action error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred while saving your verification details.";
    return { error: message };
  }
}