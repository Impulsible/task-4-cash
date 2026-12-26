// src/components/layout/customer-header.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { UserDropdownMenu } from "@/components/layout/user-dropdown-menu";
import { PlusCircle, Bell, Search, HardHat } from "lucide-react";

interface CustomerHeaderProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  unreadNotifications?: number;
}

export function CustomerHeader({
  user,
  unreadNotifications = 0,
}: CustomerHeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand Logo & Navigation */}
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 group shrink-0 focus:outline-hidden"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-600 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-black text-sm sm:text-base shadow-xs group-hover:scale-105 transition-transform">
              T
            </div>
            <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white hidden xs:inline">
              Task4<span className="text-emerald-600">Cash</span>
            </span>
          </Link>

          {/* Desktop Search Quick Bar */}
          <div className="hidden md:flex items-center relative w-64 lg:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search artisans (e.g. Plumber, AC Repair)..."
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 rounded-xl border border-transparent focus:border-slate-300 dark:focus:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Right: Actions, Notifications, Role Switcher, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Post Task CTA */}
          <Link
            href="/tasks/new"
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs shrink-0"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Post Task</span>
            <span className="sm:hidden">Post</span>
          </Link>

          {/* Switch to Artisan Mode */}
          <Link
            href="/tasker/dashboard"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700"
            title="Switch to Artisan Workspace"
          >
            <HardHat className="w-3.5 h-3.5 text-emerald-600" />
            <span>Artisan Mode</span>
          </Link>

          {/* Notifications */}
          <Link
            href="/notifications"
            className="relative p-2 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
            )}
          </Link>

          {/* User Dropdown */}
          <UserDropdownMenu user={user} mode="customer" isVerified={true} />
        </div>
      </div>
    </header>
  );
}

export default CustomerHeader;