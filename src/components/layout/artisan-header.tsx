/* eslint-disable @typescript-eslint/no-unused-vars */
import * as React from "react";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { Task4CashLogo } from "@/components/brand/task-4-cash-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";
import { NotificationsPopover } from "@/components/layout/notifications-popover";
import { UserDropdownMenu } from "@/components/layout/user-dropdown-menu";
import { getUnreadNotificationCount } from "@/actions/notifications";
import { db } from "@/db";
import { userVerifications, tasks } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

async function ArtisanHeaderAsync() {
  const user = await getCurrentUser();

  if (!user?.id) {
    return (
      <div className="flex items-center justify-between w-full">
        <Link href="/" aria-label="Task4Cash Homepage">
          <Task4CashLogo size="md" />
        </Link>
        <Link
          href="/login"
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  // Parallel fetch for Artisan role
  const [ninRes, unreadCount, quotesCountRes] = await Promise.all([
    db
      .select({ id: userVerifications.id })
      .from(userVerifications)
      .where(
        and(
          eq(userVerifications.userId, user.id),
          eq(userVerifications.documentType, "NIN"),
          eq(userVerifications.status, "approved")
        )
      )
      .limit(1)
      .catch(() => []),
    getUnreadNotificationCount(user.id, "tasker"),
    db
      .execute<{ total: number }>(
        sql`
          SELECT COUNT(*)::int AS "total"
          FROM task_applications
          WHERE (applicant_id = ${user.id} OR tasker_id = ${user.id})
            AND status = 'pending'
        `
      )
      .catch(() => [{ total: 0 }]),
  ]);

  const isVerified = Array.isArray(ninRes) && ninRes.length > 0;
  const quotesRows = Array.isArray(quotesCountRes)
    ? quotesCountRes
    : (quotesCountRes as { rows?: Array<{ total: number }> })?.rows || [];
  const activeQuotesCount = Number(quotesRows[0]?.total ?? 0);

  return (
    <>
      <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-5 min-w-0 shrink-0">
          <Link
            href="/"
            className="shrink-0 flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
            aria-label="Task4Cash Homepage"
          >
            <Task4CashLogo size="md" />
          </Link>

          <div className="hidden sm:flex items-center">
            <ModeSwitcher currentMode="tasker" />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <NotificationsPopover role="tasker" unreadCount={unreadCount} />
          <UserDropdownMenu
            user={user}
            mode="tasker"
            isVerified={isVerified}
            unreadNotificationsCount={unreadCount}
          />
        </div>
      </div>

      {/* Mobile Sub-Header: ModeSwitcher on left, My Quotes on right */}
      <div className="sm:hidden flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-3.5 py-1.5 bg-white dark:bg-slate-900 gap-2 min-w-0">
        <div className="shrink-0">
          <ModeSwitcher currentMode="tasker" />
        </div>

        <Link
          href="/tasker/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 px-2.5 py-1 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors whitespace-nowrap shrink-0"
        >
          <span>My Quotes</span>
          {activeQuotesCount > 0 && (
            <span className="flex items-center justify-center min-w-4.5 h-4.5 px-1 text-[10px] font-black rounded-full bg-amber-600 text-white shrink-0">
              {activeQuotesCount}
            </span>
          )}
        </Link>
      </div>
    </>
  );
}

export function ArtisanHeader() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="flex items-center justify-between h-14 sm:h-16">
              <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              </div>
            </div>
          }
        >
          <ArtisanHeaderAsync />
        </Suspense>
      </div>
    </header>
  );
}

export default ArtisanHeader;