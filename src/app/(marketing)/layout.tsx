import * as React from "react";
import { Suspense } from "react";
import { MarketingHeader } from "@/components/layout/marketing-header";
import { MarketingFooter } from "@/components/layout/marketing-footer";

/**
 * Header Skeleton Fallback for Next.js 16 Partial Prerendering (PPR)
 * Preserves the exact 72px (desktop) / 64px (mobile) height to prevent CLS.
 */
function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/70 bg-cream/90 backdrop-blur-md dark:border-navy-800/80 dark:bg-navy-950/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-18 sm:px-6 lg:px-8">
        <div className="h-9 w-36 animate-pulse rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="hidden items-center gap-2 md:flex">
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden h-9 w-20 animate-pulse rounded-xl bg-slate-200 sm:block dark:bg-navy-800" />
          <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-200 dark:bg-navy-800" />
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
    <div className="relative flex min-h-screen flex-col bg-cream text-navy-950 antialiased selection:bg-brand-500 selection:text-white dark:bg-navy-950 dark:text-navy-50">
      {/* Skip to Main Content Link for Keyboard Accessibility (WCAG 2.1 AA) */}
      <a
        href="#main-content"
        className="sr-only fixed top-4 left-4 z-100 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition-transform focus:not-sr-only focus:outline-hidden focus:ring-2 focus:ring-gold-400 focus:ring-offset-2"
      >
        Skip to main content
      </a>

      {/* Global Marketing Navigation Header wrapped in Suspense for Next.js 16 PPR */}
      <Suspense fallback={<HeaderFallback />}>
        <MarketingHeader />
      </Suspense>

      {/* Main Marketing Page Canvas (Single Landmark for Accessibility) */}
      <main id="main-content" className="flex-1 focus:outline-hidden" tabIndex={-1}>
        {children}
      </main>

      {/* Global Marketing Footer */}
      <MarketingFooter />
    </div>
  );
}