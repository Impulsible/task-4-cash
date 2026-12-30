"use client";

import React, { useState, useTransition, useEffect } from "react";
import { usePathname } from "next/navigation";
import { switchModeAction } from "@/actions/mode.actions";
import {
  UserMode,
  MODE_COOKIE_NAME,
  MODE_COOKIE_MAX_AGE,
} from "@/lib/constants/mode";
import { Briefcase, User, Loader2 } from "lucide-react";

export interface ModeSwitcherProps {
  currentMode?: "client" | "customer" | "tasker" | string;
  initialMode?: "client" | "customer" | "tasker" | string;
  mode?: "client" | "customer" | "tasker" | string;
  className?: string;
  variant?: "pill" | "dropdown" | "compact";
  redirectToDashboard?: boolean;
}

function normalizeMode(val?: string | null): UserMode {
  if (!val) return "client";
  const lower = val.toLowerCase().trim();
  if (lower === "tasker" || lower === "worker" || lower === "pro") return "tasker";
  return "client";
}

export function ModeSwitcher({
  currentMode,
  initialMode,
  mode,
  className = "",
  variant = "pill",
  redirectToDashboard = true,
}: ModeSwitcherProps) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // 1. Resolve initial mode from props -> cookie -> pathname
  const getEffectiveMode = (): UserMode => {
    const rawProp = currentMode || initialMode || mode;
    if (rawProp) return normalizeMode(rawProp);

    if (typeof window !== "undefined") {
      const match = document.cookie.match(
        new RegExp("(^|; )" + MODE_COOKIE_NAME + "=([^;]*)")
      );
      if (match && match[2]) {
        return normalizeMode(decodeURIComponent(match[2]));
      }
    }

    if (pathname?.startsWith("/tasker")) return "tasker";
    return "client";
  };

  const [activeMode, setActiveMode] = useState<UserMode>(() => getEffectiveMode());

  // Sync state if incoming props or pathname change
  useEffect(() => {
    setActiveMode(getEffectiveMode());
  }, [currentMode, initialMode, mode, pathname]);

  const handleModeSwitch = (targetModeRaw: "client" | "customer" | "tasker") => {
    const targetMode = normalizeMode(targetModeRaw);

    // If already in target mode, don't re-trigger
    if (activeMode === targetMode && !isPending) {
      if (redirectToDashboard) {
        const dest = targetMode === "tasker" ? "/tasker/dashboard" : "/dashboard";
        if (pathname !== dest) {
          window.location.href = dest;
        }
      }
      return;
    }

    setActiveMode(targetMode);

    // 1. Instantly write cookies to document.cookie with root path=/
    if (typeof document !== "undefined") {
      const roleVal = targetMode === "client" ? "customer" : "tasker";
      document.cookie = `${MODE_COOKIE_NAME}=${targetMode}; path=/; max-age=${MODE_COOKIE_MAX_AGE}; SameSite=Lax`;
      document.cookie = `task4cash_role=${roleVal}; path=/; max-age=${MODE_COOKIE_MAX_AGE}; SameSite=Lax`;
      document.cookie = `session_user_role=${roleVal}; path=/; max-age=${MODE_COOKIE_MAX_AGE}; SameSite=Lax`;
    }

    // 2. Perform server action and hard redirect so Next.js SSR sees the cookie
    startTransition(async () => {
      try {
        await switchModeAction(targetMode);
      } catch (err) {
        console.warn("Background switchModeAction sync error:", err);
      } finally {
        const destination =
          targetMode === "tasker" ? "/tasker/dashboard" : "/dashboard";

        if (redirectToDashboard) {
          window.location.href = destination;
        } else {
          window.location.reload();
        }
      }
    });
  };

  if (variant === "compact") {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          handleModeSwitch(activeMode === "client" ? "tasker" : "client")
        }
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-xs transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 ${className}`}
      >
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
        ) : activeMode === "tasker" ? (
          <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <User className="h-3.5 w-3.5 text-blue-600" />
        )}
        <span>{activeMode === "tasker" ? "Tasker Mode" : "Client Mode"}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="User workspace mode switcher"
      className={`relative inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80 dark:bg-slate-800/80 dark:border-slate-700/80 ${className}`}
    >
      {/* Client / Customer Tab */}
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleModeSwitch("client")}
        className={`relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
          activeMode === "client"
            ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        }`}
      >
        {isPending && activeMode === "client" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400" />
        ) : (
          <User
            className={`h-3.5 w-3.5 ${
              activeMode === "client" ? "text-blue-600 dark:text-blue-400" : ""
            }`}
          />
        )}
        <span>Client</span>
      </button>

      {/* Tasker / Earning Tab */}
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleModeSwitch("tasker")}
        className={`relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
          activeMode === "tasker"
            ? "bg-emerald-600 text-white shadow-xs"
            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        }`}
      >
        {isPending && activeMode === "tasker" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
        ) : (
          <Briefcase className="h-3.5 w-3.5" />
        )}
        <span>Tasker</span>
      </button>
    </div>
  );
}

export default ModeSwitcher;