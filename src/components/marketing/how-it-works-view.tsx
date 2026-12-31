"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  BadgeCheck,
  Lock,
  Zap,
  ArrowRight,
  Plus,
  Search,
  MessagesSquare,
  Wallet,
  Star,
  FileCheck,
  ChevronDown,
  CheckCircle2,
  Clock,
  Banknote,
  Sparkles,
  UserCheck,
  ChevronRight,
  AlertTriangle,
  LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type UserRole = "client" | "tasker";

interface StepItem {
  icon: LucideIcon;
  time: string;
  title: string;
  desc: string;
  bullets: string[];
}

const CLIENT_STEPS: StepItem[] = [
  {
    icon: Plus,
    time: "2 mins",
    title: "Post your task",
    desc: "Describe the job, add photos, set your budget and pick your area — Lekki, Ikeja, Yaba, VI or anywhere in Lagos.",
    bullets: [
      "Free to post",
      "Smart budget guidance",
      "Photo & location support",
    ],
  },
  {
    icon: MessagesSquare,
    time: "Minutes to hours",
    title: "Compare verified quotes",
    desc: "Receive competitive offers from NIN-verified taskers. Compare ratings, completed jobs, and chat before you hire.",
    bullets: ["Verified IDs & reviews", "In-app chat", "No obligation to hire"],
  },
  {
    icon: Lock,
    time: "Instant & secure",
    title: "Fund secure escrow",
    desc: "Once you hire, your payment is locked in escrow via Paystack / Flutterwave. The tasker cannot touch it until you approve.",
    bullets: [
      "Bank-grade encryption",
      "Held, not transferred",
      "Full refund if no-show",
    ],
  },
  {
    icon: BadgeCheck,
    time: "You control release",
    title: "Approve & release payment",
    desc: "Inspect the finished work. Happy? Release payment in one tap. The tasker gets paid fast to any Nigerian bank.",
    bullets: ["Inspect before paying", "One-tap release", "Rate & review"],
  },
];

const TASKER_STEPS: StepItem[] = [
  {
    icon: UserCheck,
    time: "One-time setup",
    title: "Create your verified profile",
    desc: "Verify with NIN, add your skills, trade certificates, work photos and service areas to unlock jobs.",
    bullets: [
      "NIN/BVN verification",
      "Trade badges",
      "Higher trust = more hires",
    ],
  },
  {
    icon: Search,
    time: "Daily new jobs",
    title: "Quote on open tasks",
    desc: "Browse live tasks across Lagos and send sharp, priced quotes. Personalize every offer to win faster.",
    bullets: ["Real-time job feed", "LGA-based matching", "Unlimited quoting"],
  },
  {
    icon: Star,
    time: "Do great work",
    title: "Deliver & communicate",
    desc: "Chat in-app, share progress photos, and complete the scope. Great communication earns 5-star reviews.",
    bullets: [
      "In-app messaging",
      "Proof-of-work uploads",
      "Dispute protection",
    ],
  },
  {
    icon: Wallet,
    time: "Same-day payout",
    title: "Get paid fast",
    desc: "Once the Client approves, escrow releases instantly to your wallet, then straight to your bank account.",
    bullets: ["Escrow guaranteed", "Any NG bank", "Build your rating"],
  },
];

const ESCROW_FLOW = [
  {
    icon: Banknote,
    title: "Client funds escrow",
    desc: "Card / transfer / bank",
  },
  {
    icon: Lock,
    title: "Funds locked",
    desc: "Held by Paystack / Flutterwave",
  },
  {
    icon: Zap,
    title: "Work is done",
    desc: "Tasker completes scope",
  },
  {
    icon: BadgeCheck,
    title: "You approve",
    desc: "Inspect & confirm",
  },
  {
    icon: Wallet,
    title: "Tasker paid",
    desc: "Same-day bank payout",
  },
];

const SAFETY_FEATURES = [
  {
    icon: UserCheck,
    title: "NIN & phone verification",
    desc: "Every tasker passes identity and phone checks. High-risk trades must upload accredited trade certificates.",
  },
  {
    icon: Star,
    title: "Ratings & work history",
    desc: "See completed jobs, Client reviews, response rate, and repeat-hire rate before you decide.",
  },
  {
    icon: MessagesSquare,
    title: "Keep chat on-platform",
    desc: "All quotes, agreements, and proof-of-work stay in-app — this is what protects your escrow guarantee.",
  },
  {
    icon: ShieldCheck,
    title: "Fair dispute resolution",
    desc: "If anything goes wrong, our Lagos support team reviews chat, photos, and escrow logs within 48 hours.",
  },
];

