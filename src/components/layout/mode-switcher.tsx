import * as React from "react";
import Link from "next/link";
import { User, Wrench } from "lucide-react";

interface ModeSwitcherProps {
  currentMode: "customer" | "tasker";
  className?: string;
}

export function ModeSwitcher({ currentMode, className = "" }: ModeSwitcherProps) {
  const isCustomer = currentMode === "customer";
  const isTasker = currentMode === "tasker";

  return (
    <div
      role="group"
      aria-label="Portal Mode Switcher"
      className={`inline-flex items-center rounded-full border border-slate-200/90 bg-slate-100/90 p-1 shadow-inner dark:border-slate-800 dark:bg-slate-900/90 ${className}`}
    >
      {/* Customer Mode Tab */}
      <Link
        href="/dashboard"
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
          isCustomer
            ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        }`}
      >
        <User className={`h-3.5 w-3.5 ${isCustomer ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`} />
        <span>Customer</span>
      </Link>

      {/* Artisan Pro Mode Tab */}
      <Link
        href="/tasker/dashboard"
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
          isTasker
            ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            isTasker ? "bg-emerald-500 ring-2 ring-emerald-500/30" : "bg-slate-300 dark:bg-slate-600"
          }`}
        />
        <Wrench className={`h-3.5 w-3.5 ${isTasker ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`} />
        <span>Artisan Pro</span>
      </Link>
    </div>
  );
}