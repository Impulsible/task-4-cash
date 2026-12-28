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
} from "lucide-react";
import { TaskerCard, TaskerCardProps } from "@/components/shared/tasker-card";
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
];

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
];

export interface TaskersDirectoryViewProps {
  initialTaskers: TaskerCardProps[];
}

export function TaskersDirectoryView({
  initialTaskers,
}: TaskersDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedTrade, setSelectedTrade] = React.useState("All Trades");
  const [selectedLocation, setSelectedLocation] = React.useState("All Lagos");
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);

  const filteredTaskers = React.useMemo(() => {
    return (initialTaskers || []).filter((tasker) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === "" ||
        (tasker.name && tasker.name.toLowerCase().includes(q)) ||
        (tasker.headline && tasker.headline.toLowerCase().includes(q)) ||
        (tasker.skills &&
          tasker.skills.some((s: string) => s.toLowerCase().includes(q)));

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
          tasker.state
            .toLowerCase()
            .includes(selectedLocation.toLowerCase())) ||
        (tasker.lga &&
          tasker.lga.toLowerCase().includes(selectedLocation.toLowerCase()));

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

  return (
    <div className="min-h-screen bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Header / Hero */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-bold text-brand-300">
            <ShieldCheck className="h-4 w-4 text-brand-400" />
            <span>NIN & BVN Screened Taskers Across Lagos</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            Find Trusted Lagos Taskers
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            Hire verified electricians, plumbers, generator mechanics, cleaners,
            and taskers backed by 100% Escrow Protection.
          </p>

          {/* Search Box */}
          <div className="mx-auto mt-8 max-w-2xl">
            <div className="relative flex items-center">
              <Search className="absolute left-4.5 h-5 w-5 text-navy-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, trade (e.g. AC Repair, Plumber, Inverter), or skill..."
                className="w-full rounded-2xl border border-white/10 bg-white/10 py-4 pr-12 pl-12 text-sm text-white placeholder-navy-300 backdrop-blur-md transition-all focus:border-gold-400 focus:bg-white/15 focus:outline-hidden focus:ring-2 focus:ring-gold-400/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-4 rounded-lg px-2 py-1 text-xs font-semibold text-navy-300 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Filters & Directory Container */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Filter Controls Bar */}
        <div className="flex flex-col gap-4 border-b border-navy-800/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Trade Filter Pills */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {TRADE_FILTERS.map((trade) => {
              const isActive = selectedTrade === trade;
              return (
                <button
                  type="button"
                  key={trade}
                  onClick={() => setSelectedTrade(trade)}
                  className={cn(
                    "shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all",
                    isActive
                      ? "bg-navy-900 text-white shadow-xs dark:bg-brand-600"
                      : "border border-navy-800/10 bg-white text-navy-700 hover:bg-navy-50 hover:text-navy-950 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-300",
                  )}
                >
                  {trade}
                </button>
              );
            })}
          </div>

          {/* Secondary Controls: Location + Verified Switch */}
          <div className="flex items-center gap-3">
            <select
              aria-label="Filter by Location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="rounded-xl border border-navy-800/10 bg-white px-3 py-2 text-xs font-bold text-navy-800 focus:outline-hidden dark:border-navy-800 dark:bg-navy-900 dark:text-navy-200"
            >
              {LAGOS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setVerifiedOnly((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors",
                verifiedOnly
                  ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                  : "border-navy-800/10 bg-white text-navy-700 hover:bg-navy-50 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-300",
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
              <span>Verified Only</span>
            </button>
          </div>
        </div>

        {/* Results Counter */}
        <div className="mt-6 flex items-center justify-between text-xs text-navy-600 dark:text-navy-400">
          <span>
            Showing <strong>{filteredTaskers.length}</strong> available taskers
          </span>
          <span className="hidden sm:inline">
            All hires protected by <strong>Task 4 Cash Escrow</strong>
          </span>
        </div>

        {/* Grid of Taskers */}
        <div className="mt-6">
          {filteredTaskers.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTaskers.map((tasker) => (
                <TaskerCard key={tasker.userId} {...tasker} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-navy-200 bg-white p-12 text-center dark:border-navy-800 dark:bg-navy-900">
              <Users2 className="mx-auto h-12 w-12 text-navy-300 dark:text-navy-600" />
              <h3 className="mt-4 font-heading text-lg font-bold text-navy-950 dark:text-white">
                No taskers match your current filter
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-navy-600 dark:text-navy-400">
                Try widening your trade category or search query, or post a task
                to receive competitive quotes directly from taskers in your
                area.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedTrade("All Trades");
                    setSelectedLocation("All Lagos");
                    setVerifiedOnly(false);
                  }}
                  className="rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-navy-800 dark:bg-navy-800"
                >
                  Reset All Filters
                </button>
                <Link
                  href="/tasks/create"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-500"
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
          <div className="flex items-start gap-3.5 rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-heading text-sm font-bold text-navy-950 dark:text-white">
                100% Escrow Vault
              </h4>
              <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                Payment is locked upfront and only released when you inspect and
                approve the job.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-600 dark:bg-gold-950 dark:text-gold-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-heading text-sm font-bold text-navy-950 dark:text-white">
                NIN & BVN Validated
              </h4>
              <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                Identity and bank accounts matched against federal Nigerian
                databases.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-heading text-sm font-bold text-navy-950 dark:text-white">
                Become a Tasker
              </h4>
              <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                Have a trade or skill in Lagos? Start earning guaranteed cash
                with daily payouts.
              </p>
              <Link
                href="/become-a-tasker"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
              >
                <span>Register as Tasker</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
