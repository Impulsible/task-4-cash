"use client";

import { useState } from "react";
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
} from "lucide-react";

type Role = "Client" | "tasker";

const Client_STEPS = [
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

const TASKER_STEPS = [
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
  { icon: Lock, title: "Funds locked", desc: "Held by Paystack / Flutterwave" },
  { icon: Zap, title: "Work is done", desc: "Tasker completes scope" },
  { icon: BadgeCheck, title: "You approve", desc: "Inspect & confirm" },
  { icon: Wallet, title: "Tasker paid", desc: "Same-day bank payout" },
];

const SAFETY_FEATURES = [
  {
    icon: UserCheck,
    title: "NIN & phone verification",
    desc: "Every tasker passes identity and phone checks. High-risk trades must upload trade certificates.",
  },
  {
    icon: Star,
    title: "Ratings & work history",
    desc: "See completed jobs, Client reviews, response rate and repeat-hire rate before you decide.",
  },
  {
    icon: MessagesSquare,
    title: "Keep chat on-platform",
    desc: "All quotes, agreements and proof-of-work stay in-app — this is what protects your escrow guarantee.",
  },
  {
    icon: ShieldCheck,
    title: "Fair dispute resolution",
    desc: "If anything goes wrong, our Lagos support team reviews chat, photos and escrow logs within 48 hours.",
  },
];

const FAQS = [
  {
    q: "When is the tasker actually paid?",
    a: "Only after you tap Approve. Your money sits locked in escrow from the moment you hire. No approval, no payout. If the tasker never shows up, you get a full refund.",
  },
  {
    q: "What if the work is poor or incomplete?",
    a: "Do not release payment. Ask for corrections in chat, or open a dispute. Our team reviews photos, chat history and the agreed scope, then rules within 48 hours — refund or rework.",
  },
  {
    q: "How fast do taskers receive money?",
    a: "Immediately after Client approval, funds move to the tasker wallet and can be withdrawn to any Nigerian bank account same-day.",
  },
  {
    q: "Is it free to post a task?",
    a: "Yes. Posting is free. You only fund escrow when you hire. Taskers pay a small success fee only when they earn — no win, no fee.",
  },
  {
    q: "Do I need to be in Lagos to use TASK 4 CASH?",
    a: "Tasks must be performed in Lagos (Island & Mainland, 20+ LGAs). You can post and manage from anywhere, but the work location must be in Lagos State.",
  },
  {
    q: "Which categories need certificates?",
    a: "High-voltage electricals, structural repairs, gas and specialized plumbing are flagged “Qualification Required”. Taskers must upload accredited trade licenses before they can quote.",
  },
];

export function HowItWorksView() {
  const [role, setRole] = useState<Role>("Client");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const steps = role === "Client" ? Client_STEPS : TASKER_STEPS;

  return (
    <div>
      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[32px_32px] mask-[radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-xs font-medium text-white/60">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <ChevronRight className="h-3.5 w-3.5 text-white/30" />
              </li>
              <li className="font-semibold text-white" aria-current="page">
                How it works
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>100% Escrow-Protected Marketplace</span>
              </div>
              <h1 className="font-heading mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-[44px] lg:leading-[1.1]">
                Post a task. Get it done. Pay only when approved.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                TASK 4 CASH connects you with verified Lagos taskers — plumbers,
                electricians, cleaners, mechanics and more. Your money stays
                locked until the job is done right.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/login?redirect=/tasks/create"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 transition hover:bg-emerald-500 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Post a Task — Free</span>
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <Search className="h-4 w-4" />
                  <span>Browse Live Tasks</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  2 min
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">
                  To post
                  <br />a task
                </p>
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  100%
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Escrow
                  <br />
                  protected
                </p>
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  Same-day
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Bank
                  <br />
                  payouts
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:-mt-8">
          {[
            {
              icon: Lock,
              bg: "bg-navy-950 text-white",
              title: "Money locked in escrow",
              desc: "Released only on your approval",
            },
            {
              icon: BadgeCheck,
              bg: "bg-emerald-50 text-emerald-700",
              title: "NIN-verified taskers",
              desc: "ID + phone + reviews checked",
            },
            {
              icon: Zap,
              bg: "bg-amber-50 text-amber-700",
              title: "Same-day payouts",
              desc: "To any Nigerian bank account",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-900/5"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.bg}`}
              >
                <item.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {item.title}
                </p>
                <p className="truncate text-xs text-slate-500">{item.desc}</p>
              </div>
              <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-600" />
            </div>
          ))}
        </div>
      </div>

      {/* ── ROLE TABS + STEPS ── */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Simple for everyone</span>
          </p>
          <h2 className="font-heading mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            How it works for you
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Whether you&apos;re hiring help or earning as a tasker — four steps,
            zero wahala.
          </p>
        </div>

        {/* Segmented control */}
        <div
          className="mx-auto mt-6 flex w-fit rounded-2xl border border-slate-200 bg-white p-1 shadow-xs"
          role="tablist"
          aria-label="Choose your role"
        >
          <button
            role="tab"
            aria-selected={role === "Client"}
            onClick={() => setRole("Client")}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold transition-all sm:px-8 ${
              role === "Client"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            I&apos;m hiring
          </button>
          <button
            role="tab"
            aria-selected={role === "tasker"}
            onClick={() => setRole("tasker")}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold transition-all sm:px-8 ${
              role === "tasker"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            I&apos;m earning
          </button>
        </div>

        {/* Timeline */}
        <div className="mx-auto mt-10 max-w-3xl">
          <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-6.75 before:top-6 before:w-0.5 before:bg-slate-200 sm:before:left-7.75">
            {steps.map((step, i) => (
              <li key={step.title} className="relative flex gap-4 sm:gap-5">
                <div className="relative z-10 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm sm:h-16 sm:w-16">
                  <step.icon
                    className={`h-5 w-5 sm:h-6 sm:w-6 ${role === "Client" ? "text-slate-900" : "text-emerald-600"}`}
                  />
                  <span className="mt-0.5 text-[10px] font-black tabular-nums text-slate-400">
                    0{i + 1}
                  </span>
                </div>
                <div className="flex-1 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-md sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-bold text-slate-900 sm:text-lg">
                      {step.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      <Clock className="h-3 w-3" />
                      <span>{step.time}</span>
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {step.desc}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {step.bullets.map((b) => (
                      <li
                        key={b}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 text-center">
            {role === "Client" ? (
              <Link
                href="/login?redirect=/tasks/create"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>Post your first task</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href="/register?role=tasker"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-500"
              >
                <Zap className="h-4 w-4" />
                <span>Become a tasker</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── ESCROW FLOW ── */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Lock className="h-3.5 w-3.5" />
              <span>Bank-grade escrow</span>
            </p>
            <h2 className="font-heading mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Your money never moves without your approval
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Every naira is traceable. Held by licensed payment partners,
              released only when you confirm.
            </p>
          </div>

          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {ESCROW_FLOW.map((s, i) => (
              <li
                key={s.title}
                className="relative rounded-2xl border border-slate-200/80 bg-cream p-5 text-center"
              >
                <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900 text-[11px] font-black text-white tabular-nums">
                  {i + 1}
                </span>
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-900">
                  {s.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">{s.desc}</p>
              </li>
            ))}
          </ol>

          <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left sm:items-center">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-xs leading-relaxed text-amber-900 sm:text-sm">
              <strong>Never pay outside TASK 4 CASH.</strong> Bank transfers,
              cash deposits or WhatsApp payments are not covered by escrow
              protection. Keep all payments in-app to stay guaranteed.
            </p>
          </div>
        </div>
      </section>

      {/* ── SAFETY GRID ── */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Trust & safety
            </p>
            <h2 className="font-heading mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Built for Lagos realities
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline"
          >
            <span>Browse verified categories</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAFETY_FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-heading mt-4 text-[15px] font-bold text-slate-900">
                {f.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              FAQ
            </p>
            <h2 className="font-heading mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Questions, answered clearly
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Still unsure? Our Lagos support team replies within hours on
              working days.
            </p>
            <div className="mt-5 rounded-2xl bg-navy-950 p-5 text-white">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <FileCheck className="h-5 w-5 text-amber-300" />
              </div>
              <p className="font-heading mt-3 text-sm font-bold">
                High-risk trade?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Electrical, structural and gas jobs require verified
                certificates before quoting.
              </p>
              <Link
                href="/register?role=tasker"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-200"
              >
                <span>Get certified as a tasker</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => {
              const open = openFaq === i;
              return (
                <div
                  key={faq.q}
                  className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
                    open
                      ? "border-emerald-500/50 shadow-md"
                      : "border-slate-200/80 shadow-xs"
                  }`}
                >
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  >
                    <span className="text-sm font-bold text-slate-900 sm:text-[15px]">
                      {faq.q}
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${
                        open
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {open && (
                    <div className="border-t border-slate-100 px-5 pb-5 pt-4">
                      <p className="text-sm leading-relaxed text-slate-600">
                        {faq.a}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="relative overflow-hidden rounded-3xl bg-navy-950 p-6 text-white sm:p-8 lg:col-span-3">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" />
                <span>For Clients</span>
              </div>
              <h2 className="font-heading mt-3 text-xl font-black sm:text-2xl">
                Need work done? Post it in 2 minutes.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                Payment stays locked in escrow until you approve. Zero risk,
                verified taskers only.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/login?redirect=/tasks/create"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Post a Task — it&apos;s free</span>
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <span>See live tasks</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8 lg:col-span-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Zap className="h-5 w-5" />
            </div>
            <h2 className="font-heading mt-3 text-lg font-black text-slate-900">
              Skilled? Start earning today.
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              Verify once, quote on open tasks, get paid same-day to any
              Nigerian bank.
            </p>
            <Link
              href="/register?role=tasker"
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              <span>Become a Tasker</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
