import * as React from 'react';
import { Suspense } from 'react';
import { MarketingHeader } from '@/components/layout/marketing-header';
import { MarketingFooter } from '@/components/layout/marketing-footer';

export const instant = false;

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/70 bg-white/90 backdrop-blur-md dark:border-navy-800/80 dark:bg-navy-950/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-18 sm:px-6 lg:px-8">
        <div className="h-9 w-36 animate-pulse rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="hidden items-center gap-3 md:flex">
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-navy-800" />
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden h-9 w-24 animate-pulse rounded-xl bg-slate-200 sm:block dark:bg-navy-800" />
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
    <div className="relative flex min-h-screen flex-col bg-slate-50 text-navy-950 antialiased dark:bg-navy-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only fixed top-4 left-4 z-100 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition-transform focus:not-sr-only focus:ring-2 focus:ring-amber-400 focus:ring-offset-2"
      >
        Skip to main content
      </a>

      {/* Streaming Suspense Header */}
      <Suspense fallback={<HeaderFallback />}>
        <MarketingHeader />
      </Suspense>

      <main id="main-content" className="flex-1 focus:outline-hidden" tabIndex={-1}>
        {children}
      </main>

      <MarketingFooter />
    </div>
  );
}