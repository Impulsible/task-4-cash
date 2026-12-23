import * as React from "react";
import { MarketingHeader } from "@/components/layout/marketing-header";
import { MarketingFooter } from "@/components/layout/marketing-footer";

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

      {/* Global Marketing Navigation Header */}
      <MarketingHeader />

      {/* Main Marketing Page Canvas */}
      <main id="main-content" className="flex-1 focus:outline-hidden" tabIndex={-1}>
        {children}
      </main>

      {/* Global Marketing Footer */}
      <MarketingFooter />
    </div>
  );
}