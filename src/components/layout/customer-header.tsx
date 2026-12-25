import * as React from 'react';
import Link from 'next/link';
import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/auth/session';
import { Task4CashLogo } from '@/components/brand/task-4-cash-logo';
import { ModeSwitcher } from '@/components/layout/mode-switcher';
import { logoutAction } from '@/actions/auth.actions';
import {
  LayoutDashboard,
  PlusCircle,
  Search,
  Settings,
  LogOut,
  Users,
} from 'lucide-react';

/**
 * Async profile badge that streams user info via Suspense
 */
async function UserProfileBadge() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900"
      >
        Sign In
      </Link>
    );
  }

  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const firstName = user.name ? user.name.split(' ')[0] : 'Customer';

  return (
    <div className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800">
      {/* Avatar */}
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900 dark:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
        {initials}
      </div>

      {/* User Name & Role */}
      <div className="hidden lg:block text-left">
        <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-32">
          {firstName}
        </p>
        <p className="text-[10px] font-semibold text-slate-400 capitalize">
          Customer Account
        </p>
      </div>

      {/* Account Settings */}
      <Link
        href="/settings"
        title="Account Settings"
        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <Settings className="w-4 h-4" />
      </Link>

      {/* Sign Out Action */}
      <form action={logoutAction}>
        <button
          type="submit"
          title="Sign Out"
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

function UserProfileSkeleton() {
  return (
    <div className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800 animate-pulse">
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-200 dark:bg-slate-800" />
      <div className="hidden lg:block space-y-1">
        <div className="w-16 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="w-12 h-2 bg-slate-100 dark:bg-slate-800/60 rounded" />
      </div>
    </div>
  );
}

export function CustomerHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* LEFT: Brand Logo */}
          <div className="flex items-center gap-6 shrink-0">
            <Link href="/" className="shrink-0 flex items-center">
              <Task4CashLogo size="md" />
            </Link>
          </div>

          {/* CENTER: Mode Switcher + Clean Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <ModeSwitcher currentMode="customer" />

            <nav className="flex items-center gap-1">
              <Link
                href="/dashboard"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>My Tasks</span>
              </Link>
              <Link
                href="/dashboard?tab=in_progress"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
              >
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>My Taskers</span>
              </Link>
              <Link
                href="/tasks"
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Browse Tasks</span>
              </Link>
            </nav>
          </div>

          {/* RIGHT: Post Task Button + User Profile */}
          <div className="flex items-center gap-3">
            <Link
              href="/tasks/create"
              className="inline-flex items-center gap-1.5 py-2 px-3.5 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98]"
            >
              <PlusCircle className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Post a Task</span>
            </Link>

            {/* Suspense-streamed User Profile */}
            <Suspense fallback={<UserProfileSkeleton />}>
              <UserProfileBadge />
            </Suspense>
          </div>

        </div>
      </div>

      {/* MOBILE BAR (Keeps mobile view uncluttered) */}
      <div className="flex md:hidden items-center justify-between border-t border-slate-100 dark:border-slate-800/80 px-4 py-2 bg-slate-50/70 dark:bg-slate-900/60">
        <ModeSwitcher currentMode="customer" />
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard?tab=in_progress"
            className="px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900"
          >
            My Taskers
          </Link>
          <Link
            href="/tasks"
            className="px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900"
          >
            Browse
          </Link>
        </div>
      </div>
    </header>
  );
}