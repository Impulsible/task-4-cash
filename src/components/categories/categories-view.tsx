"use client";

import { useState, useMemo, useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCategoryConfig } from "@/config/marketplace-catalog";
import {
  Search,
  Filter,
  ShieldAlert,
  ArrowUpRight,
  AlertTriangle,
  FolderOpen,
  X,
  PlusCircle,
  RotateCcw,
} from "lucide-react";

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isHighRisk: boolean;
  sortOrder: number | null;
}

export interface CategoriesViewProps {
  categories: CategoryRow[];
}

export function CategoriesView({ categories }: CategoriesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "high-risk" | "standard">("all");

  const searchInputId = useId();

  // Filter categories based on search input and risk mode
  const filteredCategories = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    return categories.filter((c) => {
      const catalog = getCategoryConfig(c.slug);

      // Text search matching: name, description, slug, sub-services
      const matchesText =
        !query ||
        c.name.toLowerCase().includes(query) ||
        (c.description && c.description.toLowerCase().includes(query)) ||
        (catalog.services &&
          catalog.services.some((sub) => sub.name.toLowerCase().includes(query)));

      // Filter mode matching
      const matchesFilter =
        filterMode === "all" ||
        (filterMode === "high-risk" && c.isHighRisk) ||
        (filterMode === "standard" && !c.isHighRisk);

      return matchesText && matchesFilter;
    });
  }, [categories, searchQuery, filterMode]);

  const highRiskCount = useMemo(
    () => categories.filter((c) => c.isHighRisk).length,
    [categories]
  );
  const standardCount = useMemo(
    () => categories.filter((c) => !c.isHighRisk).length,
    [categories]
  );

  return (
    <div className="space-y-8">
      {/* ── Search & Filter Controls ── */}
      <section
        aria-label="Search and filter categories"
        className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Bar */}
          <div className="relative flex-1">
            <label htmlFor={searchInputId} className="sr-only">
              Search task categories or services
            </label>
            <Search
              className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by category, service (e.g. AC repair, generator, plumbing)..."
              className="w-full min-h-11 rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-11 pr-11 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-800/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search input"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Accessible Filter Pills (WCAG 2.5.5 Min 44x44px Touch Targets) */}
          <div
            role="group"
            aria-label="Filter category types"
            className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none"
          >
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              aria-pressed={filterMode === "all"}
              className={`min-h-11 inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                filterMode === "all"
                  ? "bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-900"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All ({categories.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterMode("high-risk")}
              aria-pressed={filterMode === "high-risk"}
              className={`min-h-11 inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 ${
                filterMode === "high-risk"
                  ? "bg-amber-600 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                  : "bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5 text-current" aria-hidden="true" />
              <span>Certified Only ({highRiskCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterMode("standard")}
              aria-pressed={filterMode === "standard"}
              className={`min-h-11 inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                filterMode === "standard"
                  ? "bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              <span>Standard ({standardCount})</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── Active Results Live Telemetry ── */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 px-1"
        aria-live="polite"
      >
        <p>
          Showing{" "}
          <strong className="text-slate-900 dark:text-white font-bold">
            {filteredCategories.length}
          </strong>{" "}
          of{" "}
          <strong className="text-slate-900 dark:text-white font-bold">
            {categories.length}
          </strong>{" "}
          verified Lagos service categories
        </p>
        {searchQuery && (
          <p className="text-emerald-700 dark:text-emerald-400">
            Filtered by: &ldquo;{searchQuery}&rdquo;
          </p>
        )}
      </div>

      {/* ── Empty State ── */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 sm:p-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <FolderOpen
            className="mx-auto h-12 w-12 text-slate-400 dark:text-slate-600"
            aria-hidden="true"
          />
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white font-heading">
            No service categories matched your search
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            No categories matched &ldquo;{searchQuery}&rdquo;. You can reset your active filters or create a custom request for any unique task across Lagos.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterMode("all");
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 text-xs font-bold uppercase tracking-wider text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
            <Link
              href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Post a Custom Task</span>
            </Link>
          </div>
        </div>
      ) : (
        /* ── Categories Grid ── */
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((c) => {
            const catalog = getCategoryConfig(c.slug);
            const CategoryIcon = catalog.icon;

            return (
              <article
                key={c.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/50 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  {/* Category Image Header */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <Image
                      src={catalog.cardImage}
                      alt={c.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/30 to-transparent" />

                    {/* Top Badges */}
                    <div className="absolute left-3.5 top-3.5 right-3.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/80 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm border border-white/10 shadow-xs">
                        <CategoryIcon className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>{catalog.badge || "Verified Service"}</span>
                      </div>

                      {c.isHighRisk && (
                        <div className="flex items-center gap-1 rounded-xl bg-amber-500/90 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-950 backdrop-blur-sm shadow-xs">
                          <AlertTriangle className="h-3.5 w-3.5 text-slate-950" aria-hidden="true" />
                          <span>Certified</span>
                        </div>
                      )}
                    </div>

                    {/* Price Tag Overlay */}
                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Starting From
                        </p>
                        <p className="font-heading text-xl font-black tabular-nums text-white">
                          {formatMoney(catalog.defaultStartingPrice || 5000)}
                        </p>
                      </div>

                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors group-hover:bg-emerald-500 group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 sm:p-6">
                    <Link
                      href={`/categories/${c.slug}`}
                      className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
                    >
                      <h2 className="font-heading text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                        {c.name}
                      </h2>
                    </Link>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {c.description ||
                        `Browse verified tasks, request immediate quotes, or hire skilled taskers for ${c.name.toLowerCase()} across Lagos.`}
                    </p>

                    {/* Sub-services Tag Cloud */}
                    {catalog.services && catalog.services.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5" aria-label={`Included services for ${c.name}`}>
                        {catalog.services.slice(0, 3).map((sub, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {sub.name}
                          </span>
                        ))}
                        {catalog.services.length > 3 && (
                          <span className="inline-flex items-center rounded-lg bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                            +{catalog.services.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <footer className="border-t border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/categories/${c.slug}`}
                      className="min-h-11 inline-flex items-center text-xs font-bold uppercase tracking-wider text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg px-1"
                    >
                      Explore Service &rarr;
                    </Link>
                    <Link
                      href={`/login?callbackUrl=${encodeURIComponent(
                        `/tasks/create?category=${c.slug}`
                      )}`}
                      className="min-h-11 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-slate-800 active:bg-slate-950 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    >
                      Post in Category
                    </Link>
                  </div>

                  {c.isHighRisk && (
                    <div className="mt-3 flex items-start gap-1.5 rounded-xl bg-amber-50/80 p-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                      <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        High-Risk Trade: Professionals must provide LASG or Trade Association certifications.
                      </span>
                    </div>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}