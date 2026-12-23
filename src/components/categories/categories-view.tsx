/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCategoryConfig } from "@/config/marketplace-catalog";
import {
  Search,
  Filter,
  ShieldAlert,
  ArrowUpRight,
  Sparkles,
  Layers,
  Wrench,
  Home as HomeIcon,
  Package,
  Laptop,
  Calendar,
  AlertTriangle,
  FolderOpen,
} from "lucide-react";

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isHighRisk: boolean;
  sortOrder: number | null;
}

interface CategoriesViewProps {
  categories: CategoryRow[];
}

export function CategoriesView({ categories }: CategoriesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<
    "all" | "high-risk" | "standard"
  >("all");

  // Filter categories based on search input and risk mode
  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const catalog = getCategoryConfig(c.slug);
      const query = searchQuery.toLowerCase().trim();

      // Text search matching: name, description, slug, sub-services
      const matchesText =
        !query ||
        c.name.toLowerCase().includes(query) ||
        (c.description && c.description.toLowerCase().includes(query)) ||
        catalog.services.some((sub) => sub.name.toLowerCase().includes(query));

      // Filter mode matching
      const matchesFilter =
        filterMode === "all" ||
        (filterMode === "high-risk" && c.isHighRisk) ||
        (filterMode === "standard" && !c.isHighRisk);

      return matchesText && matchesFilter;
    });
  }, [categories, searchQuery, filterMode]);

  // Icon mapping helper
  const renderCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case "Home":
        return <HomeIcon className="h-5 w-5" />;
      case "Wrench":
        return <Wrench className="h-5 w-5" />;
      case "Package":
        return <Package className="h-5 w-5" />;
      case "Laptop":
        return <Laptop className="h-5 w-5" />;
      case "Calendar":
        return <Calendar className="h-5 w-5" />;
      default:
        return <Layers className="h-5 w-5" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Search & Filter Bar ── */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by category, service (e.g. AC repair, generator, cleaning)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-navy placeholder:text-slate-400 transition focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterMode("all")}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              filterMode === "all"
                ? "bg-navy text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-navy"
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>All Categories ({categories.length})</span>
          </button>

          <button
            onClick={() => setFilterMode("high-risk")}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              filterMode === "high-risk"
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5 text-gold" />
            <span>Certified Only</span>
          </button>

          <button
            onClick={() => setFilterMode("standard")}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              filterMode === "standard"
                ? "bg-brand text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-navy"
            }`}
          >
            <span>Standard Services</span>
          </button>
        </div>
      </div>

      {/* ── Active Results Count ── */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing{" "}
          <strong className="text-navy">{filteredCategories.length}</strong> of{" "}
          <strong className="text-navy">{categories.length}</strong> active
          categories
        </span>
        {searchQuery && (
          <span>
            Filtering by:{" "}
            <span className="font-semibold text-brand">
              &ldquo;{searchQuery}&rdquo;
            </span>
          </span>
        )}
      </div>

      {/* ── Empty State ── */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FolderOpen className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="font-heading mt-4 text-base font-bold text-navy">
            No categories found
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500">
            No service categories matched your search for &ldquo;{searchQuery}
            &rdquo;. Try another keyword or reset your filters.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => {
                setSearchQuery("");
                setFilterMode("all");
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-navy hover:bg-slate-100"
            >
              Reset Filters
            </button>
            <Link
              href="/login?redirect=/tasks/create"
              className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Post a Custom Task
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
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand/40 hover:shadow-md"
              >
                <div>
                  {/* Category Image Header */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <Image
                      src={catalog.cardImage}
                      alt={c.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-navy/80 via-navy/20 to-transparent" />

                    {/* Top Badges */}
                    <div className="absolute left-3 top-3 right-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 rounded-lg bg-navy/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                        <CategoryIcon className="h-3.5 w-3.5" />
                        <span>{catalog.badge || "Active"}</span>
                      </div>

                      {c.isHighRisk && (
                        <div className="flex items-center gap-1 rounded-lg bg-amber-500/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs shadow-xs">
                          <AlertTriangle className="h-3 w-3" />
                          <span>Certified</span>
                        </div>
                      )}
                    </div>

                    {/* Price Tag Overlay */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-300">
                          Starting From
                        </p>
                        <p className="font-heading text-lg font-extrabold tabular-nums text-white">
                          {formatMoney(catalog.defaultStartingPrice)}
                        </p>
                      </div>

                      <div className="rounded-full bg-white/20 p-2 text-white backdrop-blur-xs transition group-hover:bg-brand group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5">
                    <Link
                      href={`/categories/${c.slug}`}
                      className="focus:outline-none"
                    >
                      <h2 className="font-heading text-lg font-bold text-navy transition-colors group-hover:text-brand">
                        {c.name}
                      </h2>
                    </Link>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {c.description ||
                        `Browse verified tasks, request immediate quotes, or hire skilled taskers for ${c.name.toLowerCase()} across Lagos.`}
                    </p>

                    {/* Sub-services Tag Cloud */}
                    {catalog.services.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {catalog.services.slice(0, 3).map((sub, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {sub.name}
                          </span>
                        ))}
                        {catalog.services.length > 3 && (
                          <span className="inline-flex items-center rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                            +{catalog.services.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/categories/${c.slug}`}
                      className="text-xs font-bold text-brand hover:text-emerald-800 transition"
                    >
                      Explore Service &rarr;
                    </Link>
                    <Link
                      href={`/login?redirect=/tasks/create?category=${c.slug}`}
                      className="rounded-lg bg-navy px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
                    >
                      Post in Category
                    </Link>
                  </div>

                  {c.isHighRisk && (
                    <p className="mt-2.5 flex items-center gap-1 text-[10px] font-medium text-amber-800">
                      <ShieldAlert className="h-3 w-3 text-gold shrink-0" />
                      <span>
                        Taskers must upload LASG / Trade certifications.
                      </span>
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
