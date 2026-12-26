import * as React from "react";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { Task4CashLogo } from "@/components/brand/task-4-cash-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";
import { NotificationsPopover } from "@/components/layout/notifications-popover";
import { UserDropdownMenu } from "@/components/layout/user-dropdown-menu";
import { db } from "@/db";
import { userVerifications, taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { LayoutDashboard, FileText, Search } from "lucide-react";

async function TaskerProfileBadgeWrapper() {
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

  const [tasker] = await db
    .select({ isVerified: taskerProfiles.isVerified })
    .from(taskerProfiles)
    .where(eq(taskerProfiles.userId, user.id))
    .limit(1);

  const verifs = await db
    .select({ documentType: userVerifications.documentType, status: userVerifications.status })
    .from(userVerifications)
    .where(eq(userVerifications.userId, user.id));

  const isVerified = Boolean(
    tasker?.isVerified ||
      verifs.some((v) => v.documentType === "NIN" && v.status === "approved"),
  );

  return (
    <UserDropdownMenu
      user={user}
      mode="tasker"
      isVerified={isVerified}
    />
  );
}

export function TaskerNav() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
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

          {/* CENTER: Navigation Links (Desktop) */}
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
            <NotificationsPopover role="tasker" />

            <Suspense
              fallback={
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              }
            >
              <TaskerProfileBadgeWrapper />
            </Suspense>
          </div>
        </div>
      </div>

      {/* MOBILE BAR: Mode Switcher & Quick Navigation */}
      <div className="flex sm:hidden items-center justify-between border-t border-slate-100 dark:border-slate-800 px-3 py-1.5 bg-slate-50/90 dark:bg-slate-900/90">
        <ModeSwitcher currentMode="tasker" />
        <div className="flex items-center gap-3 text-xs font-bold">
          <Link
            href="/my-applications"
            className="text-emerald-700 dark:text-emerald-400 py-1"
          >
            My Quotes
          </Link>
          <Link 
            href="/tasks" 
            className="text-slate-600 dark:text-slate-300 py-1"
          >
            Find Tasks
          </Link>
        </div>
      </div>
    </header>
  );
}

export default TaskerNav;