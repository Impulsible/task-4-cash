// src/app/(tasker)/layout.tsx
import { Suspense } from "react";
import Link from "next/link";
import { TaskerNav } from "@/components/layout/tasker-nav";
import {
  LayoutDashboard,
  Search,
  PlusCircle,
  FileCheck,
  User,
  ShieldCheck,
} from "lucide-react";

/**
 * Navigation Header Fallback Skeleton
 */
function NavSkeleton() {
  return (
    <header
      aria-busy="true"
      aria-label="Loading tasker navigation"
      className="sticky top-0 z-40 h-14 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md sm:h-16 animate-pulse dark:border-slate-800 dark:bg-slate-900/95"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="h-8 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="h-8 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </header>
  );
}

export default function TaskerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 antialiased text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 1. Skip to Content Accessibility Anchor (WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-xl focus:ring-2 focus:ring-emerald-500 dark:focus:bg-white dark:focus:text-slate-900"
      >
        Skip to main workspace
      </a>

      {/* 2. Sticky Header Navigation Bar */}
      <Suspense fallback={<NavSkeleton />}>
        <TaskerNav />
      </Suspense>

      {/* 3. Primary Semantic Workspace Landmark */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pb-28 sm:pb-32 md:pb-10 focus:outline-hidden"
      >
        {children}
      </main>

      {/* 4. Desktop Trust & Regulatory Footer */}
      <footer className="hidden border-t border-slate-200/80 bg-white py-6 md:block dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Task4Cash Escrow Shield
            </span>
            <span>•</span>
            <span>100% Milestone Funded Guarantee (90% Net Payout)</span>
          </div>

          <div className="flex items-center gap-4 font-medium">
            <Link
              href="/help"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Help &amp; Support
            </Link>
            <Link
              href="/trust-and-safety"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Trust &amp; Safety
            </Link>
            <Link
              href="/privacy"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              NDPA 2023 Privacy
            </Link>
            <Link
              href="/terms"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>

      {/* 5. Mobile Sticky Bottom Navigation Bar with Crisp Micro-Icon Treatments */}
      <nav
        aria-label="Tasker Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.04)] backdrop-blur-md md:hidden dark:border-slate-800/90 dark:bg-slate-900/95"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {/* ── 1. Dashboard Tab ── */}
          <Link
            href="/tasker/dashboard"
            className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
              <LayoutDashboard className="h-4 w-4 stroke-2" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
              Dashboard
            </span>
          </Link>

          {/* ── 2. Find Work Tab ── */}
          <Link
            href="/tasks"
            className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
              <Search className="h-4 w-4 stroke-2" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
              Find Work
            </span>
          </Link>

          {/* ── 3. Elevated Center Action Disc (Signature Double-Ring Design) ── */}
          <div className="flex flex-1 items-center justify-center">
            <Link
              href="/tasks/create"
              aria-label="Post a Task on Task4Cash"
              className="group relative -mt-6 flex flex-col items-center justify-center transition-transform active:scale-95"
            >
              {/* Outer Ring Cutout */}
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 ring-4 ring-white transition-all group-hover:bg-emerald-700 dark:bg-emerald-500 dark:ring-slate-900 dark:group-hover:bg-emerald-600">
                {/* Inner Ring Icon */}
                <PlusCircle className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
              </div>
              <span className="mt-1 text-[10px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                Post Task
              </span>
            </Link>
          </div>

          {/* ── 4. My Quotes Tab (With Active Status Dot) ── */}
          <Link
            href="/my-applications"
            className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
          >
            <div className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
              <FileCheck className="h-4 w-4 stroke-2" aria-hidden="true" />
              {/* Active quotes/bids indicator dot */}
              <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
              My Quotes
            </span>
          </Link>

          {/* ── 5. Profile Tab ── */}
          <Link
            href="/profile"
            className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
              <User className="h-4 w-4 stroke-2" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
              Profile
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}