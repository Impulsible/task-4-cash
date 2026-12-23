"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { BrandLogo } from "@/components/brand/brand-logo";
import {
  Menu,
  X,
  Plus,
  Briefcase,
  LayoutDashboard,
  Search,
  Grid3X3,
  Users2,
  HelpCircle,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  LogIn,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: "live" | "new";
}

const NAV_LINKS: NavItem[] = [
  {
    href: "/tasks",
    label: "Browse Tasks",
    icon: Search,
    badge: "live",
  },
  {
    href: "/categories",
    label: "Categories",
    icon: Grid3X3,
  },
  {
    href: "/taskers",
    label: "Find Taskers",
    icon: Users2,
  },
  {
    href: "/how-it-works",
    label: "How It Works",
    icon: HelpCircle,
  },
];

/**
 * Subscribes to browser cookie updates safely without triggering
 * cascading re-render warnings or hydration mismatches.
 */
function subscribeToAuthEvents(callback: () => void) {
  window.addEventListener("focus", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("focus", callback);
    window.removeEventListener("storage", callback);
  };
}

function getCookieSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((item) => item.trim().startsWith("session_user_id="));
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Resilient hook supporting both NextAuth & cookie-based sessions
 * in strict compliance with React 19 Hook rules.
 */
function useSafeAuth(): boolean {
  const { status } = useSession();
  const nextAuthAuthed = status === "authenticated";

  const cookieAuthed = React.useSyncExternalStore(
    subscribeToAuthEvents,
    getCookieSnapshot,
    getServerSnapshot
  );

  return nextAuthAuthed || cookieAuthed;
}

