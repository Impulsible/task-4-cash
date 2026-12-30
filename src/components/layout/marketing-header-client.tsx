"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";
import {
  Menu,
  X,
  Plus,
  Search,
  Briefcase,
  LayoutDashboard,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  LogIn,
  LogOut,
  Sparkles,
  Loader2,
  Shield,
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

interface MarketingHeaderClientProps {
  user: HeaderUser | null;
  initialMode?: "client" | "tasker";
}

export function MarketingHeaderClient({
  user,
  initialMode = "client",
}: MarketingHeaderClientProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const pathname = usePathname();

  const isAuthenticated = Boolean(user && user.id);
  const isAdmin =
    user?.role === "admin" ||
    user?.email?.toLowerCase() === "admin@task4cash.com.ng";
  const isTasker = !isAdmin && initialMode === "tasker";

  // Dynamic Dashboard routing based on user role
  const dashboardHref = isAdmin
    ? "/admin"
    : isTasker
      ? "/tasker/dashboard"
      : "/dashboard";

  const dashboardLabel = isAdmin
    ? "Admin Console"
    : isTasker
      ? "Workspace"
      : "Dashboard";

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
    : "AD";

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut({ callbackUrl: "/" });
    } catch {
      window.location.href = "/";
    } finally {
      setIsSigningOut(false);
      setMobileMenuOpen(false);
    }
  };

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
          {/* 1. Brand Logo */}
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
              <>
                {/* Mode Switcher is for regular users only */}
                {!isAdmin && <ModeSwitcher currentMode={initialMode} />}

                {/* Dashboard / Admin Console Link */}
                <Link
                  href={dashboardHref}
                  prefetch={false}
                  className={cn(
                    "inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs xl:text-sm font-bold shadow-2xs transition-all duration-150 min-h-11 justify-center",
                    isAdmin
                      ? "border border-emerald-600/30 bg-[#087F5B] text-white hover:bg-emerald-700"
                      : "border border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                  )}
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-200" />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                      {userInitials}
                    </div>
                  )}
                  <span>{dashboardLabel}</span>
                </Link>
              </>
            )}

            {/* Context-Aware Primary Action Button */}
            {!isAdmin && (
              isTasker ? (
                <Link
                  href="/tasks"
                  prefetch={false}
                  className="group relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs xl:text-sm font-bold text-white shadow-xs shadow-emerald-600/20 active:scale-[0.98] transition-all min-h-11"
                >
                  <Search className="h-3.5 w-3.5 text-white transition-transform duration-200 group-hover:scale-110" />
                  <span>Find Tasks</span>
                </Link>
              ) : (
                <Link
                  href={postTaskHref}
                  prefetch={false}
                  className="group relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs xl:text-sm font-bold text-white shadow-xs shadow-emerald-600/20 active:scale-[0.98] transition-all min-h-11"
                >
                  <Plus className="h-3.5 w-3.5 text-white transition-transform duration-200 group-hover:rotate-90" />
                  <span>Post a Task</span>
                </Link>
              )
            )}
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
            {/* Authenticated User Banner */}
            {isAuthenticated && (
              <div className="mb-4 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-200/80 dark:bg-navy-900/80 dark:border-navy-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-black text-white shadow-2xs",
                        isAdmin ? "bg-[#087F5B]" : "bg-emerald-600"
                      )}
                    >
                      {isAdmin ? <Shield className="h-5 w-5" /> : userInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-navy-950 dark:text-white">
                        {user?.name || (isAdmin ? "Super Admin" : "Task4Cash User")}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {user?.email || ""}
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <span className="shrink-0 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                      ADMIN
                    </span>
                  )}
                </div>

                {/* Role Switcher only shown to regular users */}
                {!isAdmin && (
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-navy-900/60 p-2.5 border border-slate-200 dark:border-navy-800">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Switch Role:
                    </span>
                    <ModeSwitcher currentMode={initialMode} />
                  </div>
                )}
              </div>
            )}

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

                {/* Hide "Become a Tasker" from Super Admin */}
                {!isTasker && !isAdmin && (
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
                )}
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
                <>
                  {/* Dashboard / Admin Console Link */}
                  <Link
                    href={dashboardHref}
                    prefetch={false}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white shadow-xs min-h-11 transition-colors",
                      isAdmin
                        ? "bg-[#087F5B] hover:bg-emerald-700"
                        : "bg-navy-950 hover:bg-navy-900 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    )}
                  >
                    {isAdmin ? (
                      <ShieldCheck className="h-4 w-4 text-white" />
                    ) : (
                      <LayoutDashboard className="h-4 w-4 text-emerald-400 dark:text-white" />
                    )}
                    <span>Go to {dashboardLabel}</span>
                  </Link>

                  {/* Sign Out Button */}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/80 py-2.5 text-sm font-bold text-red-700 shadow-2xs transition-colors hover:bg-red-100 hover:border-red-300 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 min-h-11 cursor-pointer disabled:opacity-60"
                  >
                    {isSigningOut ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-red-600 dark:text-red-400" />
                        <span>Signing out...</span>
                      </>
                    ) : (
                      <>
                        <LogOut className="h-4 w-4 text-red-600 dark:text-red-400" />
                        <span>Sign Out</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}