"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  UserCheck,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Scale,
  Eye,
  FileCheck,
  Zap,
  ArrowRight,
  PlusCircle,
  HelpCircle,
  ChevronDown,
  Smartphone,
  Sparkles,
  ArrowUp,
  MailCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const VERIFICATION_PILLARS = [
  {
    step: "01",
    title: "National Identity (NIN) Screening",
    description:
      "Every tasker's 11-digit NIN is cross-referenced with federal databases to confirm legal identity, date of birth, and facial profile.",
    icon: UserCheck,
    badge: "Government Verified",
  },
  {
    step: "02",
    title: "BVN & Bank Account Matching",
    description:
      "Bank Verification Numbers (BVN) are validated against commercial Nigerian bank accounts to ensure payout recipients match screened identities.",
    icon: ShieldCheck,
    badge: "Financial KYC",
  },
  {
    step: "03",
    title: "Biometric Liveness Verification",
    description:
      "Taskers complete an automated real-time selfie liveness scan to prevent synthetic identities, account sharing, or profile fraud.",
    icon: Eye,
    badge: "Biometric Scan",
  },
  {
    step: "04",
    title: "High-Risk Trade Qualification Audits",
    description:
      "Taskers in high-risk categories (Solar/Inverters, AC Repair, Electrical wiring, Plumbing) undergo trade certification checks before job dispatch.",
    icon: FileCheck,
    badge: "Skill Screening",
  },
];

const SAFETY_PROTOCOLS = [
  {
    icon: Lock,
    title: "100% Escrow Protection",
    desc: "Your funds never leave the Escrow Vault until you inspect and approve the completed job on-site.",
  },
  {
    icon: MapPin,
    title: "GPS Lagos District Check-in",
    desc: "Taskers record automated GPS check-ins upon arrival in Lekki, Ikeja, VI, Yaba, or any Lagos district.",
  },
  {
    icon: Smartphone,
    title: "Encrypted In-App Chat",
    desc: "Keep task requirements, scope adjustments, and receipts securely logged inside the platform.",
  },
  {
    icon: Scale,
    title: "24–48h Dispute SLA",
    desc: "Our Lagos Resolution Desk arbitrates disagreements using immutable photo logs and chat transcripts.",
  },
];

const SAFETY_FAQS = [
  {
    id: "escrow-protection-guarantee",
    q: "How does the Escrow Vault guarantee my money is safe?",
    a: "When you accept a quote, your money is deposited and locked in our digital Escrow Vault. The tasker sees the guaranteed balance, which gives them the confidence to travel and purchase materials. However, funds cannot be withdrawn or transferred to the tasker until you physically inspect the work and approve digital release in the app.",
  },
  {
    id: "off-platform-payments",
    q: "Why should I never pay a tasker direct cash on-site?",
    a: "Transacting outside the Escrow Vault voids all platform dispute rights, insurance coverage, and refund protections. Direct cash deals leave you vulnerable to incomplete work or material loss. Always keep payments vaulted inside Task 4 Cash.",
  },
  {
    id: "tasker-screening-process",
    q: "How do I know the tasker entering my home is trustworthy?",
    a: "Every verified tasker on Task 4 Cash has completed NIN identity verification, BVN bank account name matching, and biometric liveness screening. You can inspect their completed job history, verified reviews, and verified badges on their public profile before accepting their quote.",
  },
  {
    id: "what-if-dispute-arises",
    q: "What happens if a task is executed poorly or damaged?",
    a: "Click 'Report Issue / Raise Dispute' in your task dashboard. This immediately halts the escrow disbursement. Both you and the tasker submit photographic evidence and invoice receipts. Our Lagos Resolution Desk will review the case and issue an equitable outcome or full refund within 24 to 48 hours.",
  },
];

