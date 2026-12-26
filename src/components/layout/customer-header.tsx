import * as React from "react";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { Task4CashLogo } from "@/components/brand/task-4-cash-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";
import { NotificationsPopover } from "@/components/layout/notifications-popover";
import { UserDropdownMenu } from "@/components/layout/user-dropdown-menu";
import { db } from "@/db";
import { userVerifications, tasks, notifications } from "@/db/schema";
import { eq, and, ne, count } from "drizzle-orm";

async function CustomerHeaderAsync() {
  const user = await getCurrentUser();

  if (!user?.id) {
    return (
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2 sm:gap-5 min-w-0 shrink-0">
          <Link
            href="/"
            className="shrink-0 flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
            aria-label="Task4Cash Homepage"
          >
            <Task4CashLogo size="md" />
          </Link>
          <div className="hidden sm:flex items-center">
            <ModeSwitcher currentMode="customer" />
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

  // Fetch all header metrics in 1 single concurrent batch
  const [ninRes, notifRes, tasksRes] = await Promise.allSettled([
    db
      .select({ id: userVerifications.id })
      .from(userVerifications)
      .where(
        and(
          eq(userVerifications.userId, user.id),
          eq(userVerifications.documentType, "NIN"),
          eq(userVerifications.status, "approved"),
        ),
      )
      .limit(1),
    db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(eq(notifications.userId, user.id), eq(notifications.isRead, false)),
      ),
    db
      .select({ total: count() })
      .from(tasks)
      .where(
        and(
          eq(tasks.customerId, user.id),
          ne(tasks.status, "cancelled"),
          ne(tasks.status, "completed"),
        ),
      ),
  ]);

  const isVerified = ninRes.status === "fulfilled" && ninRes.value.length > 0;
  const unreadCount =
    notifRes.status === "fulfilled" ? Number(notifRes.value[0]?.total ?? 0) : 0;
  const activeTasksCount =
    tasksRes.status === "fulfilled" ? Number(tasksRes.value[0]?.total ?? 0) : 0;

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
            <ModeSwitcher currentMode="customer" />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <NotificationsPopover role="customer" unreadCount={unreadCount} />
          <UserDropdownMenu
            user={user}
            mode="customer"
            isVerified={isVerified}
          />
        </div>
      </div>

      {/* Mobile Sub-Header */}
      <div className="sm:hidden flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-3.5 py-1.5 bg-white dark:bg-slate-900 gap-2 min-w-0">
        <div className="shrink-0">
          <ModeSwitcher currentMode="customer" />
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 px-2.5 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap shrink-0"
        >
          <span>My Tasks</span>
          {activeTasksCount > 0 && (
            <span className="flex items-center justify-center min-w-4.5 h-4.5 px-1 text-[10px] font-black rounded-full bg-emerald-600 text-white shrink-0">
              {activeTasksCount}
            </span>
          )}
        </Link>
      </div>
    </>
  );
}

export function CustomerHeader() {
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
          <CustomerHeaderAsync />
        </Suspense>
      </div>
    </header>
  );
}

export default CustomerHeader;
