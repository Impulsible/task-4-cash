import * as React from "react";
import Link from "next/link";
import { CustomerHeader } from "@/components/layout/customer-header";
import { LayoutDashboard, Plus, Home } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      {/* Unified Customer Header with Mode Switcher & Notification Bell */}
      <CustomerHeader />

      {/* Main Content View with bottom padding on mobile for the fixed nav bar */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (3 items: Dashboard, Floating Post Task, Home) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-6 py-2 shadow-lg"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-center justify-around max-w-sm mx-auto relative">
          {/* Item 1: Dashboard */}
          <Link
            href="/dashboard"
            className="flex flex-col items-center gap-1 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 text-[11px] font-medium transition-colors"
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </Link>

          {/* Item 2: Floating Post Task */}
          <div className="relative -top-4">
            <Link
              href="/tasks/create"
              className="flex items-center justify-center w-12 h-12 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
              aria-label="Post a new task"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </Link>
          </div>

          {/* Item 3: Home */}
          <Link
            href="/"
            className="flex flex-col items-center gap-1 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 text-[11px] font-medium transition-colors"
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}