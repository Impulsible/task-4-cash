/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  Lock,
  Scale,
  AlertTriangle,
  CheckCircle2,
  Ban,
  Wallet,
  Clock,
  Building2,
  Mail,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TERMS_SECTIONS = [
  { id: "acceptance", title: "1. Acceptance of Terms & Eligibility" },
  { id: "definitions", title: "2. Definitions & Marketplace Roles" },
  { id: "account-kyc", title: "3. Account Creation & NIN/BVN Screening" },
  { id: "escrow-vault", title: "4. Escrow Vault & Financial Integrity" },
  { id: "fees-settlements", title: "5. Platform Fees & Payout Schedules" },
  { id: "task-fulfillment", title: "6. Task Posting, Quotes & Inspection" },
  {
    id: "anti-circumvention",
    title: "7. Anti-Circumvention & Off-Platform Ban",
  },
  {
    id: "cancellations-disputes",
    title: "8. Cancellations, Refunds & Disputes",
  },
  { id: "prohibited-activities", title: "9. Prohibited Services & Conduct" },
  {
    id: "liability-indemnity",
    title: "10. Warranties & Limitation of Liability",
  },
  { id: "intellectual-property", title: "11. Intellectual Property & Content" },
  { id: "governing-law", title: "12. Governing Law & Dispute Jurisdiction" },
  { id: "legal-contact", title: "13. Legal Notices & Contact Desk" },
];

