import Link from 'next/link';
import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/auth/session';
import { Task4CashLogo } from '@/components/brand/task-4-cash-logo';
import { logoutAction } from '@/actions/auth.actions';
import {
  LayoutDashboard,
  PlusCircle,
  Search,
  Settings,
  LogOut,
  ShieldCheck,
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
        className="text-xs font-bold text-emerald-600 hover:underline"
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

  return (
    <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-navy-700">
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-navy-900 dark:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
        {initials}
      </div>

      <div className="hidden lg:block text-left">
        <p className="text-xs font-bold text-navy-900 dark:text-white truncate max-w-32.5">
          {user.name || user.email}
        </p>
        <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 capitalize">
          {user.role} Account
        </p>
      </div>

      <Link
        href="/settings"
        title="Account Settings"
        className="p-1.5 sm:p-2 rounded-xl text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
      >
        <Settings className="w-4 h-4" />
      </Link>

      <form action={logoutAction}>
        <button
          type="submit"
          title="Sign Out"
          className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

function UserProfileSkeleton() {
  return (
    <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-navy-700 animate-pulse">
      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-navy-800" />
      <div className="hidden lg:block space-y-1">
        <div className="w-20 h-3 bg-slate-200 dark:bg-navy-800 rounded" />
        <div className="w-12 h-2 bg-slate-100 dark:bg-navy-800/60 rounded" />
      </div>
    </div>
  );
}

export function CustomerHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-navy-900/95 backdrop-blur-md border-b border-slate-200 dark:border-navy-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo with strict dimensions */}
          <div className="flex items-center gap-6">
            <Link href="/" className="shrink-0 flex items-center overflow-hidden">
              <Task4CashLogo size="md" />
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/dashboard"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 flex items-center gap-2 transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/tasks"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center gap-2 transition-all"
              >
                <Search className="w-4 h-4" />
                <span>Browse Tasks</span>
              </Link>
              <Link
                href="/how-it-works"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center gap-2 transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Escrow & Safety</span>
              </Link>
            </nav>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            <Link
              href="/tasks/create"
              className="hidden sm:inline-flex items-center gap-2 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider shadow-xs hover:shadow transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post a Task</span>
            </Link>

            {/* Suspense-wrapped profile badge */}
            <Suspense fallback={<UserProfileSkeleton />}>
              <UserProfileBadge />
            </Suspense>
          </div>

        </div>
      </div>
    </header>
  );
}