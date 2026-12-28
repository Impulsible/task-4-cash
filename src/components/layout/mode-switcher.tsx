"use client";

import React, { Suspense, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Briefcase, HardHat, ArrowRightLeft } from "lucide-react";

export interface ModeSwitcherProps {
  currentMode?: "customer" | "tasker";
  variant?: "segmented" | "button" | "compact";
  className?: string;
}

function ModeSwitcherInner({
  currentMode = "customer",
  variant = "segmented",
  className = "",
}: ModeSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const [activeMode, setActiveMode] = useState<"customer" | "tasker">(() => {
    if (
      pathname?.startsWith("/tasker") ||
      pathname?.startsWith("/my-applications")
    ) {
      return "tasker";
    }
    return currentMode;
  });

  const handleSwitch = (targetMode: "customer" | "tasker") => {
    if (targetMode === activeMode && !isPending) return;

    setActiveMode(targetMode);

    try {
      document.cookie = `task4cash_role=${targetMode}; path=/; max-age=2592000; SameSite=Lax`;
      document.cookie = `session_user_role=${targetMode}; path=/; max-age=2592000; SameSite=Lax`;
    } catch {
      // Ignore cookie errors
    }

    startTransition(() => {
      const destination =
        targetMode === "tasker" ? "/tasker/dashboard" : "/dashboard";
      router.push(destination);
      router.refresh();
    });
  };

  if (variant === "button") {
    const isCustomer = activeMode === "customer";
    return (
      <button
        type="button"
        onClick={() => handleSwitch(isCustomer ? "tasker" : "customer")}
        disabled={isPending}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all shadow-2xs ${
          isCustomer
            ? "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
            : "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
        } ${isPending ? "opacity-70 cursor-wait" : "cursor-pointer"} ${className}`}
        title={
          isCustomer ? "Switch to tasker Pro Portal" : "Switch to Customer View"
        }
      >
        <ArrowRightLeft
          className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`}
        />
        <span>
          {isCustomer ? "Switch to tasker Pro" : "Switch to Customer View"}
        </span>
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center p-0.5 sm:p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-full shadow-inner ${className}`}
      role="group"
      aria-label="User Portal Mode Switcher"
    >
      <button
        type="button"
        onClick={() => handleSwitch("customer")}
        disabled={isPending}
        className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all duration-200 cursor-pointer ${
          activeMode === "customer"
            ? "bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-xs border border-slate-200/60 dark:border-slate-700 font-extrabold"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
        }`}
      >
        <Briefcase className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Client</span>
      </button>

      <button
        type="button"
        onClick={() => handleSwitch("tasker")}
        disabled={isPending}
        className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all duration-200 cursor-pointer ${
          activeMode === "tasker"
            ? "bg-emerald-800 dark:bg-emerald-700 text-white shadow-xs font-extrabold"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
        }`}
      >
        <HardHat className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
        <span>Start Earning</span>
        {activeMode !== "tasker" && (
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse ml-0.5" />
        )}
      </button>
    </div>
  );
}

function ModeSwitcherFallback({
  variant = "segmented",
  className = "",
}: ModeSwitcherProps) {
  if (variant === "button") {
    return (
      <div
        className={`inline-flex h-7 w-36 sm:w-40 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 ${className}`}
      />
    );
  }
  return (
    <div
      className={`inline-flex h-7 w-40 sm:w-44 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 ${className}`}
    />
  );
}

export function ModeSwitcher(props: ModeSwitcherProps) {
  return (
    <Suspense fallback={<ModeSwitcherFallback {...props} />}>
      <ModeSwitcherInner {...props} />
    </Suspense>
  );
}

export default ModeSwitcher;
