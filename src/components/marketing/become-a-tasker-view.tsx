"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Wallet,
  Award,
  ArrowRight,
  Wrench,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Banknote,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EARNINGS_POTENTIAL = [
  {
    trade: "AC & Refrigeration Repair",
    avgPerTask: "₦15,000 - ₦45,000",
    demand: "High",
  },
  {
    trade: "Generator Maintenance",
    avgPerTask: "₦20,000 - ₦60,000",
    demand: "Very High",
  },
  {
    trade: "Electrician & Wiring",
    avgPerTask: "₦15,000 - ₦50,000",
    demand: "High",
  },
  {
    trade: "Plumbing & Piping",
    avgPerTask: "₦12,000 - ₦40,000",
    demand: "High",
  },
  {
    trade: "Solar & Inverter Setup",
    avgPerTask: "₦35,000 - ₦150,000",
    demand: "Very High",
  },
  {
    trade: "Deep Home Cleaning",
    avgPerTask: "₦15,000 - ₦35,000",
    demand: "Medium",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Create Profile & Verify NIN/BVN",
    description:
      "Register in under 2 minutes. Get your verified badge to instantly build trust with Lagos customers.",
    icon: ShieldCheck,
  },
  {
    step: "02",
    title: "Find & Bid on Lagos Tasks",
    description:
      "Browse live jobs near you in Lekki, Ikeja, Yaba, VI, and submit competitive offers.",
    icon: Wrench,
  },
  {
    step: "03",
    title: "Work with Escrow Protection",
    description:
      "Customer funds are locked safely in escrow before you begin. You never have to chase payment.",
    icon: Wallet,
  },
  {
    step: "04",
    title: "Fast Payout to Your Bank",
    description:
      "Once the job is approved, funds are transferred directly to your Nigerian commercial or fintech bank account.",
    icon: Banknote,
  },
];

const FAQS = [
  {
    q: "How does payment protection (Escrow) work?",
    a: "Before you start any job, the customer pays the full agreed amount into Task 4 Cash Escrow. Once you complete the task and the customer confirms, the money is instantly released to your wallet for withdrawal.",
  },
  {
    q: "What do I need to register as a tasker?",
    a: "You need a valid Nigerian phone number, your National Identification Number (NIN) or BVN for screening, and a Nigerian bank account in your name for payouts.",
  },
  {
    q: "How much does it cost to join?",
    a: "Signing up and creating your profile is 100% free. There are no monthly subscription fees or hidden upfront charges.",
  },
  {
    q: "When can I withdraw my money?",
    a: "Withdrawals are processed directly to your Nigerian commercial bank account or fintech bank (OPay, PalmPay, Kuda) as soon as task completion is approved.",
  },
];

