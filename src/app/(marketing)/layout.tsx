import * as React from "react";
import { Suspense } from "react";
import { MarketingHeader } from "@/components/layout/marketing-header";
import { MarketingFooter } from "@/components/layout/marketing-footer";

function HeaderFallback() {
  return (
    <header
      role="banner"
      aria-busy="true"
      aria-label="Loading navigation"
      className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-navy-950/90"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-18 sm:px-6 lg:px-8">
        {/* Brand Logo Skeleton */}
        <div className="h-9 w-36 animate-pulse rounded-xl bg-slate-200 dark:bg-navy-800" />

        {/* Desktop Nav Links Skeleton */}
        <div className="hidden items-center gap-4 md:flex">
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
        </div>

        {/* CTA Actions Skeleton */}
        <div className="flex items-center gap-2.5">
          <div className="hidden h-10 w-20 animate-pulse rounded-xl bg-slate-200 sm:block dark:bg-navy-800" />
          <div className="h-10 w-28 animate-pulse rounded-xl bg-slate-200 dark:bg-navy-800" />
        </div>
      </div>
    </header>
  );
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-slate-50 text-navy-950 antialiased selection:bg-emerald-500/20 selection:text-emerald-950 dark:bg-navy-950 dark:text-slate-100 dark:selection:bg-emerald-500/30 dark:selection:text-emerald-200">
      {/* WCAG 2.1 AA Accessible Skip-to-Content Link */}
      <a
        href="#main-content"
        className="sr-only inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-xl transition-all focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-white focus:outline-hidden dark:focus:ring-offset-navy-950"
      >
        Skip to main content
      </a>

      {/* Streaming Suspense Header */}
      <Suspense fallback={<HeaderFallback />}>
        <MarketingHeader />
      </Suspense>

      {/* Single Root Semantic Main Landmark */}
      <main id="main-content" className="flex-1 focus:outline-hidden" tabIndex={-1}>
        {children}
      </main>

      {/* Marketing Footer */}
      <MarketingFooter />
    </div>
  );
}