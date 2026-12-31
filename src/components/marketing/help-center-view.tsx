"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  Lock,
  Users2,
  Briefcase,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  HelpCircle,
  Mail,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  X,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface HelpTopic {
  id: string;
  category: "clients" | "taskers" | "payments" | "safety";
  title: string;
  description: string;
  link?: string;
  badge?: string;
}

export const HELP_CATEGORIES = [
  {
    id: "all",
    label: "All Topics",
    icon: HelpCircle,
  },
  {
    id: "clients",
    label: "For Clients",
    icon: Users2,
  },
  {
    id: "taskers",
    label: "For Taskers",
    icon: Briefcase,
  },
  {
    id: "payments",
    label: "Escrow & Payments",
    icon: Lock,
  },
  {
    id: "safety",
    label: "Safety & Disputes",
    icon: ShieldCheck,
  },
];

export const HELP_TOPICS: HelpTopic[] = [
  // Clients
  {
    id: "post-a-task-guide",
    category: "clients",
    title: "How to post your first task on Task 4 Cash",
    description:
      "Step-by-step walkthrough on setting your Naira budget, task specifications, and required location in Lagos.",
    link: "/how-it-works",
    badge: "Guide",
  },
  {
    id: "compare-taskers",
    category: "clients",
    title: "Evaluating offers & reviewing tasker credentials",
    description:
      "How to compare quotes, check verified NIN/BVN badges, inspect past Client reviews, and pick the best trade pro.",
    link: "/tasks",
  },
  {
    id: "releasing-funds",
    category: "clients",
    title: "Inspecting completed work and releasing escrow funds",
    description:
      "What to verify on-site before issuing the digital release authorization to the tasker's bank account.",
    link: "/faqs",
  },
  {
    id: "cancel-task-refund",
    category: "clients",
    title: "Task cancellation and instant escrow refund policy",
    description:
      "How automated 100% refunds work before tasker commencement or when mutual cancellations occur.",
    link: "/faqs",
  },

  // Taskers
  {
    id: "tasker-verification-steps",
    category: "taskers",
    title: "Completing your NIN, BVN, and trade verification",
    description:
      "Everything required to unlock the Verified Tasker badge and receive high-value job alerts across Lagos.",
    link: "/become-a-tasker",
    badge: "Important",
  },
  {
    id: "bidding-and-quotes",
    category: "taskers",
    title: "Submitting competitive quotes and counter-offers",
    description:
      "How to calculate your labor, transport, and procurement costs to submit compelling proposals to Clients.",
    link: "/tasks",
  },
  {
    id: "bank-payouts-speed",
    category: "taskers",
    title: "Receiving your earnings: Sub-5 minute bank settlements",
    description:
      "How our automated NIBSS/Paystack payout infrastructure routes guaranteed funds directly to your Nigerian bank account.",
    link: "/become-a-tasker",
  },
  {
    id: "building-reputation",
    category: "taskers",
    title: "Building your reputation and earning top-rated tier status",
    description:
      "Tips on on-time arrivals, professional communication in Lagos traffic, and earning 5-star Client ratings.",
    link: "/faqs",
  },

  // Payments & Escrow
  {
    id: "how-escrow-protects",
    category: "payments",
    title: "How the Task 4 Cash Escrow Vault protects your money",
    description:
      "Why upfront funds are locked in an immutable vault until the Client confirms satisfactory completion.",
    link: "/how-it-works",
    badge: "Security",
  },
  {
    id: "supported-payment-channels",
    category: "payments",
    title: "Supported payment options in Nigeria",
    description:
      "Cards, Nigerian bank transfers, USSD, OPay, Moniepoint, PalmPay, and corporate billing methods.",
    link: "/faqs",
  },
  {
    id: "procurement-and-materials",
    category: "payments",
    title: "Handling material purchases and spare part receipts",
    description:
      "Best practices for purchasing replacement parts with client pre-approval and receipt uploads.",
    link: "/faqs",
  },

  // Safety & Disputes
  {
    id: "lagos-safety-checklist",
    category: "safety",
    title: "On-site safety protocols for Clients and taskers",
    description:
      "Guidelines for home services, GPS tracking check-ins, and verifying identity before granting entry.",
    link: "/faqs",
    badge: "Safety",
  },
  {
    id: "raise-a-dispute",
    category: "safety",
    title: "How to raise a Dispute Flag and freeze escrow funds",
    description:
      "What to do if work is incomplete or substandard. Learn about our 24–48 hour Lagos Resolution Desk SLA.",
    link: "/contact",
  },
  {
    id: "reporting-bad-behavior",
    category: "safety",
    title: "Reporting safety violations or platform circumvention",
    description:
      "How our safety team handles harassment, fraud attempts, or requests to transact outside the escrow vault.",
    link: "/contact",
  },
];

