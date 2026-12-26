import * as React from "react";
import Link from "next/link";
import { CustomerHeader } from "@/components/layout/customer-header";
import { LayoutGrid, Plus, Globe } from "lucide-react";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      <CustomerHeader />

      {/* Main Content View with bottom padding on mobile so fixed nav never blocks content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar matching the exact screenshot design */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 pt-2 pb-3 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-end justify-around max-w-sm mx-auto">
          {/* 1. Dashboard (Green active state with 4-square grid icon) */}
          <Link
            href="/dashboard"
            className="flex flex-col items-center gap-1 text-emerald-600 dark:text-emerald-400 group"
          >
            <LayoutGrid className="w-5 h-5 stroke-[2.2]" />
            <span className="text-[11px] font-semibold tracking-tight">
              Dashboard
            </span>
          </Link>

          {/* 2. Post Task (Green circular button + 'Post Task' lettering) */}
          <Link
            href="/tasks/create"
            className="flex flex-col items-center group -mt-3"
            aria-label="Post a Task"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 transition-transform mb-1">
              <Plus className="w-5 h-5 stroke-[2.8]" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 dark:text-white tracking-tight">
              Post Task
            </span>
          </Link>

          {/* 3. Home (Globe icon matching the screenshot) */}
          <Link
            href="/"
            className="flex flex-col items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 group"
          >
            <Globe className="w-5 h-5 stroke-2" />
            <span className="text-[11px] font-medium tracking-tight">
              Home
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}