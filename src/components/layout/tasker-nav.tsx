import * as React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";
import {
  LayoutDashboard,
  FileText,
  Search,
  Plus,
  Settings,
  LogOut,
  ShieldCheck,
} from "lucide-react";

export async function TaskerNav() {
  const user = await getCurrentUser();
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : "A";
  const displayName = user?.name || "Artisan";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        
        {/* LEFT: Brand + Portal Badge */}
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            <span>Artisan Portal</span>
          </span>
        </div>

        {/* CENTER: Mode Switcher + Clean Nav Links */}
        <div className="hidden md:flex items-center gap-6">
          <ModeSwitcher currentMode="tasker" />

          <nav className="flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">
            <Link
              href="/tasker/dashboard"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-slate-900 hover:bg-slate-100 transition dark:text-white dark:hover:bg-slate-800"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Workspace</span>
            </Link>
            <Link
              href="/my-applications"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900 transition dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              <span>My Quotes</span>
            </Link>
            <Link
              href="/tasks"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900 transition dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span>Find Work</span>
            </Link>
          </nav>
        </div>

        {/* RIGHT: Actions + Profile */}
        <div className="flex items-center gap-3">
          <Link
            href="/tasks/create"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Post a Task</span>
          </Link>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-1 pl-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="hidden sm:block text-right">
              <span className="block max-w-28 truncate text-xs font-bold text-slate-900 dark:text-white">
                {displayName}
              </span>
              <span className="block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                Verified Pro
              </span>
            </div>

            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white shadow-xs dark:bg-emerald-600">
              {initial}
            </div>

            <Link
              href="/profile"
              title="Profile & Settings"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Settings className="h-3.5 w-3.5" />
            </Link>

            <form action="/api/auth/sign-out" method="POST">
              <button
                type="submit"
                title="Sign Out"
                className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 transition dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* MOBILE BAR */}
      <div className="flex md:hidden items-center justify-between border-t border-slate-100 px-4 py-2 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <ModeSwitcher currentMode="tasker" />
        <div className="flex items-center gap-2 text-xs font-bold">
          <Link href="/my-applications" className="px-2 py-1 text-slate-600 dark:text-slate-300">
            Quotes
          </Link>
          <Link href="/tasks" className="px-2 py-1 text-slate-600 dark:text-slate-300">
            Find Work
          </Link>
        </div>
      </div>
    </header>
  );
}