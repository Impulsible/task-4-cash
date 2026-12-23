/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  ChevronDown,
  HelpCircle,
  Mail,
  ArrowRight,
  PlusCircle,
  MessageSquare,
  Lock,
  Wallet,
  CheckCircle2,
} from "lucide-react";
import { FAQS_DATA, FAQ_CATEGORIES, FaqItem } from "@/data/faqs";
import { cn } from "@/lib/utils";

// Backwards compatibility re-export
export { FAQS_DATA, FAQ_CATEGORIES };

export function FaqsView() {
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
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
    return FAQS_DATA.filter((item: FaqItem) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        query === "" ||
        item.q.toLowerCase().includes(query) ||
        item.a.toLowerCase().includes(query) ||
        (item.tag && item.tag.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Header / Hero */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F4A340_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold text-gold-300">
            <ShieldCheck className="h-4 w-4 text-gold-400" />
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
            <div className="relative flex items-center">
              <Search className="absolute left-4.5 h-5 w-5 text-navy-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions (e.g. escrow, dispute, NIN verification, payout)..."
                className="w-full rounded-2xl border border-white/10 bg-white/10 py-4 pr-12 pl-12 text-sm text-white placeholder-navy-300 backdrop-blur-md transition-all focus:border-gold-400 focus:bg-white/15 focus:outline-hidden focus:ring-2 focus:ring-gold-400/30"
              />
              {searchQuery && (
                <button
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

      {/* 2. Main Content Area */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Category Filter Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-4">
          {FAQ_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm",
                  isSelected
                    ? "bg-navy-900 text-white shadow-sm dark:bg-brand-600"
                    : "border border-navy-800/10 bg-white text-navy-700 hover:bg-navy-50 hover:text-navy-950 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-300 dark:hover:text-white"
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* FAQ Items List */}
        <div className="mt-6 space-y-3.5">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((item) => {
              const isOpen = !!openIds[item.id];
              return (
                <div
                  key={item.id}
                  className={cn(
                    "overflow-hidden rounded-2xl border transition-all duration-200",
                    isOpen
                      ? "border-brand-500/30 bg-white shadow-sm dark:border-brand-400/30 dark:bg-navy-900"
                      : "border-navy-800/8 bg-white/70 hover:border-navy-800/20 dark:border-navy-800 dark:bg-navy-900/60"
                  )}
                >
                  <button
                    onClick={() => toggleAccordion(item.id)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left focus:outline-hidden"
                    aria-expanded={isOpen}
                  >
                    <div className="flex items-center gap-3">
                      {item.tag && (
                        <span className="shrink-0 rounded-md bg-navy-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-navy-800 dark:bg-navy-800 dark:text-navy-200">
                          {item.tag}
                        </span>
                      )}
                      <span className="font-heading text-base font-bold text-navy-900 dark:text-white">
                        {item.q}
                      </span>
                    </div>

                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-500 transition-transform duration-200 dark:bg-navy-800 dark:text-navy-400",
                        isOpen && "rotate-180 bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400"
                      )}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-navy-800/5 px-5 pt-3.5 pb-5 text-sm leading-relaxed text-navy-700 dark:border-navy-800/40 dark:text-navy-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-12 text-center dark:border-navy-800 dark:bg-navy-900">
              <HelpCircle className="mx-auto h-10 w-10 text-navy-400" />
              <h3 className="mt-3 font-heading text-lg font-bold text-navy-900 dark:text-white">
                No matching answers found
              </h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                Try searching for broader terms or reach out directly to our Lagos support team.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 dark:bg-brand-600"
                >
                  Reset Filters
                </button>
                <Link
                  href="/contact"
                  className="rounded-xl border border-navy-200 px-4 py-2 text-xs font-bold text-navy-800 hover:bg-navy-50 dark:border-navy-700 dark:text-navy-200"
                >
                  Contact Helpdesk
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* 3. Bottom Assurance Cards */}
        <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Lock className="h-5 w-5" />
            </div>
            <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
              100% Escrow Protection
            </h4>
            <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
              Your money never leaves the vault until you inspect and approve the job.
            </p>
          </div>

          <div className="rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
              NIN & BVN Screened
            </h4>
            <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
              Every tasker is screened against federal identity and banking databases.
            </p>
          </div>

          <div className="rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200">
              <Wallet className="h-5 w-5" />
            </div>
            <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
              Sub-5 Min Payouts
            </h4>
            <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
              Taskers receive direct Naira bank transfers immediately upon release.
            </p>
          </div>
        </div>

        {/* 4. Still Have Questions CTA */}
        <div className="mt-12 rounded-3xl bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-8 text-white shadow-xl sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                <MessageSquare className="h-4 w-4" />
                <span>24/7 Lagos Support Desk</span>
              </div>
              <h3 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                Still have a question?
              </h3>
              <p className="mt-1 max-w-xl text-sm text-navy-200">
                Our team is available 7 days a week to assist with custom quotes, escrow validations, or trade onboarding.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-brand-500"
              >
                <Mail className="h-4 w-4" />
                <span>Send a Message</span>
              </Link>
              <Link
                href="/tasks"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
              >
                <span>Browse Tasks</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}