const FAQS = [
  {
    q: "When is the tasker actually paid?",
    a: "Only after you tap Approve. Your money sits locked in escrow from the moment you hire. No approval, no payout. If the tasker never shows up, you get a full refund.",
  },
  {
    q: "What if the work is poor or incomplete?",
    a: "Do not release payment. Ask for corrections in chat, or open a dispute. Our team reviews photos, chat history, and the agreed scope, then issues an equitable resolution within 48 hours — refund or rework.",
  },
  {
    q: "How fast do taskers receive money?",
    a: "Immediately after Client approval, funds move to the tasker wallet and can be withdrawn to any Nigerian commercial bank account same-day.",
  },
  {
    q: "Is it free to post a task?",
    a: "Yes. Posting is free. You only fund escrow when you officially hire. Taskers pay a small success fee only when they earn — no win, no fee.",
  },
  {
    q: "Do I need to be in Lagos to use Task4Cash?",
    a: "Tasks must be performed in Lagos State (Island & Mainland, 20+ LGAs). You can post and manage from anywhere in the world, but the work site must be in Lagos.",
  },
  {
    q: "Which categories need certificates?",
    a: "High-voltage electricals, structural repairs, gas installations, and specialized plumbing are flagged 'Qualification Required'. Taskers must upload accredited trade licenses before quoting.",
  },
];

