"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  User,
  Settings,
  HelpCircle,
  LogOut,
  Briefcase,
  UserCheck,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";

export interface UserDropdownUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  avatarUrl?: string | null;
  role?: string | null;
}

export interface UserDropdownMenuProps {
  user?: UserDropdownUser | null;
  mode?: "customer" | "tasker" | string;
  isVerified?: boolean;
}

export function UserDropdownMenu({
  user,
  mode = "customer",
  isVerified = false,
}: UserDropdownMenuProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const isArtisan = mode === "tasker" || user?.role === "tasker";

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const userName = user?.name || "Account";
  const userEmail = user?.email || "";
  const avatarSrc = user?.avatarUrl || user?.image || null;

  const initials =
    userName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((token) => token[0])
      .join("")
      .toUpperCase() || "U";

  const handleLogout = async () => {
    startTransition(async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      } catch {
        router.push("/login");
      }
    });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-9 cursor-pointer"
        aria-expanded={open}
        aria-label="User profile menu"
      >
        <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center overflow-hidden shrink-0 shadow-sm border border-emerald-700/20 relative">
          {avatarSrc && !imgError ? (
            <Image
              src={avatarSrc}
              alt={userName}
              width={32}
              height={32}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <span>{initials}</span>
          )}

          {isVerified && (
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900"
              title="Verified Identity"
            />
          )}
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 hidden xs:block" />
      </button>

      {/* Mobile Backdrop Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 dark:bg-black/50 backdrop-blur-xs sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Centralized Dropdown Menu */}
      {open && (
        <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full mt-2 sm:w-72 max-w-sm sm:max-w-72 mx-auto sm:mx-0 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in-50 zoom-in-95 duration-100">
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {userName}
            </p>
            {userEmail && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {userEmail}
              </p>
            )}

            <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <UserCheck className="w-3 h-3" />
                <span>{isArtisan ? "Artisan Mode" : "Customer Mode"}</span>
              </div>

              {isVerified && (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  <ShieldCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                  <span>NIN Verified</span>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="py-1.5">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <User className="w-4 h-4 text-slate-400" />
              <span>View Profile</span>
            </Link>

            <Link
              href={isArtisan ? "/dashboard" : "/tasker/dashboard"}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{isArtisan ? "Switch to Customer View" : "Switch to Artisan Workspace"}</span>
            </Link>

            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-400" />
              <span>Settings & Privacy</span>
            </Link>

            <Link
              href="/help"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-slate-400" />
              <span>Help & Support</span>
            </Link>
          </div>

          {/* Logout Action */}
          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleLogout}
              disabled={isPending}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isPending ? "Logging out..." : "Log out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserDropdownMenu;