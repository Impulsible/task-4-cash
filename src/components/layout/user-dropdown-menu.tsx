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
} from "lucide-react";

export interface UserDropdownMenuProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  mode?: "customer" | "tasker";
  isVerified?: boolean;
  unreadNotificationsCount?: number;
}

export function UserDropdownMenu({
  user,
  mode = "customer",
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
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const firstName = user.name ? user.name.split(" ")[0] : "User";
  const isArtisan = mode === "tasker";

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* TRIGGER BUTTON */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 sm:pl-2 sm:pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="User account menu"
      >
        <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-slate-900 dark:bg-emerald-700 text-white font-black text-xs flex items-center justify-center shrink-0 ring-2 ring-emerald-500/20 shadow-xs">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name || "User Avatar"}
              fill
              className="object-cover"
              sizes="36px"
            />
          ) : (
            <span>{initials}</span>
          )}

          {isVerified && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900 flex items-center justify-center">
              <CheckCircle2 className="w-2.5 h-2.5 text-white" />
            </div>
          )}
        </div>

        <div className="hidden md:flex flex-col text-left">
          <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-28 leading-tight">
            {firstName}
          </span>
          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 leading-tight">
            {isArtisan ? "Artisan Pro" : "Customer"}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* MOBILE BACKDROP (< sm screens) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 dark:bg-black/50 backdrop-blur-xs sm:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* DROPDOWN MENU CARD */}
      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full mt-2 sm:w-72 max-w-sm sm:max-w-72 mx-auto sm:mx-0 rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200/80 dark:border-slate-800 py-2 z-50 overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 rounded-full overflow-hidden bg-slate-900 dark:bg-emerald-700 text-white font-black text-sm flex items-center justify-center shrink-0 ring-2 ring-emerald-500/30">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "User"}
                    fill
                    className="object-cover"
                    sizes="44px"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user.name || "Task4Cash User"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user.email || ""}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isArtisan
                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                    }`}
                  >
                    {isArtisan ? (
                      <HardHat className="w-3 h-3" />
                    ) : (
                      <Briefcase className="w-3 h-3" />
                    )}
                    {isArtisan ? "Artisan Pro" : "Customer Account"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-2 py-1.5 space-y-0.5">
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Edit Profile & Photo</span>
            </Link>

            <Link
              href={isArtisan ? "/tasker/dashboard" : "/dashboard"}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-slate-400" />
              <span>{isArtisan ? "Artisan Workspace" : "My Task Dashboard"}</span>
            </Link>

            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Notifications</span>
              </div>
              {unreadNotificationsCount > 0 && (
                <span className="min-w-4.5 h-4.5 px-1 flex items-center justify-center text-[10px] font-black rounded-full bg-emerald-600 text-white">
                  {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                </span>
              )}
            </Link>

            <Link
              href="/profile#verification"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>NIN & Identity Verification</span>
              </div>
              {isVerified ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950 px-1.5 py-0.5 rounded-md">
                  Pending
                </span>
              )}
            </Link>

            <Link
              href="/settings"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-400" />
              <span>Account Settings</span>
            </Link>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 px-2">
            <form action={logoutAction}>
              <button
                type="submit"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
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