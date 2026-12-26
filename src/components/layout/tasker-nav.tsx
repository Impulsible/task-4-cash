// src/components/layout/tasker-nav.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { UserDropdownMenu } from "@/components/layout/user-dropdown-menu";
import {
  Briefcase,
  Bell,
  Power,
} from "lucide-react";

interface TaskerNavProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  isOnline?: boolean;
  unreadNotifications?: number;
}

export function TaskerNav({
  user,
  isOnline: initialOnline = true,
  unreadNotifications = 0,
}: TaskerNavProps) {
  const [isOnline, setIsOnline] = React.useState(initialOnline);

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-900 text-white border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand & Artisan Pro Badge */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/tasker/dashboard"
            className="flex items-center gap-2 group shrink-0 focus:outline-hidden"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-500 rounded-lg sm:rounded-xl flex items-center justify-center text-slate-950 font-black text-sm sm:text-base shadow-xs group-hover:scale-105 transition-transform">
              T
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-black tracking-tight text-white hidden xs:inline">
                Task4<span className="text-emerald-400">Cash</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider">
                Pro
              </span>
            </div>
          </Link>
        </div>

        {/* Right: Availability Toggle, Mode Switcher, Notifications, Dropdown */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Online / Offline Availability Toggle */}
          <button
            type="button"
            onClick={() => setIsOnline((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
              isOnline
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                : "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700"
            }`}
            aria-label={isOnline ? "Set status to offline" : "Set status to online"}
          >
            <Power className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {isOnline ? "Online for Jobs" : "Offline"}
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
              }`}
            />
          </button>

          {/* Switch to Customer Mode */}
          <Link
            href="/dashboard"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors border border-slate-800"
            title="Switch to Customer Mode"
          >
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            <span>Customer Mode</span>
          </Link>

          {/* Notifications Button */}
          <Link
            href="/tasker/notifications"
            className="relative p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors min-h-10 min-w-10 flex items-center justify-center focus:outline-hidden"
            aria-label="Artisan notifications"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-slate-900" />
            )}
          </Link>

          {/* User Profile Dropdown */}
          <UserDropdownMenu user={user} mode="tasker" isVerified={true} />
        </div>
      </div>
    </header>
  );
}

export default TaskerNav;