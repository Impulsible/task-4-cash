"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/brand-logo";
import {
  Menu,
  X,
  Plus,
  Briefcase,
  LayoutDashboard,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  LogIn,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeaderUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
}

interface NavItem {
  href: string;
  label: string;
  badge?: "live" | "new";
}

const NAV_LINKS: NavItem[] = [
  { href: "/tasks", label: "Browse Tasks", badge: "live" },
  { href: "/categories", label: "Categories" },
  { href: "/taskers", label: "Find Taskers" },
  { href: "/how-it-works", label: "How It Works" },
];

export function MarketingHeaderClient({ user }: { user: HeaderUser | null }) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const pathname = usePathname();

  const isAuthenticated = Boolean(user && user.id);
  const postTaskHref = isAuthenticated
    ? "/tasks/create"
    : "/login?redirect=/tasks/create";

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
            ? "border-b border-slate-200/80 bg-white/95 shadow-xs backdrop-blur-md dark:border-navy-800 dark:bg-navy-950/95"
            : "border-b border-slate-200/40 bg-white/80 backdrop-blur-xs dark:border-navy-800/40 dark:bg-navy-950/80"
        )}
      >
        <div className="mx-auto flex h-16 sm:h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* 1. Single Unified Brand Logo */}
          <div className="flex shrink-0 items-center">
            <BrandLogo size="md" />
          </div>

          {/* 2. Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-6 xl:gap-8"
            aria-label="Main Navigation"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname?.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative inline-flex items-center gap-1.5 py-1 text-xs xl:text-sm font-bold tracking-tight transition-colors duration-150",
                    isActive
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-600 hover:text-navy-950 dark:text-slate-300 dark:hover:text-white"
                  )}
                >
                  <span>{item.label}</span>

                  {item.badge === "live" && (
                    <span className="relative flex h-2 w-2 items-center justify-center">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    </span>
                  )}

                  {isActive && (
                    <span className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* 3. Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0 ml-6">
            {!isAuthenticated ? (
              <>
                <Link
                  href="/register?role=tasker"
                  prefetch={false}
                  className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-500/25 bg-amber-50/80 px-3.5 py-2 text-xs xl:text-sm font-bold text-navy-950 transition-all duration-150 hover:bg-amber-100 hover:border-amber-500/40 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200 min-h-11 justify-center"
                >
                  <Briefcase className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 transition-transform duration-200 group-hover:scale-110" />
                  <span>Become a Tasker</span>
                </Link>

                <Link
                  href="/login"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs xl:text-sm font-bold text-navy-950 shadow-2xs transition-all duration-150 hover:border-slate-300 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-900 dark:text-white dark:hover:bg-navy-800 min-h-11 justify-center"
                >
                  <LogIn className="h-3.5 w-3.5 text-slate-400" />
                  <span>Sign In</span>
                </Link>
              </>
            ) : (
              <Link
                href="/dashboard"
                prefetch={false}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs xl:text-sm font-bold text-emerald-900 shadow-2xs transition-all duration-150 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200 min-h-11 justify-center"
              >
                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  {userInitials}
                </div>
                <LayoutDashboard className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Dashboard</span>
              </Link>
            )}

            {/* Post a Task Button */}
            <Link
              href={postTaskHref}
              prefetch={false}
              className="group relative inline-flex items-center justify-center gap-1.5 xl:gap-2 whitespace-nowrap rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 xl:px-4.5 py-2 xl:py-2.5 text-xs xl:text-sm font-black uppercase tracking-wider text-white shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all min-h-11"
            >
              <Plus className="h-3.5 w-3.5 text-white transition-transform duration-200 group-hover:rotate-90" />
              <span>Post a Task</span>
            </Link>
          </div>

          {/* 4. Mobile Menu Hamburger */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-navy-900 shadow-2xs transition-colors hover:bg-slate-50 active:scale-[0.95] dark:border-navy-800 dark:bg-navy-900 dark:text-white cursor-pointer"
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

      {/* 5. Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <div className="fixed inset-x-0 top-16 sm:top-18 z-50 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-slate-200 bg-white px-5 py-6 shadow-2xl dark:border-navy-800 dark:bg-navy-950 animate-in slide-in-from-top-2 duration-200">
            {/* Banner */}
            <div className="mb-5 rounded-2xl bg-navy-950 p-4 text-white shadow-md border border-navy-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Verified Lagos Marketplace</span>
              </div>
              <p className="mt-1 font-heading text-sm font-black text-white">
                Need something done in Lagos?
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Post your task in 2 minutes &amp; get bids from verified taskers.
              </p>
              <Link
                href={postTaskHref}
                prefetch={false}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-bold text-white shadow-sm transition-all min-h-11"
              >
                <Plus className="h-4 w-4" />
                <span>Post a Task Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Navigation Links */}
            <div className="space-y-1">
              <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Explore Marketplace
              </span>

              <nav className="mt-1 flex flex-col space-y-1">
                {NAV_LINKS.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/" &&
                      pathname?.startsWith(`${item.href}/`));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={false}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors min-h-11",
                        isActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-navy-900"
                      )}
                    >
                      <span>{item.label}</span>

                      {item.badge === "live" ? (
                        <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                          Live
                        </span>
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-300 dark:text-navy-600" />
                      )}
                    </Link>
                  );
                })}

                <Link
                  href="/register?role=tasker"
                  prefetch={false}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-50/60 px-3.5 py-2.5 text-sm font-bold text-navy-950 transition-colors hover:bg-amber-100/60 dark:border-amber-500/20 dark:bg-amber-950/20 dark:text-amber-300 min-h-11"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <span>Become a Tasker</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black uppercase text-navy-950 shadow-2xs">
                    <Sparkles className="h-2.5 w-2.5" />
                    Earn Cash
                  </span>
                </Link>
              </nav>
            </div>

            {/* Mobile Auth Actions */}
            <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-5 dark:border-navy-800">
              {!isAuthenticated ? (
                <>
                  <Link
                    href="/login"
                    prefetch={false}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-navy-950 shadow-2xs transition-colors hover:bg-slate-50 dark:border-navy-800 dark:bg-navy-900 dark:text-white min-h-11"
                  >
                    <LogIn className="h-4 w-4 text-slate-400" />
                    <span>Sign In to Account</span>
                  </Link>
                  <Link
                    href="/register"
                    prefetch={false}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center rounded-xl bg-navy-950 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-navy-900 dark:bg-emerald-600 min-h-11"
                  >
                    Create Free Account
                  </Link>
                </>
              ) : (
                <Link
                  href="/dashboard"
                  prefetch={false}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-950 py-2.5 text-sm font-bold text-white shadow-xs min-h-11"
                >
                  <LayoutDashboard className="h-4 w-4 text-emerald-400" />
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