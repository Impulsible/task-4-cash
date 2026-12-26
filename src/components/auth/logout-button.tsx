/* eslint-disable @next/next/no-location-assign-relative-destination */
// src/components/auth/logout-button.tsx
"use client";

import * as React from "react";
import { LogOut, Loader2 } from "lucide-react";

interface LogoutButtonProps {
  className?: string;
  showIcon?: boolean;
  children?: React.ReactNode;
}

export function LogoutButton({
  className = "",
  showIcon = true,
  children = "Sign Out",
}: LogoutButtonProps) {
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      // 1. Clear any client-side cached values
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("task4cash_role");
          sessionStorage.clear();
        } catch {
          // Ignore localStorage errors
        }
      }

      // 2. Call the server logout endpoint to clear all HTTP cookies
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      // 3. Perform full window reload to /login
      window.location.assign("/login");
    } catch (error) {
      console.error("[LOGOUT_CLIENT_ERROR]:", error);
      // Fallback: direct GET navigation to force cookie deletion
      window.location.assign("/api/auth/logout");
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut}
      className={`flex items-center gap-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {isLoggingOut ? (
        <Loader2 className="h-4 w-4 animate-spin text-red-500" />
      ) : (
        showIcon && <LogOut className="h-4 w-4 text-red-500" />
      )}
      <span>{isLoggingOut ? "Signing out..." : children}</span>
    </button>
  );
}