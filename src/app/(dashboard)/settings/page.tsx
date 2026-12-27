import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { SettingsClient } from "./settings-client";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings & Preferences — Task 4 Cash",
  description:
    "Manage your profile, verified location, bank payout account, and security settings.",
};

function extractRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as { rows?: unknown[] }).rows;
    if (Array.isArray(rows)) return rows as Record<string, unknown>[];
  }
  return [];
}

function SettingsSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50/70 p-3.5 sm:p-6 lg:p-8 animate-pulse dark:bg-slate-950">
      <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
        <div className="space-y-2">
          <div className="h-4 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-64 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-96 max-w-full rounded bg-slate-100 dark:bg-slate-800/60" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          <div className="h-20 sm:h-64 rounded-2xl bg-white p-4 shadow-xs lg:col-span-4 dark:bg-slate-900" />
          <div className="h-96 rounded-2xl bg-white p-4 shadow-xs lg:col-span-8 dark:bg-slate-900" />
        </div>
      </div>
    </div>
  );
}

async function SettingsContent() {
  await connection();
  const currentUser = await getCurrentUser();

  if (!currentUser?.id) {
    redirect("/login?callbackUrl=/settings");
  }

  // Fetch complete user profile data
  let userRecord = {
    id: currentUser.id,
    name: currentUser.name || "Task 4 Cash User",
    email: currentUser.email || "",
    image: currentUser.image || null,
    role: currentUser.role || "customer",
  };

  let profileRecord = {
    phone: null as string | null,
    bio: null as string | null,
    state: "Lagos" as string | null,
    lga: null as string | null,
    city: null as string | null,
    address: null as string | null,
    bankName: null as string | null,
    accountNumber: null as string | null,
    accountName: null as string | null,
    ninVerified: false,
    bvnVerified: false,
  };

  let uRaw: Record<string, unknown> = {};

  try {
    const userRes = await db.execute(
      sql`SELECT * FROM users WHERE id = ${currentUser.id} LIMIT 1`,
    );
    const userRows = extractRows(userRes);
    if (userRows.length > 0) {
      uRaw = userRows[0];
      userRecord = {
        id: String(uRaw.id || currentUser.id),
        name: String(uRaw.name || currentUser.name || "Task 4 Cash User"),
        email: String(uRaw.email || currentUser.email || ""),
        image: uRaw.image ? String(uRaw.image) : currentUser.image || null,
        role: uRaw.role ? String(uRaw.role) : currentUser.role || "customer",
      };
    }
  } catch (err) {
    console.warn("Non-fatal user lookup error in settings:", err);
  }

  try {
    const profRes = await db.execute(
      sql`SELECT * FROM profiles WHERE user_id = ${currentUser.id} LIMIT 1`,
    );
    const profRows = extractRows(profRes);

    if (profRows.length > 0) {
      const p = profRows[0];

      const rawPhone =
        (p.phone as string) ||
        (p.phone_number as string) ||
        (p.phoneNumber as string) ||
        (uRaw.phone as string) ||
        (uRaw.phone_number as string) ||
        (uRaw.phoneNumber as string) ||
        null;

      const rawBio =
        (p.bio as string) ||
        (p.about as string) ||
        (p.description as string) ||
        null;

      const rawState = (p.state as string) || (uRaw.state as string) || "Lagos";

      const rawLga =
        (p.lga as string) ||
        (p.suburb as string) ||
        (uRaw.lga as string) ||
        null;

      const rawCity = (p.city as string) || (uRaw.city as string) || null;

      const rawAddress =
        (p.address as string) || (uRaw.address as string) || null;

      const rawBankName =
        (p.bank_name as string) ||
        (p.bankName as string) ||
        (p.bank as string) ||
        null;

      const rawAccountNumber =
        (p.account_number as string) || (p.accountNumber as string) || null;

      const rawAccountName =
        (p.account_name as string) || (p.accountName as string) || null;

      const rawNinVerified = Boolean(
        p.nin_verified ?? p.ninVerified ?? p.is_nin_verified ?? false,
      );

      const rawBvnVerified = Boolean(
        p.bvn_verified ?? p.bvnVerified ?? p.is_bvn_verified ?? false,
      );

      profileRecord = {
        phone: rawPhone,
        bio: rawBio,
        state: rawState,
        lga: rawLga,
        city: rawCity,
        address: rawAddress,
        bankName: rawBankName,
        accountNumber: rawAccountNumber,
        accountName: rawAccountName,
        ninVerified: rawNinVerified,
        bvnVerified: rawBvnVerified,
      };
    } else {
      profileRecord.phone =
        (uRaw.phone as string) ||
        (uRaw.phone_number as string) ||
        (uRaw.phoneNumber as string) ||
        null;
      profileRecord.state = (uRaw.state as string) || "Lagos";
      profileRecord.lga = (uRaw.lga as string) || null;
      profileRecord.city = (uRaw.city as string) || null;
      profileRecord.address = (uRaw.address as string) || null;
    }
  } catch (err) {
    console.warn("Non-fatal profile lookup error in settings:", err);
  }

  return <SettingsClient user={userRecord} profile={profileRecord} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}