export function HowItWorksView() {
  const [role, setRole] = React.useState<UserRole>("client");
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const steps = role === "client" ? CLIENT_STEPS : TASKER_STEPS;

  return (
    <div className="bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* ── 1. HERO ── */}
      <header className="relative overflow-hidden bg-navy-950 text-white">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[32px_32px]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-xs font-medium text-white/70">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <ChevronRight className="h-3.5 w-3.5 text-white/40" aria-hidden="true" />
              </li>
              <li className="font-semibold text-white" aria-current="page">
                How it works
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>100% Escrow-Protected Marketplace</span>
              </div>
              <h1 className="mt-4 font-heading text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-tight">
                Post a task. Get it done. Pay only when approved.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Task4Cash connects you with verified Lagos taskers — plumbers, electricians, cleaners, mechanics, and more. Your money stays locked until the job is done right.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-900/40 transition-all hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Post a Task — Free</span>
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Browse Live Tasks</span>
                </Link>
              </div>
            </div>

            {/* Semantic Bento Definition List Metrics */}
            <dl className="grid grid-cols-3 gap-6 border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <dd className="font-heading text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  2 min
                </dd>
                <dt className="mt-1 text-xs font-medium uppercase tracking-wider text-white/70">
                  To post a task
                </dt>
              </div>
              <div>
                <dd className="font-heading text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  100%
                </dd>
                <dt className="mt-1 text-xs font-medium uppercase tracking-wider text-white/70">
                  Escrow protected
                </dt>
              </div>
              <div>
                <dd className="font-heading text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  Same-day
                </dd>
                <dt className="mt-1 text-xs font-medium uppercase tracking-wider text-white/70">
                  Bank payouts
                </dt>
              </div>
            </dl>
          </div>
        </div>
      </header>

      {/* ── 2. TRUST STRIP ── */}
      <section aria-label="Core value pillars" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:-mt-8">
          {[
            {
              icon: Lock,
              bg: "bg-navy-900 text-white dark:bg-navy-800",
              title: "Money locked in escrow",
              desc: "Released only on your approval",
            },
            {
              icon: BadgeCheck,
              bg: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
              title: "NIN-verified taskers",
              desc: "ID, phone & reviews screened",
            },
            {
              icon: Zap,
              bg: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
              title: "Same-day payouts",
              desc: "To any Nigerian bank account",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-2xl border border-navy-800/10 bg-white p-4 shadow-xl shadow-slate-900/5 dark:border-navy-800 dark:bg-navy-900"
            >
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  item.bg
                )}
                aria-hidden="true"
              >
                <item.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-navy-950 dark:text-white">
                  {item.title}
                </p>
                <p className="truncate text-xs text-navy-600 dark:text-navy-400">
                  {item.desc}
                </p>
              </div>
              <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. ROLE TABS + STEPS ── */}
      <section
        aria-labelledby="how-it-works-heading"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Simple for everyone</span>
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 font-heading text-2xl font-black tracking-tight text-navy-950 sm:text-3xl dark:text-white"
          >
            How it works for you
          </h2>
          <p className="mt-2 text-sm text-navy-600 dark:text-navy-400">
            Whether you&apos;re hiring help or earning as a tasker — four straightforward steps.
          </p>
        </div>

        {/* Segmented Control / Tabs */}
        <div
          role="tablist"
          aria-label="Choose your role"
          className="mx-auto mt-6 flex w-fit rounded-2xl border border-navy-800/10 bg-white p-1.5 shadow-xs dark:border-navy-800 dark:bg-navy-900"
        >
          <button
            type="button"
            role="tab"
            id="role-tab-client"
            aria-controls="steps-panel"
            aria-selected={role === "client"}
            onClick={() => setRole("client")}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-2.5 text-xs font-bold transition-all sm:px-8 sm:text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500",
              role === "client"
                ? "bg-navy-900 text-white shadow-xs dark:bg-brand-600"
                : "text-navy-600 hover:text-navy-950 dark:text-navy-400 dark:hover:text-white"
            )}
          >
            I&apos;m hiring
          </button>
          <button
            type="button"
            role="tab"
            id="role-tab-tasker"
            aria-controls="steps-panel"
            aria-selected={role === "tasker"}
            onClick={() => setRole("tasker")}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-2.5 text-xs font-bold transition-all sm:px-8 sm:text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500",
              role === "tasker"
                ? "bg-brand-600 text-white shadow-xs"
                : "text-navy-600 hover:text-navy-950 dark:text-navy-400 dark:hover:text-white"
            )}
          >
            I&apos;m earning
          </button>
        </div>

        {/* Timeline Panel */}
        <div
          id="steps-panel"
          role="tabpanel"
          aria-labelledby={role === "client" ? "role-tab-client" : "role-tab-tasker"}
          className="mx-auto mt-10 max-w-3xl"
        >
          <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-7 before:top-6 before:w-0.5 before:bg-navy-200 sm:before:left-8 dark:before:bg-navy-800">
            {steps.map((step, i) => (
              <li key={step.title} className="relative flex gap-4 sm:gap-5">
                <div className="relative z-10 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-navy-800/10 bg-white shadow-xs sm:h-16 sm:w-16 dark:border-navy-800 dark:bg-navy-900">
                  <step.icon
                    className={cn(
                      "h-5 w-5 sm:h-6 sm:w-6",
                      role === "client" ? "text-navy-900 dark:text-white" : "text-brand-600 dark:text-brand-400"
                    )}
                    aria-hidden="true"
                  />
                  <span className="mt-0.5 text-xs font-black tabular-nums text-navy-400 dark:text-navy-500">
                    0{i + 1}
                  </span>
                </div>

                <div className="flex-1 rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs transition-shadow hover:shadow-md sm:p-6 dark:border-navy-800 dark:bg-navy-900">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-bold text-navy-950 sm:text-lg dark:text-white">
                      {step.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-bold text-navy-700 dark:bg-navy-800 dark:text-navy-300">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{step.time}</span>
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-400">
                    {step.desc}
                  </p>

                  <ul className="mt-3 flex flex-wrap gap-2">
                    {step.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 dark:bg-brand-950/60 dark:text-brand-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 text-center">
            {role === "client" ? (
              <Link
                href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-600 dark:hover:bg-brand-500"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span>Post your first task</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/become-a-tasker"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                <Zap className="h-4 w-4" aria-hidden="true" />
                <span>Become a tasker</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── 4. ESCROW FLOW ── */}
      <section
        aria-labelledby="escrow-flow-heading"
        className="border-y border-navy-800/10 bg-white dark:border-navy-800 dark:bg-navy-900/50"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bank-grade escrow</span>
            </p>
            <h2
              id="escrow-flow-heading"
              className="mt-3 font-heading text-2xl font-black tracking-tight text-navy-950 sm:text-3xl dark:text-white"
            >
              Your money never moves without your approval
            </h2>
            <p className="mt-2 text-sm text-navy-600 dark:text-navy-400">
              Every naira is traceable. Held securely by licensed payment partners, released only when you inspect and confirm.
            </p>
          </div>

          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {ESCROW_FLOW.map((s, i) => (
              <li
                key={s.title}
                className="relative rounded-2xl border border-navy-800/10 bg-cream p-5 text-center dark:border-navy-800 dark:bg-navy-900"
              >
                <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-lg bg-navy-900 text-xs font-black text-white tabular-nums dark:bg-brand-600">
                  {i + 1}
                </span>
                <div
                  className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-600 shadow-xs dark:bg-navy-800 dark:text-brand-400"
                  aria-hidden="true"
                >
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-navy-950 dark:text-white">
                  {s.title}
                </p>
                <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                  {s.desc}
                </p>
              </li>
            ))}
          </ol>

          <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left sm:items-center dark:border-amber-800/50 dark:bg-amber-950/40">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-amber-900 sm:text-sm dark:text-amber-200">
              <strong>Never pay outside Task4Cash.</strong> Bank transfers, cash deposits, or WhatsApp payments bypass platform escrow safeguards. Keep all transactions in-app to remain 100% protected.
            </p>
          </div>
        </div>
      </section>

      {/* ── 5. SAFETY GRID ── */}
      <section
        aria-labelledby="safety-section-heading"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Trust &amp; safety
            </p>
            <h2
              id="safety-section-heading"
              className="mt-1 font-heading text-2xl font-black tracking-tight text-navy-950 sm:text-3xl dark:text-white"
            >
              Built for Lagos realities
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-brand-600 hover:underline sm:text-sm dark:text-brand-400"
          >
            <span>Browse verified categories</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAFETY_FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs transition-shadow hover:shadow-md dark:border-navy-800 dark:bg-navy-900"
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white dark:bg-brand-600"
                aria-hidden="true"
              >
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-heading text-base font-bold text-navy-950 dark:text-white">
                {f.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-navy-600 sm:text-sm dark:text-navy-400">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 6. FAQ ACCORDION ── */}
      <section
        aria-labelledby="faq-heading"
        className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8"
      >
        <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-1 font-heading text-2xl font-black tracking-tight text-navy-950 sm:text-3xl dark:text-white"
            >
              Questions, answered clearly
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-400">
              Still unsure? Our Lagos support team replies within hours on working days.
            </p>

            <div className="mt-5 rounded-2xl bg-navy-950 p-5 text-white">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"
                aria-hidden="true"
              >
                <FileCheck className="h-5 w-5 text-amber-300" />
              </div>
              <p className="mt-3 font-heading text-sm font-bold">
                High-risk trade?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Electrical, structural, and gas jobs require verified certificates before quoting.
              </p>
              <Link
                href="/become-a-tasker"
                className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <span>Get certified as a tasker</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => {
              const isOpen = openFaq === i;
              const triggerId = `hiw-faq-btn-${i}`;
              const panelId = `hiw-faq-panel-${i}`;

              return (
                <div
                  key={faq.q}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-white transition-colors dark:bg-navy-900",
                    isOpen
                      ? "border-brand-500/50 shadow-md dark:border-brand-400/40"
                      : "border-navy-800/10 shadow-xs dark:border-navy-800"
                  )}
                >
                  <h3 className="m-0 text-left">
                    <button
                      id={triggerId}
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="flex w-full min-h-11 items-center justify-between gap-4 p-5 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      <span className="text-sm font-bold text-navy-950 sm:text-base dark:text-white">
                        {faq.q}
                      </span>
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all",
                          isOpen
                            ? "bg-brand-600 text-white"
                            : "bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-400"
                        )}
                        aria-hidden="true"
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-200",
                            isOpen && "rotate-180"
                          )}
                        />
                      </span>
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="border-t border-navy-800/5 px-5 pb-5 pt-4 text-sm leading-relaxed text-navy-600 dark:border-navy-800/40 dark:text-navy-400"
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 7. FINAL DUAL CTA ── */}
      <section aria-label="Get started today" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="relative overflow-hidden rounded-3xl bg-navy-950 p-6 text-white sm:p-8 lg:col-span-3">
            <div
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                <span>For Clients</span>
              </div>
              <h2 className="mt-3 font-heading text-xl font-black sm:text-2xl">
                Need work done? Post it in 2 minutes.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                Payment stays locked in escrow until you inspect and approve. Zero upfront risk, verified taskers only.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Post a Task — it&apos;s free</span>
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>See live tasks</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs sm:p-8 lg:col-span-2 dark:border-navy-800 dark:bg-navy-900">
            <div>
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
                aria-hidden="true"
              >
                <Zap className="h-5 w-5" />
              </div>
              <h2 className="mt-3 font-heading text-lg font-black text-navy-950 dark:text-white">
                Skilled? Start earning today.
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-navy-600 sm:text-sm dark:text-navy-400">
                Verify once, quote on open tasks, get paid same-day directly to any commercial Nigerian bank.
              </p>
            </div>
            <Link
              href="/become-a-tasker"
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-navy-500 dark:bg-brand-600 dark:hover:bg-brand-500"
            >
              <span>Become a Tasker</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}