export function TermsOfServiceView() {
  const [activeSection, setActiveSection] = React.useState("acceptance");

  React.useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;
      for (const section of TERMS_SECTIONS) {
        const el = document.getElementById(section.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Header / Hero */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F4A340_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold text-gold-300">
            <Scale className="h-4 w-4 text-gold-400" />
            <span>Marketplace User Agreement</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            Terms of Service
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            The legal agreement governing task postings, escrow vault deposits,
            trade services, and dispute settlements across Lagos, Nigeria.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-navy-300">
            <span>
              <strong>Effective Date:</strong> January 1, 2025
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              <strong>Jurisdiction:</strong> Federal Republic of Nigeria (Lagos
              State)
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              <strong>Version:</strong> 3.1
            </span>
          </div>
        </div>
      </section>

      {/* 2. Key Pillars Strip */}
      <section className="border-b border-navy-800/8 bg-white py-8 dark:border-navy-800 dark:bg-navy-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  Escrow Protection
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  Funds are locked upfront and only disbursed after Client
                  digital inspection approval.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-600 dark:text-gold-400" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  Verified Taskers
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  All taskers undergo mandatory NIN screening and BVN
                  name-matching validation.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  No Off-Platform Cash
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  Direct cash exchanges outside the escrow vault void Client
                  guarantees and result in bans.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-navy-700 dark:text-navy-300" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  24-48h Resolution
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  Our Lagos Resolution Desk actively reviews disputes and issues
                  evidence-backed decisions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Main Terms Layout */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Sticky Table of Contents */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <h3 className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                <FileText className="h-4 w-4 text-brand-600" />
                <span>Agreement Sections</span>
              </h3>

              <nav className="mt-4 flex flex-col space-y-1 text-xs">
                {TERMS_SECTIONS.map((section) => {
                  const isActive = activeSection === section.id;
                  return (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className={cn(
                        "rounded-lg px-3 py-2 font-medium transition-colors",
                        isActive
                          ? "bg-brand-50 font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                          : "text-navy-600 hover:bg-navy-50 hover:text-navy-900 dark:text-navy-400 dark:hover:bg-navy-800 dark:hover:text-white",
                      )}
                    >
                      {section.title}
                    </a>
                  );
                })}
              </nav>

              {/* Legal Desk Box */}
              <div className="mt-6 rounded-xl border border-navy-800/8 bg-cream/70 p-4 dark:border-navy-800 dark:bg-navy-950">
                <p className="text-[11px] font-bold text-navy-800 dark:text-navy-200">
                  Legal & Compliance Department
                </p>
                <p className="mt-1 text-[11px] text-navy-500 dark:text-navy-400">
                  For service subpoenas, formal notices, and contract inquiries:
                </p>
                <a
                  href="mailto:legal@task4cash.ng"
                  className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>legal@task4cash.ng</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Right Column: Full Legal Terms Text */}
          <article className="space-y-12 lg:col-span-8">
            {/* Section 1 */}
            <section id="acceptance" className="scroll-mt-24">
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                1. Acceptance of Terms & Eligibility
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  These Terms of Service (&ldquo;<strong>Terms</strong>&rdquo;,
                  &ldquo;<strong>Agreement</strong>&rdquo;) constitute a legally
                  binding contract between you (&ldquo;<strong>User</strong>
                  &rdquo;, &ldquo;<strong>Client</strong>&rdquo;, or &ldquo;
                  <strong>Tasker</strong>&rdquo;) and{" "}
                  <strong>Task 4 Cash Marketplace Ltd</strong> (&ldquo;
                  <strong>Task 4 Cash</strong>&rdquo;, &ldquo;
                  <strong>we</strong>&rdquo;, &ldquo;<strong>us</strong>&rdquo;,
                  or &ldquo;<strong>our</strong>&rdquo;), a company duly
                  incorporated under the laws of the Federal Republic of
                  Nigeria.
                </p>
                <p>
                  By creating an account, browsing tasks, submitting quotes, or
                  using any feature on <strong>task4cash.ng</strong> or
                  associated APIs, you confirm that:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
                  <li>
                    You are at least <strong>18 years of age</strong> and
                    legally capable of entering into binding contracts under
                    Nigerian law.
                  </li>
                  <li>
                    You possess the legal authority and valid identification
                    required to engage in commercial trade in Lagos State.
                  </li>
                  <li>
                    You agree to comply unconditionally with all provisions set
                    forth in this Agreement, our Privacy Policy, and community
                    safety rules.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 2 */}
            <section
              id="definitions"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                2. Definitions & Marketplace Roles
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>Throughout these Terms, key definitions apply:</p>
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <strong className="text-navy-950 dark:text-white">
                      Client:
                    </strong>{" "}
                    An individual or corporate entity that posts a task
                    requirement and funds the associated escrow vault.
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <strong className="text-navy-950 dark:text-white">
                      Tasker (Service Provider):
                    </strong>{" "}
                    An independent trade professional or tasker who registers,
                    verifies their identity, and provides labor or services for
                    remuneration.
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <strong className="text-navy-950 dark:text-white">
                      Escrow Vault:
                    </strong>{" "}
                    The automated financial clearing mechanism wherein task
                    funds are securely held in trust pending Client inspection
                    and digital release authorization.
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <strong className="text-navy-950 dark:text-white">
                      Milestone Release Code:
                    </strong>{" "}
                    A one-time digital token generated upon escrow funding,
                    provided to the Client to authorize final payment
                    disbursement to the tasker.
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section
              id="account-kyc"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                3. Account Creation & NIN/BVN Screening
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  To preserve trust and physical safety in Lagos neighborhoods,
                  Task 4 Cash enforces strict verification protocols:
                </p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Accurate Information:</strong> Users must provide
                    true, current, and complete legal names, active Nigerian
                    mobile numbers (+234), and residential/business LGAs.
                  </li>
                  <li>
                    <strong>Tasker Verification (KYC):</strong> Prior to
                    accepting jobs or receiving payouts, taskers must submit
                    their National Identification Number (NIN), verify their
                    Bank Verification Number (BVN) name matching, and complete
                    biometric liveness checks.
                  </li>
                  <li>
                    <strong>Account Security:</strong> You are responsible for
                    safeguarding your login credentials. You must notify Task 4
                    Cash immediately at <code>safety@task4cash.ng</code> if you
                    suspect unauthorized account access.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 4 */}
            <section
              id="escrow-vault"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                4. Escrow Vault & Financial Integrity
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Task 4 Cash operates an immutable double-entry financial
                  ledger calculated in minor currency units (Nigerian Kobo).
                </p>
                <div className="rounded-2xl border border-brand-500/20 bg-brand-50/50 p-5 dark:border-brand-400/20 dark:bg-brand-950/20">
                  <h4 className="flex items-center gap-2 font-heading text-sm font-bold text-brand-900 dark:text-brand-300">
                    <Lock className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    <span>The Escrow Vault Guarantee</span>
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-navy-700 dark:text-navy-300">
                    When a Client accepts a task quote, the total agreed task
                    budget is locked inside the Escrow Vault before the tasker
                    arrives. The funds are held in trust and will{" "}
                    <strong>NOT</strong> be released until the Client formally
                    authorizes release via in-app confirmation or provides the
                    milestone release code.
                  </p>
                </div>
                <p className="text-xs sm:text-sm">
                  Taskers are strictly advised not to commence physical travel
                  or purchase materials until the platform displays the verified
                  &ldquo;<strong>Escrow Vault Funded</strong>&rdquo; indicator
                  on the task dashboard.
                </p>
              </div>
            </section>

            {/* Section 5 */}
            <section
              id="fees-settlements"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                5. Platform Fees & Payout Schedules
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Our fee structure is transparent with zero hidden deductions:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-navy-800/5 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
                    <span className="font-heading text-xs font-bold text-brand-600 dark:text-brand-400">
                      Client Protection Fee
                    </span>
                    <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                      A modest 5% escrow protection and dispute insurance fee is
                      calculated at checkout to cover transaction processing and
                      guarantee reserves.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
                    <span className="font-heading text-xs font-bold text-gold-600 dark:text-gold-400">
                      Tasker Commission (10–15%)
                    </span>
                    <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                      Deducted automatically from gross task payouts upon
                      completion. Taskers retain 85% to 90% of their earnings
                      based on their loyalty tier.
                    </p>
                  </div>
                </div>
                <p className="text-xs sm:text-sm">
                  <strong>Payout Velocity:</strong> As soon as the Client
                  authorizes release, net funds are immediately transferred to
                  the tasker’s registered Nigerian commercial bank account via
                  automated NIBSS/interbank channels (under 5 minutes
                  settlement).
                </p>
              </div>
            </section>

            {/* Section 6 */}
            <section
              id="task-fulfillment"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                6. Task Posting, Quotes & Inspection
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>During the lifecycle of a task on Task 4 Cash:</p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Scope Accuracy:</strong> Clients must describe the
                    task requirements accurately, including location specifics
                    (e.g. floor number, generator model, plumbing pipe access).
                  </li>
                  <li>
                    <strong>Trade Standards:</strong> Taskers represent that
                    they possess the skills, tools, and equipment necessary to
                    complete the agreed work in a professional and workmanlike
                    manner.
                  </li>
                  <li>
                    <strong>Inspection Obligation:</strong> Clients agree to
                    promptly inspect completed work upon the tasker marking the
                    job as complete. If work is satisfactory, release must be
                    authorized within 24 hours.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section
              id="anti-circumvention"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                7. Anti-Circumvention & Off-Platform Ban
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <div className="rounded-2xl border border-red-500/20 bg-red-50/50 p-5 dark:border-red-400/20 dark:bg-red-950/20">
                  <h4 className="flex items-center gap-2 font-heading text-sm font-bold text-red-700 dark:text-red-400">
                    <Ban className="h-4 w-4" />
                    <span>Strict Anti-Circumvention Policy</span>
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-navy-800 dark:text-navy-200">
                    Users connected through Task 4 Cash agree to transact
                    exclusively through the platform. Requesting, offering, or
                    accepting direct cash, bank transfers, or payment outside
                    the Escrow Vault constitutes a material breach of this
                    Agreement.
                  </p>
                </div>
                <p className="text-xs sm:text-sm">
                  Off-platform transactions immediately void all dispute rights,
                  escrow protections, and safety insurance. Users found
                  soliciting off-platform arrangements will face permanent
                  account termination and forfeiture of pending loyalty
                  benefits.
                </p>
              </div>
            </section>

            {/* Section 8 */}
            <section
              id="cancellations-disputes"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                8. Cancellations, Refunds & Disputes
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Our cancellation and dispute procedures are structured for
                  maximum fairness:
                </p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Pre-Commencement Cancellation:</strong> Clients may
                    cancel tasks at any time prior to tasker dispatch for a 100%
                    immediate escrow refund.
                  </li>
                  <li>
                    <strong>Dispute Flagging:</strong> If work is incomplete,
                    defective, or not in accordance with agreed specifications,
                    the Client must click &ldquo;
                    <strong>Raise Dispute</strong>&rdquo; before funds are
                    released. This automatically freezes the escrow balance.
                  </li>
                  <li>
                    <strong>Lagos Resolution Desk SLA:</strong> Our dispute
                    arbitration team reviews photo evidence, chat history, and
                    milestone logs to issue an equitable determination or refund
                    within <strong>24 to 48 hours</strong>. The decision of the
                    Resolution Desk is final and binding on the platform.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 9 */}
            <section
              id="prohibited-activities"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                9. Prohibited Services & Conduct
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  The following task categories and activities are strictly
                  prohibited:
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    <span className="text-xs">
                      Any illegal activity, contraband transport, or
                      unauthorized security enforcement.
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    <span className="text-xs">
                      Academic impersonation, test forgery, or financial fraud
                      services.
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    <span className="text-xs">
                      High-voltage utility tampering without DISCO
                      authorization.
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    <span className="text-xs">
                      Harassment, discrimination, abusive behavior, or physical
                      threats.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 10 */}
            <section
              id="liability-indemnity"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                10. Warranties & Limitation of Liability
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Task 4 Cash provides a technology communications and escrow
                  platform connecting independent parties. Taskers operate as
                  independent contractors and are not employees, agents, or
                  joint venturers of Task 4 Cash.
                </p>
                <p className="text-xs sm:text-sm">
                  To the maximum extent permitted by Nigerian law, Task 4 Cash
                  shall not be liable for indirect, incidental, punitive, or
                  consequential damages arising from on-site service delivery,
                  property damage, or delays caused by third-party logistics or
                  Lagos traffic conditions. Our total aggregate liability for
                  any direct claim shall not exceed the escrow service fees paid
                  on the specific task in question.
                </p>
              </div>
            </section>

            {/* Section 11 */}
            <section
              id="intellectual-property"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                11. Intellectual Property & Content
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  All logos, trademarks, software code, and interface designs on
                  Task 4 Cash are the exclusive intellectual property of Task 4
                  Cash Marketplace Ltd. Users retain ownership of work photos
                  and profile media uploaded to the platform, but grant Task 4
                  Cash a royalty-free license to display such materials for
                  marketing and trade verification purposes.
                </p>
              </div>
            </section>

            {/* Section 12 */}
            <section
              id="governing-law"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                12. Governing Law & Dispute Jurisdiction
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  These Terms shall be governed by, construed, and enforced
                  exclusively in accordance with the laws of the{" "}
                  <strong>Federal Republic of Nigeria</strong>.
                </p>
                <p className="text-xs sm:text-sm">
                  Any legal dispute that cannot be amicably resolved through our
                  internal Resolution Desk within 30 days shall be submitted to
                  binding commercial mediation at the{" "}
                  <strong>Lagos Multi-Door Courthouse (LMDC)</strong> or the
                  Lagos Court of Arbitration (LCA).
                </p>
              </div>
            </section>

            {/* Section 13 */}
            <section
              id="legal-contact"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                13. Legal Notices & Contact Desk
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  For formal legal correspondence, regulatory notices, or
                  contract inquiries, contact our legal desk:
                </p>

                <div className="rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-heading text-base font-bold text-navy-950 dark:text-white">
                        Task 4 Cash Marketplace Ltd — Legal & Compliance
                      </p>
                      <p className="mt-0.5 text-xs text-navy-600 dark:text-navy-400">
                        Corporate Operations Hub • Victoria Island / Lekki
                        Corridor, Lagos, Nigeria
                      </p>
                      <p className="mt-2 font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                        Email: legal@task4cash.ng / compliance@task4cash.ng
                      </p>
                    </div>

                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-navy-800 dark:bg-brand-600"
                    >
                      <Mail className="h-4 w-4" />
                      <span>Contact Support</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </article>
        </div>
      </section>
    </div>
  );
}
