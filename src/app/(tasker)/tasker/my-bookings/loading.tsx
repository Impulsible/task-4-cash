// src/app/(tasker)/my-bookings/loading.tsx
import * as React from "react";
import { Loader2, Briefcase } from "lucide-react";

export default function TaskerMyBookingsLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60dvh] w-full flex-col items-center justify-center px-4 text-center"
    >
      <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-xs dark:bg-emerald-950/60 dark:text-emerald-400">
        <Briefcase className="h-8 w-8 animate-pulse" />
        <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        </div>
      </div>

      <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white sm:text-lg">
        Opening Tasker Contracts...
      </h1>
      <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
        Routing you to your active bookings, quotes, and funded escrow contracts.
      </p>

      <span className="sr-only">
        Redirecting to tasker workspace bookings tab, please wait...
      </span>
    </div>
  );
}