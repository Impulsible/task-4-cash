/* eslint-disable @next/next/no-location-assign-relative-destination */
// src/components/auth/logout-button.tsx
"use client";

import * as React from "react";
import { LogOut, Loader2 } from "lucide-react";

export interface LogoutButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string;
  showIcon?: boolean;
  redirectUrl?: string;
  children?: React.ReactNode;
}

export function LogoutButton({
  className = "",
  showIcon = true,
  redirectUrl = "/login",
  children = "Sign Out",
  disabled,
  onClick,
  ...props
}: LogoutButtonProps) {
  const [isLoggingOut, setIsLoggingOut] = React.useState<boolean>(false);

  const handleLogout = React.useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      // Allow any consumer onClick callback to run first
      if (onClick) {
        onClick(e);
      }

      if (isLoggingOut || e.defaultPrevented) return;
      setIsLoggingOut(true);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout protection

      try {
        // 1. Purge client-side storage keys & session states
        if (typeof window !== "undefined") {
          try {
            localStorage.removeItem("task4cash_role");
            localStorage.removeItem("task4cash_session");
            sessionStorage.clear();
          } catch {
            // Gracefully ignore local/session storage security exceptions (e.g. private browsing)
          }
        }

        // 2. Call server auth endpoint to revoke session & clear HTTP-only cookies
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        });
      } catch (error) {
        console.warn("[LOGOUT_NOTICE]: Fetch completed or timed out, proceeding to redirect.", error);
      } finally {
        clearTimeout(timeoutId);
        // 3. Hard window navigation to ensure all router and memory caches are wiped
        window.location.assign(redirectUrl);
      }
    },
    [isLoggingOut, onClick, redirectUrl]
  );

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut || disabled}
      aria-busy={isLoggingOut}
      aria-disabled={isLoggingOut || disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 cursor-pointer select-none text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 disabled:pointer-events-none disabled:opacity-60 ${className}`}
      {...props}
    >
      {isLoggingOut ? (
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-rose-500"
          aria-hidden="true"
        />
      ) : (
        showIcon && (
          <LogOut
            className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
            aria-hidden="true"
          />
        )
      )}

      <span>{isLoggingOut ? "Signing out..." : children}</span>

      {/* Screen-reader live update */}
      {isLoggingOut && (
        <span className="sr-only" role="status">
          Signing out of Task4Cash. Please wait...
        </span>
      )}
    </button>
  );
}