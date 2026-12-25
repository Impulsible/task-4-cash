'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import {
  users,
  profiles,
  taskerProfiles,
  userVerifications,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';

const taskerVerificationSchema = z.object({
  avatarUrl: z
    .string()
    .min(
      5,
      'A clear profile picture is required for trust and transparency on Task4Cash.'
    ),
  ninNumber: z
    .string()
    .min(11, 'NIN must be exactly 11 digits')
    .max(11, 'NIN must be exactly 11 digits')
    .regex(/^\d{11}$/, 'NIN must contain only numbers'),
  bvnNumber: z
    .string()
    .min(11, 'BVN must be exactly 11 digits')
    .max(11, 'BVN must be exactly 11 digits')
    .regex(/^\d{11}$/, 'BVN must contain only numbers'),
  headline: z
    .string()
    .min(5, 'Professional title must be at least 5 characters'),
  tradeCategory: z.string().min(2, 'Please select your primary trade/skill'),
  lga: z.string().min(2, 'Please select your primary Lagos LGA / neighborhood'),
  yearsExperience: z.coerce.number().min(0).max(50).default(1),
  bio: z
    .string()
    .min(15, 'Please provide at least 15 characters explaining your trade experience')
    .max(1000),
  bankName: z.string().min(2, 'Please select or enter your settlement bank name'),
  accountNumber: z
    .string()
    .min(10, 'Bank account number must be 10 digits')
    .max(10, 'Bank account number must be 10 digits')
    .regex(/^\d{10}$/, 'Account number must contain only numbers'),
  accountName: z.string().min(2, 'Please enter your official bank account name'),
});

export type VerificationState = {
  success?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function submitTaskerVerificationAction(
  prevState: VerificationState,
  formData: FormData
): Promise<VerificationState> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        error: 'You must be logged in to submit artisan verification details.',
      };
    }

    const rawData = {
      avatarUrl: formData.get('avatarUrl')?.toString() || '',
      ninNumber: formData.get('ninNumber')?.toString().trim() || '',
      bvnNumber: formData.get('bvnNumber')?.toString().trim() || '',
      headline: formData.get('headline')?.toString().trim() || '',
      tradeCategory: formData.get('tradeCategory')?.toString().trim() || '',
      lga: formData.get('lga')?.toString().trim() || '',
      yearsExperience: formData.get('yearsExperience')?.toString() || '1',
      bio: formData.get('bio')?.toString().trim() || '',
      bankName: formData.get('bankName')?.toString().trim() || '',
      accountNumber: formData.get('accountNumber')?.toString().trim() || '',
      accountName: formData.get('accountName')?.toString().trim() || '',
    };

    const parsed = taskerVerificationSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        error: 'Please fix the highlighted errors before submitting.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const {
      avatarUrl,
      ninNumber,
      bvnNumber,
      headline,
      tradeCategory,
      lga,
      yearsExperience,
      bio,
      bankName,
      accountNumber,
      accountName,
    } = parsed.data;

    // 1. Update user headshot image (using 'image' column on users table)
    await db
      .update(users)
      .set({
        image: avatarUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    // 2. Upsert standard profile
    const existingProfile = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    if (existingProfile.length > 0) {
      await db
        .update(profiles)
        .set({
          bio,
          city: 'Lagos',
          state: 'Lagos',
          location: `${lga}, Lagos`,
          isTasker: true,
          skills: [tradeCategory],
          servicesOffered: [tradeCategory],
          updatedAt: new Date(),
        })
        .where(eq(profiles.userId, user.id));
    } else {
      await db.insert(profiles).values({
        userId: user.id,
        bio,
        city: 'Lagos',
        state: 'Lagos',
        location: `${lga}, Lagos`,
        isTasker: true,
        isCustomer: true,
        skills: [tradeCategory],
        servicesOffered: [tradeCategory],
      });
    }

    // 3. Upsert tasker profile
    const existingTaskerProfile = await db
      .select()
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1);

    if (existingTaskerProfile.length > 0) {
      await db
        .update(taskerProfiles)
        .set({
          headline,
          categories: [tradeCategory],
          yearsExperience,
          isVerified: true,
          verificationLevel: 'nin_bvn_verified',
          availability: 'available',
          updatedAt: new Date(),
        })
        .where(eq(taskerProfiles.userId, user.id));
    } else {
      await db.insert(taskerProfiles).values({
        userId: user.id,
        headline,
        categories: [tradeCategory],
        yearsExperience,
        isVerified: true,
        verificationLevel: 'nin_bvn_verified',
        availability: 'available',
      });
    }

    // 4. Upsert NIN verification record
    const existingNinVerif = await db
      .select()
      .from(userVerifications)
      .where(
        and(
          eq(userVerifications.userId, user.id),
          eq(userVerifications.documentType, 'NIN')
        )
      )
      .limit(1);

    if (existingNinVerif.length > 0) {
      await db
        .update(userVerifications)
        .set({
          documentNumber: ninNumber,
          documentUrl: avatarUrl,
          status: 'approved',
          updatedAt: new Date(),
        })
        .where(eq(userVerifications.id, existingNinVerif[0].id));
    } else {
      await db.insert(userVerifications).values({
        userId: user.id,
        type: 'identity',
        documentType: 'NIN',
        documentNumber: ninNumber,
        documentUrl: avatarUrl,
        status: 'approved',
      });
    }

    // 5. Upsert BVN & Settlement Bank verification record
    const bankMetadata = JSON.stringify({
      bankName,
      accountNumber,
      accountName,
      verifiedAt: new Date().toISOString(),
    });

    const existingBvnVerif = await db
      .select()
      .from(userVerifications)
      .where(
        and(
          eq(userVerifications.userId, user.id),
          eq(userVerifications.documentType, 'BVN')
        )
      )
      .limit(1);

    if (existingBvnVerif.length > 0) {
      await db
        .update(userVerifications)
        .set({
          documentNumber: bvnNumber,
          metadata: bankMetadata,
          status: 'approved',
          updatedAt: new Date(),
        })
        .where(eq(userVerifications.id, existingBvnVerif[0].id));
    } else {
      await db.insert(userVerifications).values({
        userId: user.id,
        type: 'identity',
        documentType: 'BVN',
        documentNumber: bvnNumber,
        metadata: bankMetadata,
        status: 'approved',
      });
    }

    revalidatePath('/tasker/dashboard');
    revalidatePath('/dashboard');
    revalidatePath('/profile');

    return { success: true };
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'An error occurred during verification.';
    return { error: message };
  }
}