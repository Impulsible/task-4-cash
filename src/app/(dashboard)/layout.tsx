import * as React from "react";
import Link from "next/link";
import { CustomerHeader } from "@/components/layout/customer-header";
import { LayoutGrid, PlusCircle, Globe, ShieldCheck } from "lucide-react";
import { CurrentYear } from "@/components/shared/current-year";

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="h-8 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
    </header>
  );
}

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <React.Suspense fallback={<HeaderFallback />}>
        <CustomerHeader />
      </React.Suspense>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <React.Suspense
          fallback={
            <div className="py-12 text-center text-slate-400">Loading...</div>
          }
        >
          {children}
        </React.Suspense>
      </main>

      {/* Dashboard Global Footer (Appears on all dashboard pages) */}
      <footer className="mt-auto border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-900/60 pb-28 md:pb-8 pt-6 sm:pt-8 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            {/* Dynamic Copyright Year & Escrow Badge */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1.5 text-center md:text-left">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                &copy; <CurrentYear fallback={2026} /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Lagos Escrow Protected</span>
              </span>
            </div>

            {/* Quick Links */}
            <nav
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-600 dark:text-slate-400"
              aria-label="Footer Navigation"
            >
              <Link
                href="/terms"
                className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1"
                prefetch={false}
              >
                Terms of Service
              </Link>
              <Link
                href="/privacy"
                className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1"
                prefetch={false}
              >
                Privacy Policy
              </Link>
              <Link
                href="/how-it-works"
                className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1"
                prefetch={false}
              >
                Escrow &amp; Safe Pay
              </Link>
              <Link
                href="/help"
                className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1"
                prefetch={false}
              >
                Help Center
              </Link>
            </nav>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 px-6 pt-1.5 pb-3 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-end justify-around max-w-sm mx-auto">
          {/* 1. Dashboard (Active Green) */}
          <Link
            href="/dashboard"
            className="flex flex-col items-center gap-1 text-emerald-700 dark:text-emerald-400 group min-w-16 min-h-11 justify-center"
          >
            <LayoutGrid className="w-5 h-5 stroke-[2.2]" />
            <span className="text-[11px] font-bold tracking-tight">
              Dashboard
            </span>
          </Link>

          {/* 2. Post Task (Emerald Raised Action Disc) */}
          <Link
            href="/tasks/create"
            className="flex flex-col items-center group -mt-5 min-w-16"
            aria-label="Post Task"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-900/20 ring-4 ring-white dark:ring-slate-900 transition-all mb-0.5">
              <PlusCircle className="w-6 h-6 stroke-2" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 dark:text-white tracking-tight">
              Post Task
            </span>
          </Link>

          {/* 3. Browse / Home */}
          <Link
            href="/"
            className="flex flex-col items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 group min-w-16 min-h-11 justify-center"
          >
            <Globe className="w-5 h-5 stroke-[1.8]" />
            <span className="text-[11px] font-medium tracking-tight">
              Home
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}