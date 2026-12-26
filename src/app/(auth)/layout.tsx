import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { AuthCarousel } from '@/components/auth/auth-carousel';
import { DynamicYear } from '@/components/ui/dynamic-year';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row antialiased selection:bg-slate-900 selection:text-white">
      {/* =========================================================
          LEFT PANE: Minimalist Form with Task 4 Cash Brand
          ========================================================= */}
      <main className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 overflow-y-auto">
        {/* Top Header with Brand Logo & Back to Home */}
        <div className="flex items-center justify-between pb-6 mb-2">
          <BrandLogo variant="light" size="md" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-700 transition-colors bg-slate-100 hover:bg-slate-200/80 px-3.5 py-1.5 rounded-full cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Centered Form Area */}
        <div className="w-full max-w-sm sm:max-w-md mx-auto my-auto py-2">
          {children}
        </div>

        {/* Bottom Clean Legal / Copyright Footer (Single Source of Truth) */}
        <footer className="w-full max-w-sm sm:max-w-md mx-auto pt-6 text-center text-xs text-slate-400">
          <p>
            &copy; <DynamicYear fallback={2025} /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
          </p>
        </footer>
      </main>

      {/* =========================================================
          RIGHT PANE: Editorial 3-Slide Carousel & Trust Showcase
          ========================================================= */}
      <aside className="hidden lg:flex lg:w-1/2 relative shrink-0">
        <AuthCarousel />
      </aside>
    </div>
  );
}