export function BecomeATaskerView() {
  const [openFaq, setOpenFaq] = React.useState<number | null>(null);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 antialiased dark:bg-navy-950 dark:text-slate-100">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-navy-800/20 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-24">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-xs font-bold text-emerald-300">
            <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Join 2,500+ Top Taskers &amp; Technicians in Lagos</span>
          </div>

          <h1 className="mt-6 text-3xl font-black tracking-tight sm:text-5xl lg:text-6xl sm:leading-tight">
            Turn Your Skills into <br className="hidden sm:inline" />
            <span className="text-emerald-400">Guaranteed Daily Income</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed">
            Get hired for trade and freelance jobs across Lagos. 100% Escrow
            secured — get paid on time, every time, directly to your Nigerian
            bank account.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              href="/register?role=tasker"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 text-sm sm:text-base font-bold text-white shadow-lg transition-all hover:bg-emerald-700 hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 sm:w-auto"
            >
              <span>Register as a Tasker</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/tasks"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-8 text-sm sm:text-base font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 sm:w-auto"
            >
              <span>Browse Open Tasks</span>
            </Link>
          </div>

          {/* Quick Platform Metrics */}
          <dl className="mt-12 grid grid-cols-2 gap-4 border-t border-white/10 pt-8 sm:grid-cols-4 sm:pt-10">
            <div>
              <dt className="text-2xl font-black text-emerald-400 sm:text-3xl">
                ₦0
              </dt>
              <dd className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                Registration Fee
              </dd>
            </div>
            <div>
              <dt className="text-2xl font-black text-amber-400 sm:text-3xl">
                100%
              </dt>
              <dd className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                Escrow Protected
              </dd>
            </div>
            <div>
              <dt className="text-2xl font-black text-emerald-400 sm:text-3xl">
                &lt; 24h
              </dt>
              <dd className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                Direct Bank Payout
              </dd>
            </div>
            <div>
              <dt className="text-2xl font-black text-amber-400 sm:text-3xl">
                NIN/BVN
              </dt>
              <dd className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                Verified Badge
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 2. Value Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 sm:py-20">
        <div className="text-center">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Why Lagos Taskers Choose Task 4 Cash
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Say goodbye to client payment excuses, endless chasing, and
            unprotected off-platform deals.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-6 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Guaranteed Escrow Protection
            </h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              The customer funds the task before you begin. Once your completed work is
              inspected and accepted, payment releases automatically.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <Wallet className="h-6 w-6" />
            </div>
            <h3 className="mt-6 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Fast Bank Payouts
            </h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Withdraw straight to GTBank, Access, Zenith, Kuda, OPay, or
              PalmPay without high withdrawal fees or multi-day holding periods.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="mt-6 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Verified Badge Credibility
            </h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Stand out with an official NIN/BVN Verified Tasker badge, helping
              you win high-budget clients in Lekki, Ikoyi, Victoria Island, and Ikeja.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Four-Step Onboarding Walkthrough */}
      <section className="border-y border-slate-200/80 bg-slate-100/70 py-14 dark:border-navy-800 dark:bg-navy-900/40 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              How to Start Earning in 4 Simple Steps
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              From free registration to guaranteed cash transferred to your bank.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.step}
                  className="relative rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900"
                >
                  <span className="text-3xl font-black text-slate-300 dark:text-navy-700">
                    {step.step}
                  </span>
                  <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 4. Earnings Potential Table */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 sm:py-20">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-xs dark:border-navy-800 dark:bg-navy-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-4 w-4" />
                <span>Lagos Market Demand</span>
              </div>
              <h2 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
                Typical Earnings in Lagos
              </h2>
            </div>
            <Link
              href="/register?role=tasker"
              className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-600 transition-colors hover:text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <span>Get started today</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EARNINGS_POTENTIAL.map((item) => (
              <div
                key={item.trade}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-4.5 dark:border-navy-800 dark:bg-navy-950/80"
              >
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {item.trade}
                  </p>
                  <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {item.avgPerTask}
                  </p>
                </div>
                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/80 dark:text-emerald-300">
                  {item.demand}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQs Section with Accessible Accordion */}
      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8 sm:pb-24">
        <div className="text-center">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
            Everything you need to know about working as a verified tasker on Task 4 Cash.
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = openFaq === index;
            const buttonId = `faq-btn-${index}`;
            const panelId = `faq-panel-${index}`;

            return (
              <div
                key={faq.q}
                className="rounded-2xl border border-slate-200/80 bg-white p-2 transition-all dark:border-navy-800 dark:bg-navy-900"
              >
                <h3>
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="flex min-h-12 w-full items-center justify-between px-3 text-left text-xs sm:text-sm font-bold text-slate-900 transition-colors hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl dark:text-white dark:hover:text-emerald-400"
                  >
                    <span>{faq.q}</span>
                    <ChevronRight
                      className={cn(
                        "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
                        isOpen && "rotate-90 text-emerald-600 dark:text-emerald-400",
                      )}
                    />
                  </button>
                </h3>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="px-3 pb-3 pt-1"
                  >
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                      {faq.a}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-14 rounded-3xl bg-linear-to-r from-navy-900 via-navy-900 to-navy-950 p-8 text-center text-white sm:p-12 border border-navy-800">
          <h3 className="text-2xl font-black sm:text-3xl">
            Ready to Take Control of Your Earnings?
          </h3>
          <p className="mx-auto mt-3 max-w-lg text-xs sm:text-sm text-slate-300">
            Join verified plumbers, electricians, AC technicians, and freelancers
            securing high-paying, guaranteed jobs in Lagos today.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/register?role=tasker"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-600 px-8 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <span>Join Task 4 Cash Now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}