export const COMMON_QUICK_ANSWERS = [
  {
    id: "qa-1",
    q: "Is it safe to pay upfront on Task 4 Cash?",
    a: "Yes. Your payment is held securely in the Task 4 Cash Escrow Vault and is never sent directly to the tasker until you inspect and approve the job. If the tasker fails to show up or complete the job, your funds are returned.",
  },
  {
    id: "qa-2",
    q: "How does the tasker know I have the money?",
    a: "Once you deposit the agreed task budget into escrow, the tasker receives an immediate official in-app confirmation that funds are locked and guaranteed. They can travel to your location knowing payout is secure.",
  },
  {
    id: "qa-3",
    q: "What happens if a dispute occurs?",
    a: "Clicking 'Report Issue' freezes the escrow balance immediately. Our Lagos Resolution Desk examines photos, chat transcripts, and the agreed scope to issue an equitable payout or full Client refund within 24 to 48 hours.",
  },
  {
    id: "qa-4",
    q: "How fast do taskers get paid after task completion?",
    a: "Immediately. Once the Client enters the release code or clicks 'Approve Work', our automated settlement pipeline transfers the net funds directly to the tasker's commercial bank account via NIBSS in under 5 minutes.",
  },
];

interface HelpCenterViewProps {
  initialCategory?: string;
}

