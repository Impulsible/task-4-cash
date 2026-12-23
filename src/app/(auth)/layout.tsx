import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { AuthCarousel } from '@/components/auth/auth-carousel';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row antialiased selection:bg-navy selection:text-white">
      {/* =========================================================
          LEFT PANE: Minimalist Form with Task 4 Cash Brand
          ========================================================= */}
      <main className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-18 overflow-y-auto">
        {/* Top Header with Brand Logo & Back to Home */}
        <div className="flex items-center justify-between pb-6 mb-2">
          <BrandLogo variant="light" size="md" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy transition-colors bg-slate-100/80 hover:bg-slate-200/80 px-3 py-1.5 rounded-full"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>

        {/* Centered Form Area */}
        <div className="w-full max-w-sm mx-auto my-auto py-2">
          {children}
        </div>

        {/* Bottom Legal / Copyright Footer */}
        <footer className="w-full max-w-sm mx-auto pt-6 text-center text-xs text-slate-400">
          <p>
            By continuing, you agree to Task 4 Cash&apos;s{' '}
            <Link href="/terms" className="text-navy font-semibold hover:underline">
              Terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-navy font-semibold hover:underline">
              Privacy Policy
            </Link>
            .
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