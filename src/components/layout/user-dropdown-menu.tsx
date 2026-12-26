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
  Loader2,
} from "lucide-react";

interface UserDropdownMenuProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  mode?: "customer" | "tasker";
  isVerified?: boolean;
}

export function UserDropdownMenu({
  user,
  mode = "customer",
  isVerified = false,
}: UserDropdownMenuProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or Escape key press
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

  // Compute initials safely handling multiple whitespace
  const initials = React.useMemo(() => {
    const trimmedName = user.name?.trim();
    if (trimmedName) {
      const parts = trimmedName.split(/\s+/);
      return parts
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
    }
    if (user.email?.trim()) {
      return user.email.trim()[0].toUpperCase();
    }
    return "U";
  }, [user.name, user.email]);

  const firstName = React.useMemo(() => {
    const trimmedName = user.name?.trim();
    return trimmedName ? trimmedName.split(/\s+/)[0] : "User";
  }, [user.name]);

  const isArtisan = mode === "tasker";
  const hasValidImage = Boolean(user.image) && !imgError;

  const handleLogout = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    startTransition(async () => {
      await logoutAction();
    });
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* TRIGGER BUTTON */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 sm:gap-2.5 p-1 sm:pl-2 sm:pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:border-slate-700 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500/40"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="User navigation menu"
      >
        <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-slate-900 dark:bg-emerald-700 text-white font-black text-xs flex items-center justify-center shrink-0 ring-2 ring-emerald-500/20 shadow-xs select-none">
          {hasValidImage ? (
            <Image
              src={user.image!}
              alt={user.name || "User Avatar"}
              fill
              className="object-cover"
              sizes="36px"
              onError={() => setImgError(true)}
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

        <div className="hidden lg:flex flex-col text-left">
          <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-30 leading-tight">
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
          aria-hidden="true"
        />
      </button>

      {/* DROPDOWN MENU */}
      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-72 max-w-72 origin-top-right rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200/80 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
        >
          {/* USER INFO HEADER */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-slate-900 dark:bg-emerald-700 text-white font-black text-sm flex items-center justify-center shrink-0 ring-2 ring-emerald-500/30 select-none">
                {hasValidImage ? (
                  <Image
                    src={user.image!}
                    alt={user.name || "User"}
                    fill
                    className="object-cover"
                    sizes="40px"
                    onError={() => setImgError(true)}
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
                      <HardHat className="w-3 h-3 shrink-0" />
                    ) : (
                      <Briefcase className="w-3 h-3 shrink-0" />
                    )}
                    <span>{isArtisan ? "Artisan Pro" : "Customer Account"}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* MENU LINKS */}
          <div className="px-2 py-1.5 space-y-0.5" role="none">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
            >
              <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Edit Profile & Photo</span>
            </Link>

            <Link
              href={isArtisan ? "/tasker/dashboard" : "/dashboard"}
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{isArtisan ? "Artisan Workspace" : "My Task Dashboard"}</span>
            </Link>

            <Link
              href="/profile#verification"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between px-3 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>NIN & ID Verification</span>
              </div>
              {isVerified ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950 px-1.5 py-0.5 rounded-md shrink-0">
                  Pending
                </span>
              )}
            </Link>

            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Account Settings</span>
            </Link>
          </div>

          {/* SIGN OUT ACTION */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 px-2" role="none">
            <form onSubmit={handleLogout}>
              <button
                type="submit"
                disabled={isPending}
                role="menuitem"
                className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:bg-rose-100 dark:active:bg-rose-950/60 transition-colors cursor-pointer text-left disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 text-rose-500 animate-spin shrink-0" />
                ) : (
                  <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
                )}
                <span>{isPending ? "Signing out..." : "Sign Out"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}