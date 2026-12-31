"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  ChevronDown,
  ChevronsUpDown,
  HelpCircle,
  Mail,
  ArrowRight,
  MessageSquare,
  Lock,
  Wallet,
  CheckCircle2,
  X,
} from "lucide-react";
import { FAQS_DATA, FAQ_CATEGORIES, FaqItem } from "@/data/faqs";
import { cn } from "@/lib/utils";

// Backwards compatibility re-export
export { FAQS_DATA, FAQ_CATEGORIES };

interface FaqsViewProps {
  initialCategory?: string;
}

export function FaqsView({ initialCategory = "all" }: FaqsViewProps = {}) {
  const [selectedCategory, setSelectedCategory] = React.useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [openIds, setOpenIds] = React.useState<Record<string, boolean>>({
    "escrow-vault": true,
    "tasker-payout-speed": true,
  });

  const toggleAccordion = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Filter logic
  const filteredFaqs = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return FAQS_DATA.filter((item: FaqItem) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch =
        query === "" ||
        item.q.toLowerCase().includes(query) ||
        item.a.toLowerCase().includes(query) ||
        (item.tag && item.tag.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Bulk expand/collapse state
  const areAllOpen = React.useMemo(() => {
    if (filteredFaqs.length === 0) return false;
    return filteredFaqs.every((item) => openIds[item.id]);
  }, [filteredFaqs, openIds]);

  const handleToggleAll = () => {
    if (areAllOpen) {
      setOpenIds((prev) => {
        const next = { ...prev };
        filteredFaqs.forEach((item) => {
          delete next[item.id];
        });
        return next;
      });
    } else {
      setOpenIds((prev) => {
        const next = { ...prev };
        filteredFaqs.forEach((item) => {
          next[item.id] = true;
        });
        return next;
      });
    }
  };

  return (
    <div className="min-h-dvh bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Header / Search Hero */}
      <header className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20">
        <div
          className="absolute inset-0 opacity-10 bg-[radial-gradient(#F4A340_1px,transparent_1px)] bg-size-[24px_24px]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold text-gold-300">
            <ShieldCheck className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span>Support & Help Center</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            How can we help you today?
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            Find answers on Escrow Vault deposits, verified tasker screening, same-day payouts, and service guarantees across Lagos.
          </p>

          {/* Search Bar */}
          <div className="mx-auto mt-8 max-w-2xl">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="relative flex items-center"
            >
              <label htmlFor="faq-search-input" className="sr-only">
                Search frequently asked questions
              </label>
              <Search
                className="pointer-events-none absolute left-4.5 h-5 w-5 text-navy-400"
                aria-hidden="true"
              />
              <input
                id="faq-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions (e.g. escrow, dispute, NIN verification, payout)..."
                className={cn(
                  "w-full min-h-11 rounded-2xl border border-white/10 bg-white/10 py-4 pl-12 text-sm text-white placeholder-navy-300 backdrop-blur-md transition-all focus:border-gold-400 focus:bg-white/15 focus:outline-hidden focus:ring-2 focus:ring-gold-400/30",
                  searchQuery ? "pr-14" : "pr-4"
                )}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search input"
                  className="absolute right-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-navy-300 transition-colors hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Clear search</span>
                </button>
              )}
            </form>

            {/* Screen reader live search announcement */}
            <div aria-live="polite" className="sr-only">
              {filteredFaqs.length === 1
                ? "1 matching question found"
                : `${filteredFaqs.length} matching questions found`}
            </div>
          </div>
        </div>
      </header>

      {/* 2. Main Content Area */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="FAQ Categories"
          className="scrollbar-none flex items-center gap-2 overflow-x-auto pb-4"
        >
          {FAQ_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                id={`category-tab-${cat.id}`}
                aria-controls="faq-list"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500",
                  isSelected
                    ? "bg-navy-900 text-white shadow-xs dark:bg-brand-600"
                    : "border border-navy-800/10 bg-white text-navy-700 hover:bg-navy-50 hover:text-navy-950 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-300 dark:hover:text-white"
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* List Controls & Result Counter */}
        <div className="mt-4 mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-500 dark:text-navy-400">
            {searchQuery.trim()
              ? `Found ${filteredFaqs.length} ${filteredFaqs.length === 1 ? "answer" : "answers"} for "${searchQuery}"`
              : selectedCategory === "all"
                ? `All Topics (${filteredFaqs.length})`
                : `${FAQ_CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? "Category"} (${filteredFaqs.length})`}
          </p>

          {filteredFaqs.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="inline-flex min-h-11 items-center gap-1.5 self-start text-xs font-bold text-navy-700 hover:text-navy-950 dark:text-navy-300 dark:hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 sm:self-auto"
            >
              <ChevronsUpDown className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span>{areAllOpen ? "Collapse All" : "Expand All"}</span>
            </button>
          )}
        </div>

        {/* FAQ Items List */}
        <div id="faq-list" role="region" aria-label="Questions list" className="mt-2 space-y-3.5">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((item) => {
              const isOpen = Boolean(openIds[item.id]);
              const triggerId = `faq-trigger-${item.id}`;
              const answerId = `faq-answer-${item.id}`;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "overflow-hidden rounded-2xl border transition-all duration-200",
                    isOpen
                      ? "border-brand-500/30 bg-white shadow-xs dark:border-brand-400/30 dark:bg-navy-900"
                      : "border-navy-800/10 bg-white/70 hover:border-navy-800/20 dark:border-navy-800 dark:bg-navy-900/60"
                  )}
                >
                  <h3 className="m-0 text-left">
                    <button
                      id={triggerId}
                      type="button"
                      onClick={() => toggleAccordion(item.id)}
                      className="flex w-full min-h-11 items-center justify-between gap-4 p-5 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                    >
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        {item.tag && (
                          <span className="shrink-0 rounded-md bg-navy-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-navy-800 dark:bg-navy-800 dark:text-navy-200">
                            {item.tag}
                          </span>
                        )}
                        <span className="font-heading text-base font-bold text-navy-900 dark:text-white">
                          {item.q}
                        </span>
                      </div>

                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-500 transition-transform duration-200 dark:bg-navy-800 dark:text-navy-400",
                          isOpen && "rotate-180 bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400"
                        )}
                        aria-hidden="true"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </div>
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={answerId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="border-t border-navy-800/5 px-5 pt-3.5 pb-5 text-sm leading-relaxed text-navy-700 dark:border-navy-800/40 dark:text-navy-300"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center sm:p-12 dark:border-navy-800 dark:bg-navy-900">
              <HelpCircle className="mx-auto h-10 w-10 text-navy-400" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-lg font-bold text-navy-900 dark:text-white">
                No matching answers found
              </h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                Try searching for broader terms or reach out directly to our Lagos support team.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-navy-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-600 dark:hover:bg-brand-500"
                >
                  Reset Filters
                </button>
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-navy-200 px-5 py-2.5 text-xs font-bold text-navy-800 transition-colors hover:bg-navy-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-navy-700 dark:text-navy-200 dark:hover:bg-navy-800"
                >
                  Contact Helpdesk
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* 3. Bottom Assurance Cards */}
        <section aria-label="Task4Cash Guarantees" className="mt-16">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400"
                aria-hidden="true"
              >
                <Lock className="h-5 w-5" />
              </div>
              <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                100% Escrow Protection
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                Your money never leaves the vault until you inspect and approve the job.
              </p>
            </div>

            <div className="rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-400"
                aria-hidden="true"
              >
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                NIN & BVN Screened
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                Every tasker is screened against federal identity and banking databases.
              </p>
            </div>

            <div className="rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200"
                aria-hidden="true"
              >
                <Wallet className="h-5 w-5" />
              </div>
              <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                Sub-5 Min Payouts
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                Taskers receive direct Naira bank transfers immediately upon milestone release.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Still Have Questions CTA */}
        <section aria-label="Contact Support" className="mt-12">
          <div className="rounded-3xl bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-8 text-white shadow-xl sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  <span>24/7 Lagos Support Desk</span>
                </div>
                <h3 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                  Still have a question?
                </h3>
                <p className="mt-1 max-w-xl text-sm text-navy-200">
                  Our team is available 7 days a week to assist with custom quotes, escrow validations, or trade onboarding.
                </p>
              </div>

              <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold-400"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Send a Message</span>
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Browse Tasks</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}