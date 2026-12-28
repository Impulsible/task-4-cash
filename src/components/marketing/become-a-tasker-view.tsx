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
      "Register in under 2 minutes. Get your verified badge to instantly build trust with Lagos Customers.",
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
      "Once the job is approved, funds are transferred instantly to your Nigerian bank account.",
    icon: Banknote,
  },
];

const FAQS = [
  {
    q: "How does payment protection (Escrow) work?",
    a: "Before you start any job, the Customer pays the full agreed amount into Task 4 Cash Escrow. Once you complete the task and the Customer confirms, the money is instantly released to your wallet.",
  },
  {
    q: "What do I need to register as a tasker?",
    a: "You need a valid Nigerian phone number, your National Identification Number (NIN) or BVN for screening, and a Nigerian bank account in your name for payouts.",
  },
  {
    q: "How much does it cost to join?",
    a: "Signing up and creating your profile is 100% free. There are no monthly subscription fees.",
  },
  {
    q: "When can I withdraw my money?",
    a: "Withdrawals are processed directly to your Nigerian commercial bank account or fintech bank (OPay, PalmPay, Kuda) as soon as task completion is approved.",
  },
];

export function BecomeATaskerView() {
  const [openFaq, setOpenFaq] = React.useState<number | null>(null);

  return (
    <div className="min-h-screen bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-20 text-white sm:py-28">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-bold text-brand-300">
            <Sparkles className="h-4 w-4 text-brand-400" />
            <span>Join 2,500+ Top taskers & Freelancers in Lagos</span>
          </div>

          <h1 className="mt-6 font-heading text-4xl font-extrabold tracking-tight sm:text-6xl sm:leading-tight">
            Turn Your Skills into <br className="hidden sm:inline" />
            <span className="text-brand-400">Guaranteed Daily Income</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-navy-200 sm:text-xl">
            Get hired for tasker and trade jobs across Lagos. 100% Escrow
            secured — get paid on time, every time, directly to your Nigerian
            bank.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register?role=tasker"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 px-8 py-4 text-base font-bold text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-brand-600 sm:w-auto"
            >
              <span>Register as a Tasker</span>
              <ArrowRight className="h-5 w-5" />
            </Link>

            <Link
              href="/tasks"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-8 py-4 text-base font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:w-auto"
            >
              <span>Browse Open Tasks</span>
            </Link>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-4 border-t border-white/10 pt-10 sm:grid-cols-4">
            <div>
              <p className="font-heading text-2xl font-bold text-brand-400 sm:text-3xl">
                ₦0
              </p>
              <p className="mt-1 text-xs text-navy-300 sm:text-sm">
                Registration Fee
              </p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-gold-400 sm:text-3xl">
                100%
              </p>
              <p className="mt-1 text-xs text-navy-300 sm:text-sm">
                Escrow Protected
              </p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-brand-400 sm:text-3xl">
                &lt; 24h
              </p>
              <p className="mt-1 text-xs text-navy-300 sm:text-sm">
                Direct Bank Payout
              </p>
            </div>
            <div>
              <p className="font-heading text-2xl font-bold text-gold-400 sm:text-3xl">
                NIN/BVN
              </p>
              <p className="mt-1 text-xs text-navy-300 sm:text-sm">
                Verified Badge
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-navy-950 sm:text-4xl dark:text-white">
            Why Lagos taskers Choose Task 4 Cash
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-navy-600 sm:text-base dark:text-navy-400">
            Say goodbye to Customer payment excuses, endless chasing, and
            lowball pricing.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-3xl border border-navy-800/10 bg-white p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-6 font-heading text-lg font-bold text-navy-950 dark:text-white">
              Guaranteed Escrow Protection
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-navy-600 sm:text-sm dark:text-navy-400">
              The Customer funds the task before you begin. Once your work is
              inspected and accepted, payment releases automatically.
            </p>
          </div>

          <div className="rounded-3xl border border-navy-800/10 bg-white p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-50 text-gold-600 dark:bg-gold-950 dark:text-gold-400">
              <Wallet className="h-6 w-6" />
            </div>
            <h3 className="mt-6 font-heading text-lg font-bold text-navy-950 dark:text-white">
              Fast Bank Payouts
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-navy-600 sm:text-sm dark:text-navy-400">
              Withdraw straight to GTBank, Access, Zenith, Kuda, OPay, or
              PalmPay without high withdrawal fees or long holding periods.
            </p>
          </div>

          <div className="rounded-3xl border border-navy-800/10 bg-white p-8 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="mt-6 font-heading text-lg font-bold text-navy-950 dark:text-white">
              Verified Badge Credibility
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-navy-600 sm:text-sm dark:text-navy-400">
              Stand out with an official NIN/BVN Verified Tasker badge, helping
              you secure high-budget Customers in Lekki, Ikoyi, and Ikeja.
            </p>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="border-y border-navy-800/10 bg-navy-50/50 py-16 dark:border-navy-800 dark:bg-navy-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-navy-950 sm:text-4xl dark:text-white">
              How to Start Earning in 4 Simple Steps
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-navy-600 dark:text-navy-400">
              From registration to getting cash in your account.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.step}
                  className="relative rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900"
                >
                  <span className="font-heading text-3xl font-extrabold text-navy-200 dark:text-navy-700">
                    {step.step}
                  </span>
                  <div className="mt-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-navy-950 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Earnings */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-navy-800/10 bg-white p-8 shadow-xs sm:p-12 dark:border-navy-800 dark:bg-navy-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 dark:text-brand-400">
                <TrendingUp className="h-4 w-4" />
                <span>Market Demand</span>
              </div>
              <h2 className="mt-1 font-heading text-2xl font-bold text-navy-950 sm:text-3xl dark:text-white">
                Typical Earnings in Lagos
              </h2>
            </div>
            <Link
              href="/register?role=tasker"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:underline dark:text-brand-400"
            >
              <span>Get started today</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EARNINGS_POTENTIAL.map((item) => (
              <div
                key={item.trade}
                className="flex items-center justify-between rounded-2xl border border-navy-800/8 bg-cream/50 p-4 dark:border-navy-800 dark:bg-navy-950"
              >
                <div>
                  <p className="font-heading text-sm font-bold text-navy-950 dark:text-white">
                    {item.trade}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {item.avgPerTask}
                  </p>
                </div>
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-[10px] font-bold text-brand-700 dark:bg-brand-950/80 dark:text-brand-300">
                  {item.demand} Demand
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-xs text-navy-600 sm:text-sm dark:text-navy-400">
            Everything you need to know about working as a tasker on Task 4
            Cash.
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={faq.q}
                className="rounded-2xl border border-navy-800/10 bg-white p-5 transition-all dark:border-navy-800 dark:bg-navy-900"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="flex w-full items-center justify-between text-left font-heading text-sm font-bold text-navy-950 sm:text-base dark:text-white"
                >
                  <span>{faq.q}</span>
                  <ChevronRight
                    className={cn(
                      "h-4 w-4 shrink-0 text-navy-400 transition-transform duration-200",
                      isOpen && "rotate-90",
                    )}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-xs leading-relaxed text-navy-600 dark:text-navy-400 sm:text-sm">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* CTA */}
        <div className="mt-16 rounded-3xl bg-linear-to-r from-navy-900 to-navy-950 p-8 text-center text-white sm:p-12">
          <h3 className="font-heading text-2xl font-extrabold sm:text-3xl">
            Ready to Take Control of Your Earnings?
          </h3>
          <p className="mx-auto mt-3 max-w-lg text-xs text-navy-200 sm:text-sm">
            Join verified plumbers, electricians, AC techs, and freelancers
            securing guaranteed jobs in Lagos today.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/register?role=tasker"
              className="inline-flex items-center gap-2 rounded-2xl bg-brand-500 px-8 py-3.5 text-sm font-bold text-white shadow-md hover:bg-brand-600"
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
