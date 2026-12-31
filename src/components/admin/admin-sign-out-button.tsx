"use client";

import React, { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";
import { signOut } from "next-auth/react";

interface AdminSignOutButtonProps {
  className?: string;
  showText?: boolean;
  text?: string;
}

export function AdminSignOutButton({
  className,
  showText = true,
  text = "Sign Out",
}: AdminSignOutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setLoading(true);

    try {
      // 1. Wipe server-side session cookies across all domains, prefixes, and paths
      await fetch("/api/admin/signout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }).catch(() => null);

      // 2. Clear client-side storage to prevent cached token re-hydration
      if (typeof window !== "undefined") {
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch {}
      }

      // 3. Clear NextAuth client session provider state
      await signOut({ redirect: false }).catch(() => null);
    } catch (err) {
      console.error("[SignOut] Error during sign out:", err);
    } finally {
      // 4. Force hard reload to /login to ensure clean rendering with zero stale state
      window.location.replace("/login");
    }
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className={className}
      title="Sign out of Admin Console"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      {showText && <span>{loading ? "Signing out..." : text}</span>}
    </button>
  );
}