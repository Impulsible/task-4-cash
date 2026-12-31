import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  MapPin,
  Mail,
  Phone,
  ArrowUpRight,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { CurrentYear } from "@/components/shared/current-year";

export function MarketingFooter() {
  return (
    <footer
      role="contentinfo"
      aria-labelledby="footer-heading"
      className="border-t border-slate-800 bg-slate-950 text-slate-100 transition-colors"
    >
      <h2 id="footer-heading" className="sr-only">
        Task 4 Cash Footer Navigation and Company Details
      </h2>

      {/* 1. Value Proposition & Trust Ribbon */}
      <section
        aria-label="Trust and security highlights"
        className="border-b border-slate-800/80 bg-slate-900/60 py-5 sm:py-6"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-100">
                  Verified Identity
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Government ID &amp; skill-vetted taskers across Lagos.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-100">
                  Traceable Payments
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Ledger-backed escrow released upon verified completion.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-400">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-100">
                  Transparent Reviews
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Genuine ratings strictly tied to funded completed tasks.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-100">
                  Lagos Metro Coverage
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Island, Mainland, Lekki, Ikeja, Yaba &amp; surrounding hubs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Main Navigation Links & Company Info */}
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-6 sm:px-6 sm:pt-10 sm:pb-8 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <BrandLogo size="lg" variant="dark" showTagline />

            <p className="mt-3 max-w-sm text-xs sm:text-sm leading-relaxed text-slate-400">
              Nigeria&apos;s two-sided task marketplace built on Trust &amp;
              Opportunity. Post tasks, compare qualified Lagos professionals,
              and transact with verified escrow security.
            </p>

            <address className="mt-4 flex flex-col gap-2 text-xs text-slate-400 not-italic">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>Victoria Island &amp; Ikeja, Lagos State, Nigeria</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <a
                  href="mailto:support@task4cash.ng"
                  className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                >
                  support@task4cash.ng
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <a
                  href="tel:+23418884242"
                  className="tabular-nums transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                >
                  +234 (0) 1 888 4242
                </a>
              </div>
            </address>
          </div>

          <nav aria-label="Marketplace Navigation">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Marketplace
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs sm:text-sm">
              <li>
                <Link
                  href="/tasks"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Browse Tasks
                </Link>
              </li>
              <li>
                <Link
                  href="/categories"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link
                  href="/taskers"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Find Taskers
                </Link>
              </li>
              <li>
                <Link
                  href="/become-a-tasker"
                  className="inline-flex items-center gap-1 py-0.5 font-semibold text-amber-400 transition-colors hover:text-amber-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded-sm"
                  prefetch={false}
                >
                  <span>Become a Tasker</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Company Navigation">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Company
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs sm:text-sm">
              <li>
                <Link
                  href="/about"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/how-it-works"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/trust-and-safety"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Trust &amp; Safety
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Contact
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Support Navigation">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Support &amp; Legal
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs sm:text-sm">
              <li>
                <Link
                  href="/help"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Help Centre
                </Link>
              </li>
              <li>
                <Link
                  href="/faqs"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-block py-0.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400 rounded-sm"
                  prefetch={false}
                >
                  Privacy Policy (NDPA)
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* 3. Bottom Legal Bar */}
        <div className="mt-6 sm:mt-8 flex flex-col items-center justify-between gap-2.5 border-t border-slate-800/80 pt-4 sm:pt-5 text-xs text-slate-400 sm:flex-row">
          <p className="text-center sm:text-left text-slate-400 font-medium">
            &copy; <CurrentYear fallback={2026} /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
          </p>
          <div className="hidden sm:flex items-center gap-2">
            <span
              className="inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            <span className="text-slate-400 font-medium text-xs">
              Lagos Marketplace Active
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default MarketingFooter;