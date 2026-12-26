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

  let isVerified = false;
  try {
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

    isVerified = ninCheck.length > 0;
  } catch {
    isVerified = false;
  }

  return (
    <UserDropdownMenu
      user={user}
      mode="customer"
      isVerified={isVerified}
    />
  );
}

async function NotificationBellWrapper() {
  const user = await getCurrentUser();
  let unreadCount = 0;

  if (user?.id) {
    try {
      const [res] = await db
        .select({ total: count() })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, user.id),
            eq(notifications.isRead, false)
          )
        );
      unreadCount = Number(res?.total ?? 0);
    } catch {
      unreadCount = 0;
    }
  }

  return <NotificationsPopover role="customer" unreadCount={unreadCount} />;
}

async function MyTasksBadge() {
  const user = await getCurrentUser();
  let activeCount = 0;

  if (user?.id) {
    try {
      const [result] = await db
        .select({ total: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.customerId, user.id),
            ne(tasks.status, "cancelled"),
            ne(tasks.status, "completed")
          )
        );
      activeCount = Number(result?.total ?? 0);
    } catch {
      activeCount = 0;
    }
  }

  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 px-3 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
    >
      <span>My Tasks</span>
      {activeCount > 0 && (
        <span className="flex items-center justify-center min-w-4.5 h-4.5 px-1 text-[10px] font-black rounded-full bg-emerald-600 text-white">
          {activeCount}
        </span>
      )}
    </Link>
  );
}

export function CustomerHeader() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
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
            <Suspense
              fallback={
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              }
            >
              <NotificationBellWrapper />
            </Suspense>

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

      <div className="sm:hidden flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-4 py-1.5 bg-white dark:bg-slate-900">
        <ModeSwitcher currentMode="customer" />

        <Suspense
          fallback={
            <span className="text-xs font-semibold text-emerald-700 px-2 py-1">
              My Tasks
            </span>
          }
        >
          <MyTasksBadge />
        </Suspense>
      </div>
    </header>
  );
}

export default CustomerHeader;