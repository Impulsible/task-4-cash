import * as React from "react";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { Task4CashLogo } from "@/components/brand/task-4-cash-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";
import { NotificationsPopover } from "@/components/layout/notifications-popover";
import { UserDropdownMenu } from "@/components/layout/user-dropdown-menu";
import { db } from "@/db";
import { userVerifications } from "@/db/schema";
import { eq, and } from "drizzle-orm";

async function ProfileBadgeWrapper() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
      >
        Sign In
      </Link>
    );
  }

  // Check verification status
  const ninCheck = await db
    .select()
    .from(userVerifications)
    .where(
      and(
        eq(userVerifications.userId, user.id),
        eq(userVerifications.documentType, "NIN"),
        eq(userVerifications.status, "approved"),
      ),
    )
    .limit(1);

  const isVerified = ninCheck.length > 0;

  return (
    <UserDropdownMenu
      user={user}
      mode="customer"
      isVerified={isVerified}
    />
  );
}

export function CustomerHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* LEFT: Brand Logo + Segmented Switcher */}
          <div className="flex items-center gap-3 sm:gap-6 shrink-0">
            {/* CHANGED: href set to "/" for homepage */}
            <Link
              href="/"
              className="shrink-0 flex items-center focus:outline-none"
            >
              <Task4CashLogo size="md" />
            </Link>

            <div className="flex items-center">
              <ModeSwitcher currentMode="customer" />
            </div>
          </div>

          {/* RIGHT: Notifications & User Profile Dropdown */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <NotificationsPopover role="customer" />

            <Suspense
              fallback={
                <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
              }
            >
              <ProfileBadgeWrapper />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}