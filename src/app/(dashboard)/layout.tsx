import * as React from "react";
import Link from "next/link";
import { CustomerHeader } from "@/components/layout/customer-header";
import { LayoutGrid, PlusCircle, Globe } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      <CustomerHeader />

      {/* Main Content View with mobile safe-padding */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (Pixel-matched to screenshot) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 pt-1.5 pb-2 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-end justify-around max-w-sm mx-auto">
          {/* 1. Dashboard (Active Green) */}
          <Link
            href="/dashboard"
            className="flex flex-col items-center gap-1 text-emerald-700 dark:text-emerald-400 group min-w-16"
          >
            <LayoutGrid className="w-6 h-6 stroke-[2.2]" />
            <span className="text-[12px] font-bold tracking-tight">
              Dashboard
            </span>
          </Link>

          {/* 2. Post Task (Emerald Disc with Circled Plus + Bold Label) */}
          <Link
            href="/tasks/create"
            className="flex flex-col items-center group -mt-5 min-w-16"
            aria-label="Post Task"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-900/20 ring-4 ring-white dark:ring-slate-900 transition-all mb-1">
              <PlusCircle className="w-7 h-7 stroke-2" />
            </div>
            <span className="text-[12px] font-bold text-slate-900 dark:text-white tracking-tight">
              Post Task
            </span>
          </Link>

          {/* 3. Home (Muted Globe) */}
          <Link
            href="/"
            className="flex flex-col items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 group min-w-16"
          >
            <Globe className="w-6 h-6 stroke-[1.8]" />
            <span className="text-[12px] font-medium tracking-tight">
              Home
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}