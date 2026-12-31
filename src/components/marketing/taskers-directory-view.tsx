"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  Users2,
  Lock,
  ArrowRight,
  PlusCircle,
  Briefcase,
  X,
  Sparkles,
} from "lucide-react";
import { TaskerCard, type TaskerCardProps } from "@/components/shared/tasker-card";
import { cn } from "@/lib/utils";

const TRADE_FILTERS = [
  "All Trades",
  "Electrician",
  "Plumbing",
  "AC Repair",
  "Generator",
  "Cleaning",
  "Carpentry",
  "Inverter & Solar",
  "Moving & Logistics",
] as const;

const LAGOS_LOCATIONS = [
  "All Lagos",
  "Lekki",
  "Victoria Island",
  "Ikeja",
  "Yaba",
  "Surulere",
  "Ajah",
  "Maryland",
  "Magodo",
] as const;

export interface TaskersDirectoryViewProps {
  initialTaskers: TaskerCardProps[];
}

export function TaskersDirectoryView({
  initialTaskers,
}: TaskersDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedTrade, setSelectedTrade] = React.useState<string>("All Trades");
  const [selectedLocation, setSelectedLocation] = React.useState<string>("All Lagos");
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);

  const filteredTaskers = React.useMemo(() => {
    return (initialTaskers || []).filter((tasker) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === "" ||
        (tasker.name && tasker.name.toLowerCase().includes(q)) ||
        (tasker.headline && tasker.headline.toLowerCase().includes(q)) ||
        (tasker.skills &&
          tasker.skills.some((s: string) => s.toLowerCase().includes(q))) ||
        (tasker.bio && tasker.bio.toLowerCase().includes(q));

      const matchesTrade =
        selectedTrade === "All Trades" ||
        (tasker.skills &&
          tasker.skills.some((s: string) =>
            s.toLowerCase().includes(selectedTrade.toLowerCase()),
          )) ||
        (tasker.headline &&
          tasker.headline.toLowerCase().includes(selectedTrade.toLowerCase()));

      const matchesLocation =
        selectedLocation === "All Lagos" ||
        (tasker.city &&
          tasker.city.toLowerCase().includes(selectedLocation.toLowerCase())) ||
        (tasker.state &&
          tasker.state.toLowerCase().includes(selectedLocation.toLowerCase())) ||
        (tasker.location &&
          tasker.location.toLowerCase().includes(selectedLocation.toLowerCase()));

      const matchesVerified = !verifiedOnly || tasker.isVerified;

      return (
        matchesSearch && matchesTrade && matchesLocation && matchesVerified
      );
    });
  }, [
    initialTaskers,
    searchQuery,
    selectedTrade,
    selectedLocation,
    verifiedOnly,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedTrade !== "All Trades" ||
    selectedLocation !== "All Lagos" ||
    verifiedOnly;

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedTrade("All Trades");
    setSelectedLocation("All Lagos");
    setVerifiedOnly(false);
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 antialiased dark:bg-navy-950 dark:text-slate-100">
      {/* 1. Header / Hero Section */}
      <section className="relative overflow-hidden border-b border-navy-800/20 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-14 text-white sm:py-20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-xs font-bold text-emerald-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>NIN &amp; BVN Screened Taskers Across Lagos</span>
          </div>

          <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-5xl lg:text-6xl leading-tight">
            Find Trusted Lagos Taskers
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed">
            Hire verified electricians, plumbers, generator mechanics, cleaners,
            and trade technicians backed by 100% Paystack Escrow Protection.
          </p>

          {/* Search Input Box */}
          <div className="mx-auto mt-8 max-w-2xl">
            <div className="relative flex items-center">
              <label htmlFor="tasker-search" className="sr-only">
                Search taskers by name, trade, or skill
              </label>
              <Search className="absolute left-4.5 h-5 w-5 text-slate-400" />
              <input
                id="tasker-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, trade (e.g. AC Repair, Plumber, Inverter), or skill..."
                className="w-full min-h-12 rounded-2xl border border-white/15 bg-white/10 py-3.5 pr-14 pl-12 text-sm text-white placeholder-slate-400 backdrop-blur-md transition-all focus:border-emerald-400 focus:bg-white/15 focus:outline-hidden focus:ring-2 focus:ring-emerald-400/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="absolute right-2 flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 transition-colors hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Filters & Directory Container */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Filter Controls Bar */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-navy-800 lg:flex-row lg:items-center lg:justify-between">
          {/* Trade Filter Pills */}
          <div
            role="toolbar"
            aria-label="Filter taskers by trade"
            className="scrollbar-none flex items-center gap-2 overflow-x-auto pb-1"
          >
            {TRADE_FILTERS.map((trade) => {
              const isActive = selectedTrade === trade;
              return (
                <button
                  type="button"
                  key={trade}
                  onClick={() => setSelectedTrade(trade)}
                  aria-pressed={isActive}
                  className={cn(
                    "inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-4 text-xs font-bold transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500",
                    isActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white",
                  )}
                >
                  {trade}
                </button>
              );
            })}
          </div>

          {/* Secondary Controls: Location + Verified Switch */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <select
                aria-label="Filter by Lagos Location"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs transition-colors hover:border-slate-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-200"
              >
                {LAGOS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setVerifiedOnly((prev) => !prev)}
              aria-pressed={verifiedOnly}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500",
                verifiedOnly
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800",
              )}
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Verified Only</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-11 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:bg-navy-700"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        <div
          aria-live="polite"
          className="mt-6 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
        >
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filteredTaskers.length}</strong> available taskers
          </span>
          <span className="hidden sm:inline">
            All hires protected by <strong className="text-emerald-600 dark:text-emerald-400">Task 4 Cash Escrow</strong>
          </span>
        </div>

        {/* Grid of Taskers */}
        <div className="mt-6">
          {filteredTaskers.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTaskers.map((tasker) => (
                <TaskerCard key={tasker.userId || tasker.id} {...tasker} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 sm:p-12 text-center dark:border-navy-800 dark:bg-navy-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-navy-800 dark:text-slate-500">
                <Users2 className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                No taskers match your current filter
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 leading-relaxed dark:text-slate-400">
                Try widening your trade category or search query, or post a task
                to receive competitive quotes directly from taskers in your area.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-navy-800 dark:hover:bg-navy-700"
                >
                  Reset All Filters
                </button>
                <Link
                  href="/tasks/create"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Post a Task Now</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* 3. Bottom Trust Bar */}
        <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                100% Escrow Vault
              </h4>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed dark:text-slate-400">
                Payment is locked upfront and only released when you inspect and
                approve the completed work.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                NIN &amp; BVN Validated
              </h4>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed dark:text-slate-400">
                Identity and bank accounts matched against federal Nigerian databases for safety and trust.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-navy-800 dark:text-slate-200">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Become a Tasker
              </h4>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed dark:text-slate-400">
                Have a trade or skill in Lagos? Start earning guaranteed cash with fast daily payouts.
              </p>
              <Link
                href="/become-a-tasker"
                className="mt-2 inline-flex min-h-7 items-center gap-1.5 text-xs font-bold text-emerald-600 transition-colors hover:text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <span>Register as Tasker</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}