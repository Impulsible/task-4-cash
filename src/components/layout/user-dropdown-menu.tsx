// src/components/layout/user-dropdown-menu.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { logoutAction } from "@/actions/auth.actions";
import {
  User,
  Settings,
  ShieldCheck,
  Briefcase,
  HardHat,
  LogOut,
  ChevronDown,
  CheckCircle2,
  Bell,
  ExternalLink,
  FolderGit2,
  BadgeCheck,
  Clock,
} from "lucide-react";

export interface UserDropdownMenuProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  mode?: "client" | "Client" | "tasker";
  isVerified?: boolean;
  unreadNotificationsCount?: number;
}

export function UserDropdownMenu({
  user,
  mode = "client",
  isVerified = false,
  unreadNotificationsCount = 0,
}: UserDropdownMenuProps): React.JSX.Element {
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const firstName = user.name ? user.name.split(" ")[0] : "User";
  const isTasker = mode === "tasker";

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* TRIGGER BUTTON */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-11 items-center gap-2 rounded-full border border-transparent p-1 transition-colors hover:border-slate-200 hover:bg-slate-100 sm:pl-2 sm:pr-3 dark:hover:border-slate-700 dark:hover:bg-slate-800 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="User account menu"
      >
        <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-xs font-black text-white shadow-xs ring-2 ring-emerald-500/20 dark:bg-emerald-700">
          {user.image && user.image.trim() !== "" ? (
            <Image
              src={user.image}
              alt={user.name || "User Avatar"}
              fill
              unoptimized
              className="object-cover"
              sizes="36px"
            />
          ) : (
            <span>{initials}</span>
          )}

          {isVerified && (
            <div className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900">
              <CheckCircle2 className="h-2.5 w-2.5 text-white" />
            </div>
          )}
        </div>

        <div className="hidden md:flex flex-col text-left">
          <span className="max-w-28 truncate text-xs font-bold leading-tight text-slate-900 dark:text-white">
            {firstName}
          </span>
          <span className="text-[10px] font-semibold leading-tight text-emerald-600 dark:text-emerald-400">
            {isTasker ? (isVerified ? "Verified Tasker" : "Tasker") : "Client"}
          </span>
        </div>

        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* MOBILE BACKDROP */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs sm:hidden dark:bg-black/50"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* DROPDOWN MENU CARD */}
      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className="fixed inset-x-3 top-16 z-50 mx-auto mt-2 max-w-sm overflow-hidden rounded-2xl border border-slate-200/80 bg-white py-2 shadow-2xl animate-in fade-in-50 zoom-in-95 duration-100 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mx-0 sm:w-72 sm:max-w-72 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* User Header Profile Summary */}
          <div className="border-b border-slate-100 bg-slate-50/50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-sm font-black text-white ring-2 ring-emerald-500/30 dark:bg-emerald-700">
                {user.image && user.image.trim() !== "" ? (
                  <Image
                    src={user.image}
                    alt={user.name || "User"}
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="44px"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {user.name || "Task 4 Cash User"}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {user.email || ""}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isTasker
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                    }`}
                  >
                    {isTasker ? (
                      <HardHat className="h-3 w-3" />
                    ) : (
                      <Briefcase className="h-3 w-3" />
                    )}
                    {isTasker
                      ? isVerified
                        ? "Verified Tasker"
                        : "Tasker"
                      : "Client Account"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="space-y-0.5 px-2 py-1.5">
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Edit Profile &amp; Bio</span>
            </Link>

            {isTasker && (
              <>
                <Link
                  href={`/taskers/${user.id}`}
                  onClick={() => setIsOpen(false)}
                  className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <ExternalLink className="h-4 w-4 text-slate-400" />
                    <span>View Public Profile</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400">
                    Live
                  </span>
                </Link>

                <Link
                  href="/profile/portfolio"
                  onClick={() => setIsOpen(false)}
                  className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FolderGit2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Work Proof &amp; Portfolio</span>
                </Link>
              </>
            )}

            <Link
              href={isTasker ? "/tasker/dashboard" : "/dashboard"}
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Briefcase className="h-4 w-4 text-slate-400" />
              <span>{isTasker ? "Tasker Workspace" : "Client Dashboard"}</span>
            </Link>

            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <div className="flex items-center gap-2.5">
                <Bell className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Notifications</span>
              </div>
              {unreadNotificationsCount > 0 && (
                <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-black text-white">
                  {unreadNotificationsCount > 9
                    ? "9+"
                    : unreadNotificationsCount}
                </span>
              )}
            </Link>

            <Link
              href="/profile/verification"
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>NIN Verification</span>
              </div>
              {isVerified ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <BadgeCheck className="h-3 w-3" />
                  <span>Verified</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <Clock className="h-2.5 w-2.5" />
                  <span>Pending</span>
                </span>
              )}
            </Link>

            <Link
              href="/settings"
              onClick={() => setIsOpen(false)}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4 text-slate-400" />
              <span>Account Settings</span>
            </Link>
          </div>

          {/* Sign Out */}
          <div className="border-t border-slate-100 px-2 pt-1.5 dark:border-slate-800">
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <LogOut className="h-4 w-4 text-rose-500" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserDropdownMenu;
