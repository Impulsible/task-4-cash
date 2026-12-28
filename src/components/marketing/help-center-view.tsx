/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  Lock,
  Wallet,
  Users2,
  Briefcase,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  HelpCircle,
  FileText,
  Mail,
  ArrowRight,
  PhoneCall,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface HelpTopic {
  id: string;
  category: "Clients" | "taskers" | "payments" | "safety";
  title: string;
  description: string;
  link?: string;
  badge?: string;
}

const HELP_CATEGORIES = [
  {
    id: "all",
    label: "All Topics",
  },
  {
    id: "Clients",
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

const HELP_TOPICS: HelpTopic[] = [
  // Clients
  {
    id: "post-a-task-guide",
    category: "Clients",
    title: "How to post your first task on Task 4 Cash",
    description:
      "Step-by-step walkthrough on setting your Naira budget, task specifications, and required location in Lagos.",
    link: "/how-it-works",
    badge: "Guide",
  },
  {
    id: "compare-taskers",
    category: "Clients",
    title: "Evaluating offers & reviewing tasker credentials",
    description:
      "How to compare quotes, check verified NIN/BVN badges, inspect past Client reviews, and pick the best trade pro.",
    link: "/tasks",
  },
  {
    id: "releasing-funds",
    category: "Clients",
    title: "Inspecting completed work and releasing escrow funds",
    description:
      "What to verify on-site before issuing the digital release authorization to the tasker's bank account.",
    link: "/faqs",
  },
  {
    id: "cancel-task-refund",
    category: "Clients",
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

const COMMON_QUICK_ANSWERS = [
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

export function HelpCenterView() {
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [openAccordion, setOpenAccordion] = React.useState<
    Record<string, boolean>
  >({
    "qa-1": true,
  });

  const toggleAccordion = (id: string) => {
    setOpenAccordion((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredTopics = React.useMemo(() => {
    return HELP_TOPICS.filter((topic) => {
      const matchesCategory =
        selectedCategory === "all" || topic.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === "" ||
        topic.title.toLowerCase().includes(q) ||
        topic.description.toLowerCase().includes(q) ||
        (topic.badge && topic.badge.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Hero Search Section */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F4A340_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold text-gold-300">
            <HelpCircle className="h-4 w-4 text-gold-400" />
            <span>Task 4 Cash Knowledge Base</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            How can we support you?
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            Explore step-by-step guides, payment security protocols, tasker
            playbooks, and resolution support for Lagos.
          </p>

          {/* Search Bar */}
          <div className="mx-auto mt-8 max-w-2xl">
            <div className="relative flex items-center">
              <Search className="absolute left-4.5 h-5 w-5 text-navy-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics (e.g., escrow release, NIN verification, bank payout, disputes)..."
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

      {/* 2. Main Help Directory */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Category Switcher */}
        <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-4">
          {HELP_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "shrink-0 rounded-xl px-4.5 py-2.5 text-xs font-bold transition-all sm:text-sm",
                  isSelected
                    ? "bg-navy-900 text-white shadow-xs dark:bg-brand-600"
                    : "border border-navy-800/10 bg-white text-navy-700 hover:bg-navy-50 hover:text-navy-950 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-300 dark:hover:text-white",
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Knowledge Articles Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTopics.length > 0 ? (
            filteredTopics.map((topic) => (
              <Link
                key={topic.id}
                href={topic.link || "/faqs"}
                className="group relative flex flex-col justify-between rounded-2xl border border-navy-800/8 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/30 hover:shadow-md dark:border-navy-800 dark:bg-navy-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      {topic.category.toUpperCase()}
                    </span>
                    {topic.badge && (
                      <span className="rounded-md bg-gold-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-gold-700 dark:bg-gold-400/20 dark:text-gold-300">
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

                <div className="mt-5 flex items-center gap-1.5 text-xs font-bold text-navy-800 group-hover:text-brand-600 dark:text-navy-200 dark:group-hover:text-brand-400">
                  <span>Read guide</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-navy-200 bg-white p-12 text-center dark:border-navy-800 dark:bg-navy-900">
              <HelpCircle className="mx-auto h-10 w-10 text-navy-400" />
              <h3 className="mt-3 font-heading text-lg font-bold text-navy-900 dark:text-white">
                No matching articles found
              </h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                Try searching for broader keywords or contact our Lagos support
                team.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
                className="mt-5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 dark:bg-brand-600"
              >
                Clear Search Filter
              </button>
            </div>
          )}
        </div>

        {/* 3. Quick-Answers Accordion */}
        <div className="mt-16 rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs sm:p-8 dark:border-navy-800 dark:bg-navy-900">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <Sparkles className="h-4 w-4" />
            <span>Essential Answers</span>
          </div>
          <h2 className="mt-1 font-heading text-2xl font-extrabold text-navy-950 dark:text-white">
            Frequently answered questions
          </h2>
          <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
            Quick responses to common questions about escrow vaulting, payouts,
            and Client guarantees.
          </p>

          <div className="mt-6 space-y-3">
            {COMMON_QUICK_ANSWERS.map((qa) => {
              const isOpen = !!openAccordion[qa.id];
              return (
                <div
                  key={qa.id}
                  className={cn(
                    "overflow-hidden rounded-xl border transition-all duration-200",
                    isOpen
                      ? "border-brand-500/30 bg-cream/50 dark:border-brand-400/30 dark:bg-navy-950/40"
                      : "border-navy-800/8 bg-white hover:border-navy-800/20 dark:border-navy-800 dark:bg-navy-900",
                  )}
                >
                  <button
                    onClick={() => toggleAccordion(qa.id)}
                    className="flex w-full items-center justify-between gap-4 p-4 text-left font-heading text-sm font-bold text-navy-900 focus:outline-hidden dark:text-white"
                  >
                    <span>{qa.q}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-navy-400 transition-transform duration-200",
                        isOpen &&
                          "rotate-180 text-brand-600 dark:text-brand-400",
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-navy-800/5 px-4 pt-2.5 pb-4 text-xs leading-relaxed text-navy-700 dark:border-navy-800/40 dark:text-navy-300">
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
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              <span>View all 13+ detailed FAQs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* 4. Three Operational Desks */}
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Escrow Desk */}
          <div className="rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Lock className="h-5 w-5" />
            </div>
            <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
              Escrow & Payment Desk
            </h4>
            <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
              Assistance with vault deposits, milestone releases, or transfer
              receipts.
            </p>
            <p className="mt-3 font-mono text-[11px] font-bold text-navy-800 dark:text-navy-200">
              escrow@task4cash.ng
            </p>
          </div>

          {/* Safety Desk */}
          <div className="rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
              Safety & Verification Desk
            </h4>
            <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
              Identity validation, trade certificate screening, and emergency
              escalation.
            </p>
            <p className="mt-3 font-mono text-[11px] font-bold text-navy-800 dark:text-navy-200">
              safety@task4cash.ng
            </p>
          </div>

          {/* General Support */}
          <div className="rounded-2xl border border-navy-800/8 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200">
              <Mail className="h-5 w-5" />
            </div>
            <h4 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
              General Support Desk
            </h4>
            <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
              Account assistance, password recovery, and feedback on platform
              features.
            </p>
            <p className="mt-3 font-mono text-[11px] font-bold text-navy-800 dark:text-navy-200">
              support@task4cash.ng
            </p>
          </div>
        </div>

        {/* 5. Contact CTA Banner */}
        <div className="mt-12 rounded-3xl bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-8 text-white shadow-xl sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Need Personalized Help?</span>
              </div>
              <h3 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                Our Lagos Resolution Desk is active
              </h3>
              <p className="mt-1 max-w-xl text-sm text-navy-200">
                Submit a support ticket with your Task Reference ID or reach our
                team 7 days a week.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-brand-500"
              >
                <Mail className="h-4 w-4" />
                <span>Open a Support Ticket</span>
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
