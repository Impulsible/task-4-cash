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
      className="border-t border-navy-800/20 bg-navy-900 text-navy-100 pb-28 sm:pb-12 md:pb-8"
      role="contentinfo"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Task 4 Cash Footer Navigation and Company Details
      </h2>

      {/* 1. Value Proposition & Trust Ribbon */}
      <div className="border-b border-navy-800 bg-navy-950/70 py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-500/20 bg-brand-500/10 text-brand-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-cream">
                  Verified Identity
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-navy-300">
                  Government ID &amp; skill-vetted taskers across Lagos.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-500/20 bg-brand-500/10 text-brand-400">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-cream">
                  Traceable Payments
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-navy-300">
                  Ledger-backed payments released on confirmed completion.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/20 bg-gold-500/10 text-gold-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-cream">
                  Transparent Reviews
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-navy-300">
                  Genuine ratings strictly tied to completed bookings.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-500/20 bg-brand-500/10 text-brand-400">
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-cream">
                  Lagos Metro Coverage
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-navy-300">
                  Island, Mainland, Lekki, Ikeja, Yaba &amp; surrounding hubs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Navigation Links (Hidden on small mobile screens if desired, or compact column layout) */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <BrandLogo size="lg" variant="dark" showTagline />

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-navy-300">
              Nigeria&apos;s two-sided task marketplace built on Trust &amp; Opportunity. Post any task, compare qualified local taskers, and transact with complete peace of mind.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 text-xs text-navy-300">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-brand-400" />
                <span>Victoria Island &amp; Ikeja, Lagos State, Nigeria</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand-400" />
                <a
                  href="mailto:support@task4cash.ng"
                  className="transition-colors hover:text-white"
                >
                  support@task4cash.ng
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-brand-400" />
                <span className="tabular-nums">+234 (0) 1 888 4242</span>
              </div>
            </div>
          </div>

          <nav aria-label="Marketplace Navigation">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-cream">
              Marketplace
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/tasks"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Browse Tasks
                </Link>
              </li>
              <li>
                <Link
                  href="/categories"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link
                  href="/taskers"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Find Taskers
                </Link>
              </li>
              <li>
                <Link
                  href="/become-a-tasker"
                  className="inline-flex items-center gap-1 font-semibold text-gold-400 transition-colors hover:text-gold-300"
                  prefetch={false}
                >
                  Become a Tasker <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Company Navigation">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-cream">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/about"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/how-it-works"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/trust-and-safety"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Trust &amp; Safety
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Contact
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Support Navigation">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-cream">
              Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/help"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Help Centre
                </Link>
              </li>
              <li>
                <Link
                  href="/faqs"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-navy-300 transition-colors hover:text-white"
                  prefetch={false}
                >
                  Privacy Policy (NDPA)
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* 3. Mobile-First Bottom Legal Bar */}
        <div className="mt-10 sm:mt-12 flex flex-col items-center justify-between gap-3 border-t border-navy-800 pt-6 sm:pt-8 text-xs text-navy-400 sm:flex-row">
          <p className="text-center sm:text-left text-slate-300 font-medium text-[11px] sm:text-xs">
            &copy; <CurrentYear fallback={2026} /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
          </p>
          <div className="hidden sm:flex items-center gap-2">
            <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-brand-400" />
            <span className="text-navy-300 font-medium text-xs">Lagos Marketplace Active</span>
          </div>
        </div>
      </div>
    </footer>
  );
}