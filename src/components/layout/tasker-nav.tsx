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
import { userVerifications, taskerProfiles } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { LayoutDashboard, FileText, Search } from "lucide-react";

async function TaskerNavAsync() {
  const user = await getCurrentUser();

  if (!user?.id) {
    return (
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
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

        <Link
          href="/login"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 dark:bg-white px-3 sm:px-4 py-2 text-xs font-bold text-white dark:text-slate-900 transition hover:bg-slate-800 dark:hover:bg-slate-100 shrink-0 min-h-9"
        >
          Sign In
        </Link>
      </div>
    );
  }

  // Parallel database calls for Artisan metrics
  const [taskerProfileRes, verifsRes, unreadCount, quotesCountRes] =
    await Promise.all([
      db
        .select({ isVerified: taskerProfiles.isVerified })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, user.id))
        .limit(1)
        .catch(() => []),
      db
        .select({
          documentType: userVerifications.documentType,
          status: userVerifications.status,
        })
        .from(userVerifications)
        .where(
          and(
            eq(userVerifications.userId, user.id),
            eq(userVerifications.documentType, "NIN"),
            eq(userVerifications.status, "approved"),
          ),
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
          `,
        )
        .catch(() => [{ total: 0 }]),
    ]);

  const tasker = taskerProfileRes[0];
  const isVerified = Boolean(
    tasker?.isVerified || (Array.isArray(verifsRes) && verifsRes.length > 0),
  );

  const quotesRows = Array.isArray(quotesCountRes)
    ? quotesCountRes
    : (
        quotesCountRes as { rows?: Array<{ total: number }> }
      )?.rows || [];
  const activeQuotesCount = Number(quotesRows[0]?.total ?? 0);

  return (
    <>
      <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
        {/* LEFT: Logo + Desktop Mode Switcher */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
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

        {/* CENTER: Navigation Links (Desktop only) */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            href="/tasker/dashboard"
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-slate-400" />
            <span>Workspace</span>
          </Link>

          <Link
            href="/my-applications"
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>My Quotes</span>
          </Link>

          <Link
            href="/tasks"
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Find Tasks</span>
          </Link>
        </nav>

        {/* RIGHT: Notifications + Profile Dropdown */}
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

      {/* MOBILE BAR: Clean Mode Switcher & Direct Quotes shortcut with safe margins */}
      <div className="flex sm:hidden items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 py-2 bg-white dark:bg-slate-900 gap-2.5 min-w-0">
        <div className="shrink-0">
          <ModeSwitcher currentMode="tasker" />
        </div>

        <Link
          href="/my-applications"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/80 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 shadow-2xs"
        >
          <span>My Quotes</span>
          {activeQuotesCount > 0 && (
            <span className="flex items-center justify-center min-w-4.5 h-4.5 px-1 text-[10px] font-black rounded-full bg-amber-600 text-white shrink-0 shadow-2xs">
              {activeQuotesCount}
            </span>
          )}
        </Link>
      </div>
    </>
  );
}

export function TaskerNav() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
          <TaskerNavAsync />
        </Suspense>
      </div>
    </header>
  );
}

export default TaskerNav;