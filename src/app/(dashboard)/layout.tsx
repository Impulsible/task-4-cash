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
      {/* 1. Top Header */}
      <React.Suspense fallback={<HeaderFallback />}>
        <CustomerHeader />
      </React.Suspense>

      {/* 2. Main Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <React.Suspense
          fallback={
            <div className="py-12 text-center text-slate-400">Loading...</div>
          }
        >
          {children}
        </React.Suspense>
      </main>

      {/* 3. Mobile-First Dashboard Footer */}
      <footer className="mt-auto w-full border-t border-slate-200/80 bg-white/80 dark:border-slate-800/80 dark:bg-slate-900/60 pt-5 md:pt-6 pb-28 md:pb-8 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 md:gap-4 text-xs text-slate-500 dark:text-slate-400">
            {/* Mobile Default: ONLY Copyright Text (Centered, Clear, Minimal) */}
            <p className="w-full md:w-auto text-center md:text-left font-medium text-slate-600 dark:text-slate-300 leading-relaxed text-[11px] sm:text-xs">
              &copy; <CurrentYear fallback={2026} /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
            </p>

            {/* Desktop Enhancement (Hidden on Mobile, Flex on Desktop) */}
            <div className="hidden md:flex items-center gap-6">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Lagos Escrow Protected</span>
              </span>

              <nav
                className="flex items-center gap-4 font-medium text-slate-500 dark:text-slate-400"
                aria-label="Footer Navigation"
              >
                <Link
                  href="/terms"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  prefetch={false}
                >
                  Terms of Service
                </Link>
                <span>&bull;</span>
                <Link
                  href="/privacy"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  prefetch={false}
                >
                  Privacy Policy
                </Link>
                <span>&bull;</span>
                <Link
                  href="/how-it-works"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  prefetch={false}
                >
                  Escrow &amp; Safe Pay
                </Link>
                <span>&bull;</span>
                <Link
                  href="/help"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  prefetch={false}
                >
                  Help Center
                </Link>
              </nav>
            </div>
          </div>
        </div>
      </footer>

      {/* 4. Mobile Bottom Navigation Bar (44px+ Touch Targets) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 px-6 pt-1.5 pb-3 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-end justify-around max-w-sm mx-auto">
          {/* Dashboard */}
          <Link
            href="/dashboard"
            className="flex flex-col items-center gap-1 text-emerald-700 dark:text-emerald-400 group min-w-16 min-h-11 justify-center active:scale-95 transition-transform"
          >
            <LayoutGrid className="w-5 h-5 stroke-[2.2]" />
            <span className="text-[11px] font-bold tracking-tight">
              Dashboard
            </span>
          </Link>

          {/* Post Task (Floating Disc) */}
          <Link
            href="/tasks/create"
            className="flex flex-col items-center group -mt-5 min-w-16 active:scale-95 transition-transform"
            aria-label="Post Task"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center shadow-lg shadow-emerald-900/20 ring-4 ring-white dark:ring-slate-900 transition-all mb-0.5">
              <PlusCircle className="w-6 h-6 stroke-2" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 dark:text-white tracking-tight">
              Post Task
            </span>
          </Link>

          {/* Home */}
          <Link
            href="/"
            className="flex flex-col items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 group min-w-16 min-h-11 justify-center active:scale-95 transition-transform"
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