export function MarketingHeader() {
  const isAuthenticated = useSafeAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const pathname = usePathname();

  // Intent routing for task creation
  const postTaskHref = isAuthenticated
    ? "/tasks/create"
    : "/login?redirect=/tasks/create";

  // Dynamic elevation on scroll
  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile drawer is open
  React.useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 w-full transition-all duration-200",
          scrolled
            ? "border-b border-navy-900/10 bg-white/95 shadow-xs backdrop-blur-md dark:border-navy-800 dark:bg-navy-950/95"
            : "border-b border-navy-900/5 bg-cream/90 backdrop-blur-xs dark:border-white/5 dark:bg-navy-950/90"
        )}
      >
        <div className="mx-auto flex h-16 sm:h-18 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
          {/* ── 1. Brand Logo & Center Navigation Bar ──────────────────────── */}
          <div className="flex items-center gap-3 xl:gap-6">
            {/* Note: No outer <Link> wrapper here to prevent nested <a> tags */}
            <div className="shrink-0">
              <BrandLogo size="md" />
            </div>

            {/* Segmented Desktop Navigation Pills */}
            <nav
              className="hidden lg:flex items-center gap-1 rounded-2xl border border-navy-900/8 bg-navy-900/4 p-1 backdrop-blur-xs dark:border-white/10 dark:bg-white/5"
              aria-label="Main Navigation"
            >
              {NAV_LINKS.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 xl:px-3.5 py-1.5 text-xs xl:text-sm font-bold transition-all duration-150 active:scale-[0.98]",
                      isActive
                        ? "bg-white text-navy-950 shadow-2xs ring-1 ring-navy-900/8 dark:bg-navy-900 dark:text-white dark:ring-white/15"
                        : "text-ink/80 hover:bg-white/70 hover:text-navy-950 hover:shadow-2xs dark:text-navy-300 dark:hover:bg-navy-800/80 dark:hover:text-white"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 transition-colors",
                        isActive
                          ? "text-brand-600 dark:text-brand-400"
                          : "text-navy-400 group-hover:text-navy-700 dark:text-navy-400 dark:group-hover:text-navy-200"
                      )}
                    />
                    <span>{item.label}</span>

                    {/* Animated LIVE radar beacon badge for Browse Tasks */}
                    {item.badge === "live" && (
                      <span className="relative ml-0.5 inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-brand-700 ring-1 ring-brand-500/20 dark:bg-brand-400/20 dark:text-brand-300">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-600" />
                        </span>
                        Live
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* ── 2. Desktop Actions: Become a Tasker + Sign In + Post Task ────── */}
          <div className="hidden lg:flex items-center gap-2 xl:gap-2.5">
            {!isAuthenticated ? (
              <>
                {/* Supply-Side: Become a Tasker */}
                <Link
                  href="/become-a-tasker"
                  className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-gold-500/25 bg-gold-500/10 px-2.5 xl:px-3.5 py-2 text-xs xl:text-sm font-bold text-navy-900 shadow-2xs transition-all duration-150 hover:bg-gold-500/20 hover:border-gold-500/40 hover:text-navy-950 active:scale-[0.98] dark:border-gold-500/30 dark:bg-gold-500/15 dark:text-gold-200"
                >
                  <Briefcase className="h-3.5 w-3.5 text-gold-600 transition-transform duration-200 group-hover:scale-110 dark:text-gold-400" />
                  <span>Become a Tasker</span>
                </Link>

                {/* Returning Users: Dedicated Sign In Button */}
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-navy-900/10 bg-white/70 px-3 xl:px-3.5 py-2 text-xs xl:text-sm font-bold text-navy-900 shadow-2xs transition-all duration-150 hover:border-navy-900/20 hover:bg-white hover:text-navy-950 hover:shadow-xs active:scale-[0.98] dark:border-navy-700 dark:bg-navy-900 dark:text-navy-100 dark:hover:bg-navy-800"
                >
                  <LogIn className="h-3.5 w-3.5 text-navy-500" />
                  <span>Sign in</span>
                </Link>
              </>
            ) : (
              /* Authenticated User: Dashboard */
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-navy-900/8 bg-white/80 px-3.5 py-2 text-xs xl:text-sm font-bold text-navy-900 shadow-2xs transition-all duration-150 hover:bg-white hover:shadow-xs dark:border-navy-700 dark:bg-navy-900 dark:text-navy-100"
              >
                <LayoutDashboard className="h-4 w-4 text-brand-600" />
                <span>Dashboard</span>
              </Link>
            )}

            {/* Demand-Side CTA: Post a Task */}
            <Link
              href={postTaskHref}
              className="group relative inline-flex items-center justify-center gap-1.5 xl:gap-2 whitespace-nowrap rounded-xl bg-linear-to-b from-brand-500 to-brand-600 px-3.5 xl:px-4.5 py-2 xl:py-2.5 text-xs xl:text-sm font-bold text-white shadow-sm shadow-brand-900/20 ring-1 ring-inset ring-white/25 transition-all duration-200 hover:from-brand-600 hover:to-brand-700 hover:shadow-md hover:shadow-brand-900/30 active:scale-[0.97]"
            >
              <div className="flex h-4 w-4 xl:h-4.5 xl:w-4.5 items-center justify-center rounded-full bg-white/20 transition-transform duration-200 group-hover:rotate-90">
                <Plus className="h-3 w-3 xl:h-3.5 xl:w-3.5 text-white" />
              </div>
              <span>Post a Task</span>
            </Link>
          </div>

          {/* ── 3. Mobile Header Controls ─────────────────────────────────── */}
          <div className="flex items-center gap-2 lg:hidden">
            {/* Mobile Post Task Button */}
            <Link
              href={postTaskHref}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-linear-to-b from-brand-500 to-brand-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs ring-1 ring-inset ring-white/20 transition-all hover:from-brand-600 hover:to-brand-700 active:scale-[0.97]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Post Task</span>
            </Link>

            {/* Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-navy-900/10 bg-white p-1.5 text-navy-800 shadow-2xs transition-colors hover:bg-navy-50 active:scale-[0.95] focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-100"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── 4. Mobile Navigation Drawer ─────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Menu */}
          <div className="fixed inset-x-0 top-16 sm:top-18 z-50 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-navy-900/10 bg-white px-5 py-6 shadow-2xl dark:border-navy-800 dark:bg-navy-950 animate-in slide-in-from-top-2 duration-200">
            {/* Quick Hero Banner inside mobile menu */}
            <div className="mb-5 rounded-2xl bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-4 text-white shadow-md">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Verified Lagos Marketplace</span>
              </div>
              <p className="mt-1 font-heading text-sm font-bold text-cream">
                Need something done in Lagos?
              </p>
              <p className="mt-0.5 text-xs text-navy-300">
                Post your task in 2 minutes & get bids from verified artisans.
              </p>
              <Link
                href={postTaskHref}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-b from-brand-500 to-brand-600 py-2.5 text-xs font-bold text-white shadow-sm ring-1 ring-inset ring-white/20 transition-all hover:from-brand-600 hover:to-brand-700"
              >
                <Plus className="h-4 w-4" />
                <span>Post a Task Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Navigation Links */}
            <div className="space-y-1">
              <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                Explore Marketplace
              </span>

              <nav className="mt-1 flex flex-col space-y-1">
                {NAV_LINKS.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors",
                        isActive
                          ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400"
                          : "text-navy-800 hover:bg-navy-50 dark:text-navy-200 dark:hover:bg-navy-900"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-lg",
                            isActive
                              ? "bg-brand-600 text-white"
                              : "bg-navy-100/70 text-navy-700 dark:bg-navy-800 dark:text-navy-300"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span>{item.label}</span>
                      </div>

                      {item.badge === "live" ? (
                        <span className="flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-brand-700 dark:bg-brand-400/20 dark:text-brand-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-600 animate-pulse" />
                          Live
                        </span>
                      ) : (
                        <ChevronRight className="h-4 w-4 text-navy-300 dark:text-navy-600" />
                      )}
                    </Link>
                  );
                })}

                <Link
                  href="/become-a-tasker"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-gold-500/25 bg-gold-50/60 px-3.5 py-2.5 text-sm font-bold text-navy-900 transition-colors hover:bg-gold-50 dark:border-gold-500/20 dark:bg-gold-950/20 dark:text-gold-300"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-500/20 text-gold-700 dark:text-gold-400">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <span>Become a Tasker</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-black uppercase text-navy-950 shadow-2xs">
                    <Sparkles className="h-2.5 w-2.5" />
                    Earn Cash
                  </span>
                </Link>
              </nav>
            </div>

            {/* Mobile Auth Actions */}
            <div className="mt-5 flex flex-col gap-2 border-t border-navy-100 pt-5 dark:border-navy-800">
              {!isAuthenticated ? (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-navy-200 bg-white py-2.5 text-sm font-bold text-navy-900 shadow-2xs transition-colors hover:bg-navy-50 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-100"
                  >
                    <LogIn className="h-4 w-4 text-navy-500" />
                    <span>Sign in to Account</span>
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center rounded-xl bg-navy-900 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-navy-800 dark:bg-brand-600"
                  >
                    Create Free Account
                  </Link>
                </>
              ) : (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-2.5 text-sm font-bold text-white shadow-xs"
                >
                  <LayoutDashboard className="h-4 w-4 text-brand-400" />
                  <span>Go to Dashboard</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}