export function HelpCenterView({ initialCategory = "all" }: HelpCenterViewProps = {}) {
  const [selectedCategory, setSelectedCategory] = React.useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [openAccordion, setOpenAccordion] = React.useState<Record<string, boolean>>({
    "qa-1": true,
  });

  const toggleAccordion = (id: string) => {
    setOpenAccordion((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredTopics = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HELP_TOPICS.filter((topic) => {
      const matchesCategory =
        selectedCategory === "all" ||
        topic.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesSearch =
        q === "" ||
        topic.title.toLowerCase().includes(q) ||
        topic.description.toLowerCase().includes(q) ||
        (topic.badge && topic.badge.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-dvh bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Hero Search Section */}
      <header className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20">
        <div
          className="absolute inset-0 opacity-10 bg-[radial-gradient(#F4A340_1px,transparent_1px)] bg-size-[24px_24px]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold text-gold-300">
            <HelpCircle className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span>Task 4 Cash Knowledge Base</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            How can we support you?
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            Explore step-by-step guides, payment security protocols, tasker playbooks, and resolution support for Lagos.
          </p>

          {/* Search Bar */}
          <div className="mx-auto mt-8 max-w-2xl">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="relative flex items-center"
            >
              <label htmlFor="help-search-input" className="sr-only">
                Search knowledge base articles and topics
              </label>
              <Search
                className="pointer-events-none absolute left-4.5 h-5 w-5 text-navy-400"
                aria-hidden="true"
              />
              <input
                id="help-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics (e.g., escrow release, NIN verification, bank payout, disputes)..."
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

            <div aria-live="polite" className="sr-only">
              {filteredTopics.length === 1
                ? "1 article found"
                : `${filteredTopics.length} articles found`}
            </div>
          </div>
        </div>
      </header>

      {/* 2. Main Help Directory */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Category Switcher */}
        <div
          role="tablist"
          aria-label="Help categories"
          className="scrollbar-none flex items-center gap-2.5 overflow-x-auto pb-4"
        >
          {HELP_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                id={`help-tab-${cat.id}`}
                aria-controls="help-topics-grid"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4.5 py-2.5 text-xs font-bold transition-all sm:text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500",
                  isSelected
                    ? "bg-navy-900 text-white shadow-xs dark:bg-brand-600"
                    : "border border-navy-800/10 bg-white text-navy-700 hover:bg-navy-50 hover:text-navy-950 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-300 dark:hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search Results Summary */}
        {searchQuery.trim() && (
          <p className="mt-4 text-xs font-semibold text-navy-600 dark:text-navy-400">
            Showing {filteredTopics.length} {filteredTopics.length === 1 ? "guide" : "guides"} matching &quot;{searchQuery}&quot;
          </p>
        )}

        {/* Knowledge Articles Grid */}
        <div
          id="help-topics-grid"
          role="region"
          aria-label="Knowledge base guides"
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {filteredTopics.length > 0 ? (
            filteredTopics.map((topic) => (
              <Link
                key={topic.id}
                href={topic.link || "/faqs"}
                className="group relative flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/30 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-navy-800 dark:bg-navy-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      {topic.category.toUpperCase()}
                    </span>
                    {topic.badge && (
                      <span className="rounded-md bg-gold-400/15 px-2.5 py-1 text-xs font-extrabold uppercase text-gold-700 dark:bg-gold-400/20 dark:text-gold-300">
                        {topic.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 font-heading text-base font-bold text-navy-950 transition-colors group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-400">
                    {topic.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                    {topic.description}
                  </p>
                </div>

                <div className="mt-5 flex min-h-11 items-center gap-1.5 text-xs font-bold text-navy-800 group-hover:text-brand-600 dark:text-navy-200 dark:group-hover:text-brand-400">
                  <span>Read guide</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center sm:p-12 dark:border-navy-800 dark:bg-navy-900">
              <HelpCircle className="mx-auto h-10 w-10 text-navy-400" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-lg font-bold text-navy-900 dark:text-white">
                No matching articles found
              </h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                Try searching for broader keywords or reach out directly to our Lagos support team.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-navy-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-600 dark:hover:bg-brand-500"
              >
                Clear Search Filter
              </button>
            </div>
          )}
        </div>

        {/* 3. Quick-Answers Accordion */}
        <section
          aria-labelledby="faq-section-heading"
          className="mt-16 rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs sm:p-8 dark:border-navy-800 dark:bg-navy-900"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Essential Answers</span>
          </div>
          <h2 id="faq-section-heading" className="mt-1 font-heading text-2xl font-extrabold text-navy-950 dark:text-white">
            Frequently answered questions
          </h2>
          <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
            Quick responses to common questions about escrow vaulting, payouts, and Client guarantees.
          </p>

          <div className="mt-6 space-y-3">
            {COMMON_QUICK_ANSWERS.map((qa) => {
              const isOpen = Boolean(openAccordion[qa.id]);
              const triggerId = `help-qa-trigger-${qa.id}`;
              const answerId = `help-qa-answer-${qa.id}`;

              return (
                <div
                  key={qa.id}
                  className={cn(
                    "overflow-hidden rounded-xl border transition-all duration-200",
                    isOpen
                      ? "border-brand-500/30 bg-cream/50 dark:border-brand-400/30 dark:bg-navy-950/40"
                      : "border-navy-800/10 bg-white hover:border-navy-800/20 dark:border-navy-800 dark:bg-navy-900"
                  )}
                >
                  <h3 className="m-0 text-left">
                    <button
                      id={triggerId}
                      type="button"
                      onClick={() => toggleAccordion(qa.id)}
                      className="flex w-full min-h-11 items-center justify-between gap-4 p-4 text-left font-heading text-sm font-bold text-navy-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-white"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                    >
                      <span>{qa.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-navy-400 transition-transform duration-200",
                          isOpen && "rotate-180 text-brand-600 dark:text-brand-400"
                        )}
                        aria-hidden="true"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </ChevronDown>
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={answerId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="border-t border-navy-800/5 px-4 pt-2.5 pb-4 text-xs leading-relaxed text-navy-700 dark:border-navy-800/40 dark:text-navy-300"
                    >
                      {qa.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-end">
            <Link
              href="/faqs"
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400 dark:hover:text-brand-300"
            >
              <span>View all 13+ detailed FAQs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 4. Three Operational Desks */}
        <section aria-label="Support Desks" className="mt-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Escrow Desk */}
            <div className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div>
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400"
                  aria-hidden="true"
                >
                  <Lock className="h-5 w-5" />
                </div>
                <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                  Escrow & Payment Desk
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                  Assistance with vault deposits, milestone releases, or transfer receipts.
                </p>
              </div>
              <a
                href="mailto:escrow@task4cash.ng"
                className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-mono text-xs font-bold text-brand-600 hover:text-brand-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
              >
                <span>escrow@task4cash.ng</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {/* Safety Desk */}
            <div className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div>
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-400"
                  aria-hidden="true"
                >
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                  Safety & Verification Desk
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                  Identity validation, trade certificate screening, and emergency escalation.
                </p>
              </div>
              <a
                href="mailto:safety@task4cash.ng"
                className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-mono text-xs font-bold text-gold-700 hover:text-gold-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold-500 dark:text-gold-300"
              >
                <span>safety@task4cash.ng</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {/* General Support */}
            <div className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div>
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200"
                  aria-hidden="true"
                >
                  <Mail className="h-5 w-5" />
                </div>
                <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                  General Support Desk
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                  Account assistance, password recovery, and feedback on platform features.
                </p>
              </div>
              <a
                href="mailto:support@task4cash.ng"
                className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-mono text-xs font-bold text-navy-800 hover:text-navy-950 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-navy-500 dark:text-navy-200 dark:hover:text-white"
              >
                <span>support@task4cash.ng</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* 5. Contact CTA Banner */}
        <section aria-label="Resolution Desk Contact" className="mt-12">
          <div className="rounded-3xl bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-8 text-white shadow-xl sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Need Personalized Help?</span>
                </div>
                <h3 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                  Our Lagos Resolution Desk is active
                </h3>
                <p className="mt-1 max-w-xl text-sm text-navy-200">
                  Submit a support ticket with your Task Reference ID or reach our team 7 days a week.
                </p>
              </div>

              <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold-400"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Open a Support Ticket</span>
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