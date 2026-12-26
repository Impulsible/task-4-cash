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
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 dark:bg-white px-3 sm:px-4 py-2 text-xs font-bold text-white dark:text-slate-900 transition hover:bg-slate-800 dark:hover:bg-slate-100 shrink-0 min-h-9"
      >
        Sign In
      </Link>
    );
  }

  // Check database for approved NIN verification
  const ninCheck = await db
    .select({ id: userVerifications.id })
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
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          {/* LEFT: Brand Logo & Desktop Mode Switcher */}
          <div className="flex items-center gap-2 sm:gap-5 min-w-0 shrink-0">
            <Link
              href="/"
              className="shrink-0 flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
              aria-label="Task4Cash Homepage"
            >
              <Task4CashLogo size="md" />
            </Link>

            {/* Desktop Mode Switcher */}
            <div className="hidden sm:flex items-center">
              <ModeSwitcher currentMode="customer" />
            </div>
          </div>

          {/* RIGHT: Notifications & User Profile Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <NotificationsPopover role="customer" />

            <Suspense
              fallback={
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              }
            >
              <ProfileBadgeWrapper />
            </Suspense>
          </div>
        </div>
      </div>

      {/* MOBILE SUB-BAR: Mode Switcher on LEFT, "My Tasks" on RIGHT */}
      <div className="sm:hidden flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 py-1.5 bg-white dark:bg-slate-900">
        <ModeSwitcher currentMode="customer" />

        <Link
          href="/dashboard"
          className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 px-2.5 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
        >
          My Tasks
        </Link>
      </div>
    </header>
  );
}

export default CustomerHeader;