export function TrustAndSafetyView() {
  const [openAccordion, setOpenAccordion] = React.useState<Record<string, boolean>>({
    "escrow-protection-guarantee": true,
  });
  const [showScrollTop, setShowScrollTop] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleAccordion = (id: string) => {
    setOpenAccordion((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="min-h-dvh bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Header / Hero */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-24">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-bold text-brand-300">
            <ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden="true" />
            <span>Platform Trust & Safety Framework</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Safety, Security & Trust in Every Lagos District
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            How Task 4 Cash eliminates informal trade risk through multi-tier
            identity vetting, 100% Escrow Vault protection, and dedicated Lagos
            dispute resolution.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/tasks/create"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-brand-500 hover:shadow-lg active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 sm:w-auto"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Post an Escrow-Protected Task</span>
            </Link>
            <Link
              href="/become-a-tasker"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white/50 sm:w-auto"
            >
              <span>Get Screened as a Tasker</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Four-Tier Verification Architecture */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Identity Screening Standard</span>
          </div>
          <h2 className="mt-2 font-heading text-2xl font-extrabold text-navy-950 sm:text-4xl dark:text-white">
            Our 4-Tier Verification Architecture
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-navy-600 dark:text-navy-400">
            No anonymous accounts. Every service professional is vetted against
            federal databases before taking jobs in Lagos.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {VERIFICATION_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <li
                key={pillar.step}
                className="group relative flex flex-col justify-between rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/30 hover:shadow-md dark:border-navy-800 dark:bg-navy-900"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-xs font-extrabold text-navy-400 dark:text-navy-500">
                      STEP {pillar.step}
                    </span>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {pillar.badge}
                    </span>
                  </div>

                  <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/80 dark:text-brand-400">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <h3 className="mt-4 font-heading text-base font-bold text-navy-950 dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-1.5 text-xs font-bold text-brand-600 dark:text-brand-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Mandatory Requirement</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 3. Escrow Vault Deep Dive */}
      <section className="border-y border-navy-800/10 bg-white py-16 dark:border-navy-800 dark:bg-navy-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3.5 py-1 text-xs font-bold text-gold-700 dark:text-gold-300">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Financial Security Protocol</span>
              </div>

              <h2 className="font-heading text-2xl font-extrabold tracking-tight text-navy-950 sm:text-4xl dark:text-white">
                How the Escrow Vault Protects Both Sides
              </h2>

              <p className="text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                In informal Lagos commerce, Clients fear poor-quality work after
                paying upfront, while taskers worry about not getting paid after
                completing tedious tasks. The Task 4 Cash Escrow Vault eliminates both risks.
              </p>

              <ol className="space-y-4">
                <li className="flex items-start gap-3.5 rounded-2xl border border-navy-800/10 bg-cream/60 p-4 dark:border-navy-800 dark:bg-navy-950/40">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-xs font-bold text-white">
                    1
                  </div>
                  <div>
                    <h3 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Client Funds Escrow
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                      Agreed task budget is deposited and secured in an immutable ledger.
                      Tasker sees guaranteed funds before traveling.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 rounded-2xl border border-navy-800/10 bg-cream/60 p-4 dark:border-navy-800 dark:bg-navy-950/40">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-xs font-bold text-navy-950">
                    2
                  </div>
                  <div>
                    <h3 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Work Execution & Check-in
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                      Tasker arrives on site, performs the job according to specifications,
                      and records an automated check-in with photo logs.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 rounded-2xl border border-navy-800/10 bg-cream/60 p-4 dark:border-navy-800 dark:bg-navy-950/40">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-xs font-bold text-white">
                    3
                  </div>
                  <div>
                    <h3 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Inspection & Instant Settlement
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                      Client inspects the job and authorizes release via digital code.
                      Payout arrives in the tasker’s bank account in under 5 minutes.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            {/* Right Card / Infographic */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-navy-800/10 bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-8 text-white shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-gold-400" aria-hidden="true" />
                    <span className="font-heading text-sm font-bold">
                      Escrow Guarantee Ledger
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-bold text-brand-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-400 animate-pulse" aria-hidden="true" />
                    LIVE
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy-300">
                      Vault Protection Status
                    </span>
                    <p className="mt-1 font-heading text-lg font-bold text-cream">
                      Locked & Protected (No Direct Withdrawals)
                    </p>
                    <p className="mt-1 text-xs text-navy-300">
                      Protected under CBN-compliant automated payment trust rails.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <span className="block text-xs font-medium text-navy-400">
                        Payout Speed
                      </span>
                      <strong className="mt-0.5 block text-sm text-white">Sub-5 Minutes</strong>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                      <span className="block text-xs font-medium text-navy-400">
                        Dispute SLA
                      </span>
                      <strong className="mt-0.5 block text-sm text-white">24–48 Hours</strong>
                    </div>
                  </div>

                  <div className="rounded-xl border border-brand-500/30 bg-brand-950/40 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-brand-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                      <span>Zero-Loss Guarantee for Incomplete Work</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-navy-200">
                      If an assigned tasker fails to appear or cannot complete the agreed
                      task scope, 100% of the vaulted balance is refunded to your account.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. On-Site Safety & Operational Safeguards */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-600 dark:text-gold-400">
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span>Operational Integrity</span>
          </div>
          <h2 className="mt-2 font-heading text-2xl font-extrabold text-navy-950 sm:text-4xl dark:text-white">
            On-Site Safety & Security Measures
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-navy-600 dark:text-navy-400">
            Advanced features designed to keep your premises and personal information
            secure throughout every booking.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SAFETY_PROTOCOLS.map((proto, idx) => {
            const Icon = proto.icon;
            return (
              <div
                key={idx}
                className="rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-100 text-navy-900 dark:bg-navy-800 dark:text-navy-100">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-navy-950 dark:text-white">
                  {proto.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-navy-600 dark:text-navy-400">
                  {proto.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Trust & Safety FAQs */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-navy-800/10 bg-white p-6 shadow-xs sm:p-8 dark:border-navy-800 dark:bg-navy-900">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>Safety Questions</span>
          </div>
          <h2 className="mt-1 font-heading text-2xl font-extrabold text-navy-950 dark:text-white">
            Frequently Asked Safety Questions
          </h2>
          <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
            Detailed answers regarding escrow security, dispute claims, and worker vetting.
          </p>

          <div className="mt-6 space-y-3">
            {SAFETY_FAQS.map((faq) => {
              const isOpen = !!openAccordion[faq.id];
              return (
                <div
                  key={faq.id}
                  className={cn(
                    "overflow-hidden rounded-2xl border transition-all duration-200",
                    isOpen
                      ? "border-brand-500/30 bg-cream/40 dark:border-brand-400/30 dark:bg-navy-950/40"
                      : "border-navy-800/10 bg-white hover:border-navy-800/20 dark:border-navy-800 dark:bg-navy-900"
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      id={`faq-trigger-${faq.id}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${faq.id}`}
                      onClick={() => toggleAccordion(faq.id)}
                      className="flex min-h-11 w-full items-center justify-between gap-4 p-4 text-left font-heading text-sm font-bold text-navy-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-white"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-navy-400 transition-transform duration-200",
                          isOpen && "rotate-180 text-brand-600 dark:text-brand-400"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={`faq-panel-${faq.id}`}
                      role="region"
                      aria-labelledby={`faq-trigger-${faq.id}`}
                      className="border-t border-navy-800/5 px-4 pt-2.5 pb-4 text-xs leading-relaxed text-navy-700 dark:border-navy-800/40 dark:text-navy-300 sm:text-sm"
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

      {/* 6. Emergency & Safety Desks */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                Emergency Safety Desk
              </h3>
              <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                Immediate triage for safety breaches or on-site harassment.
              </p>
            </div>
            <a
              href="mailto:safety@task4cash.ng"
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-xs font-bold text-brand-600 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
            >
              <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>safety@task4cash.ng</span>
            </a>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                Lagos Resolution Desk
              </h3>
              <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                Fast 24–48h arbitration for active task disputes and photo audits.
              </p>
            </div>
            <a
              href="mailto:disputes@task4cash.ng"
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-xs font-bold text-brand-600 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
            >
              <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>disputes@task4cash.ng</span>
            </a>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-white p-5 shadow-xs dark:border-navy-800 dark:bg-navy-900">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 font-heading text-sm font-bold text-navy-950 dark:text-white">
                Tasker Screening Desk
              </h3>
              <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                NIN/BVN verification support and trade qualification audits.
              </p>
            </div>
            <a
              href="mailto:screening@task4cash.ng"
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-xs font-bold text-brand-600 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
            >
              <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>screening@task4cash.ng</span>
            </a>
          </div>
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-12 rounded-3xl bg-linear-to-br from-navy-900 via-navy-800 to-navy-950 p-8 text-white shadow-xl sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-gold-400">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Verified Lagos Marketplace</span>
              </div>
              <h2 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                Ready to experience secure tasking?
              </h2>
              <p className="mt-1 max-w-xl text-sm text-navy-200">
                Post your task in minutes or join our roster of verified Lagos taskers.
              </p>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/tasks/create"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Post a Task</span>
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white/50"
              >
                <span>Contact Safety Desk</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Back to Top Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-24 right-5 z-40 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-navy-900 text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 sm:bottom-8 sm:right-8 dark:bg-brand-600"
          aria-label="Scroll back to top"
          title="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}