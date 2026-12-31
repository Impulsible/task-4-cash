// src/app/layout.tsx or your unified dashboard layout
import * as React from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { taskerProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { CustomerHeader } from "@/components/layout/customer-header";
import {
  LayoutGrid,
  ClipboardList,
  PlusCircle,
  Globe,
  User,
  ShieldCheck,
  Loader2,
  Search,
  Briefcase,
  FileCheck,
} from "lucide-react";
import { CurrentYear } from "@/components/shared/current-year";

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
    </header>
  );
}

function MainContentFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-64 w-full flex-col items-center justify-center gap-3 py-16 text-slate-400 dark:text-slate-500"
    >
      <Loader2
        className="h-6 w-6 animate-spin text-emerald-600 dark:text-emerald-400"
        aria-hidden="true"
      />
      <span className="text-xs font-semibold">Loading dashboard content...</span>
    </div>
  );
}

export default async function UnifiedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Determine user role securely
  const user = await getCurrentUser();

  let isTasker = false;
  if (user?.id) {
    const [taskerProf] = await db
      .select({ id: taskerProfiles.id })
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1)
      .catch(() => []);

    isTasker = Boolean(taskerProf?.id) || (user as { role?: string }).role === "tasker";
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      {/* Skip to Main Content Accessibility Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
      >
        Skip to main content
      </a>

      {/* 1. Top Header */}
      <React.Suspense fallback={<HeaderFallback />}>
        <CustomerHeader />
      </React.Suspense>

      {/* 2. Main Scrollable Content */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pb-32 lg:px-8 md:pb-8 outline-hidden"
      >
        <React.Suspense fallback={<MainContentFallback />}>
          {children}
        </React.Suspense>
      </main>

      {/* 3. Footer */}
      <footer className="mt-auto w-full border-t border-slate-200/80 bg-white/80 pt-6 pb-28 md:pb-8 transition-colors dark:border-slate-800/80 dark:bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 text-xs text-slate-500 md:flex-row dark:text-slate-400">
            <p className="w-full text-center text-xs font-medium text-slate-600 md:w-auto md:text-left dark:text-slate-300">
              &copy; <CurrentYear fallback={2026} /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
            </p>

            <div className="hidden items-center gap-6 md:flex">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Lagos Escrow Protected</span>
              </span>

              <nav
                className="flex items-center gap-1 text-slate-500 dark:text-slate-400"
                aria-label="Footer Legal Navigation"
              >
                <Link
                  href="/terms"
                  className="inline-flex min-h-11 items-center px-2 hover:text-emerald-600 transition-colors dark:hover:text-emerald-400"
                  prefetch={false}
                >
                  Terms
                </Link>
                <span aria-hidden="true">&bull;</span>
                <Link
                  href="/privacy"
                  className="inline-flex min-h-11 items-center px-2 hover:text-emerald-600 transition-colors dark:hover:text-emerald-400"
                  prefetch={false}
                >
                  Privacy
                </Link>
                <span aria-hidden="true">&bull;</span>
                <Link
                  href="/how-it-works"
                  className="inline-flex min-h-11 items-center px-2 hover:text-emerald-600 transition-colors dark:hover:text-emerald-400"
                  prefetch={false}
                >
                  Escrow &amp; Safe Pay
                </Link>
                <span aria-hidden="true">&bull;</span>
                <Link
                  href="/help"
                  className="inline-flex min-h-11 items-center px-2 hover:text-emerald-600 transition-colors dark:hover:text-emerald-400"
                  prefetch={false}
                >
                  Help
                </Link>
              </nav>
            </div>
          </div>
        </div>
      </footer>

      {/* 4. Unified Role-Aware Mobile 5-Tab Navigation Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.04)] backdrop-blur-md md:hidden dark:border-slate-800/90 dark:bg-slate-900/95"
        aria-label="Mobile Navigation"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {/* ── Tab 1: Dashboard / Workspace ── */}
          <Link
            href="/dashboard"
            className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
              <LayoutGrid className="h-4 w-4 stroke-2" aria-hidden="true" />
            </div>
            <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
              {isTasker ? "Workspace" : "Dashboard"}
            </span>
          </Link>

          {/* ── Tab 2: My Tasks (Client) OR My Quotes (Tasker) ── */}
          {isTasker ? (
            <Link
              href="/my-applications"
              className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
            >
              <div className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
                <FileCheck className="h-4 w-4 stroke-2" aria-hidden="true" />
              </div>
              <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
                Quotes
              </span>
            </Link>
          ) : (
            <Link
              href="/my-tasks"
              className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
            >
              <div className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
                <ClipboardList className="h-4 w-4 stroke-2" aria-hidden="true" />
                <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
              </div>
              <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
                My Tasks
              </span>
            </Link>
          )}

          {/* ── Tab 3: Center Disc: Post Task (Client) OR Find Tasks (Tasker) ── */}
          <div className="flex flex-1 items-center justify-center">
            {isTasker ? (
              <Link
                href="/tasks"
                aria-label="Find Tasks"
                className="group relative -mt-6 flex flex-col items-center justify-center transition-transform active:scale-95"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 ring-4 ring-white transition-all group-hover:bg-emerald-700 dark:bg-emerald-500 dark:ring-slate-900 dark:group-hover:bg-emerald-600">
                  <Search className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
                </div>
                <span className="mt-1 text-[10px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Find Tasks
                </span>
              </Link>
            ) : (
              <Link
                href="/tasks/create"
                aria-label="Post a Task"
                className="group relative -mt-6 flex flex-col items-center justify-center transition-transform active:scale-95"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 ring-4 ring-white transition-all group-hover:bg-emerald-700 dark:bg-emerald-500 dark:ring-slate-900 dark:group-hover:bg-emerald-600">
                  <PlusCircle className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
                </div>
                <span className="mt-1 text-[10px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Post Task
                </span>
              </Link>
            )}
          </div>

          {/* ── Tab 4: Active Bookings (Tasker) OR Marketplace Home (Client) ── */}
          {isTasker ? (
            <Link
              href="/bookings"
              className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
                <Briefcase className="h-4 w-4 stroke-2" aria-hidden="true" />
              </div>
              <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
                Contracts
              </span>
            </Link>
          ) : (
            <Link
              href="/"
              className="group flex min-h-11 min-w-14 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-50 group-hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-400">
                <Globe className="h-4 w-4 stroke-2" aria-hidden="true" />
              </div>
              <span className="text-[10px] font-semibold tracking-tight text-slate-600 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-400">
                Home
              </span>
            </Link>
          )}

          {/* ── Tab 5: Profile ── */}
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