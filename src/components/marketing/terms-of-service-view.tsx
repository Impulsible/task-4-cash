"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  Lock,
  Scale,
  Ban,
  Clock,
  Mail,
  Printer,
  ChevronDown,
  ArrowUp,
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
  const [showScrollTop, setShowScrollTop] = React.useState(false);

  // Modern, high-performance scroll spy using IntersectionObserver
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          const topEntry = visibleEntries.reduce((prev, curr) =>
            prev.boundingClientRect.top < curr.boundingClientRect.top ? prev : curr
          );
          if (topEntry.target.id) {
            setActiveSection(topEntry.target.id);
          }
        }
      },
      {
        rootMargin: "-100px 0px -60% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      }
    );

    TERMS_SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    const handleScrollY = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener("scroll", handleScrollY, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScrollY);
    };
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="min-h-dvh bg-cream text-navy-950 dark:bg-navy-950 dark:text-navy-50">
      {/* 1. Header / Hero */}
      <section className="relative overflow-hidden border-b border-navy-800/10 bg-linear-to-b from-navy-900 via-navy-900 to-navy-950 py-16 text-white sm:py-20 print:border-b-2 print:bg-white print:py-8 print:text-black">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F4A340_1px,transparent_1px)] bg-size-[24px_24px] print:hidden" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 text-xs font-bold text-gold-300 print:border-black print:text-black">
            <Scale className="h-4 w-4 text-gold-400 print:text-black" />
            <span>Marketplace User Agreement</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl print:text-3xl">
            Terms of Service
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg print:text-black">
            The legal agreement governing task postings, escrow vault deposits,
            trade services, and dispute settlements across Lagos, Nigeria.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-navy-300 print:text-black">
            <span>
              <strong>Effective Date:</strong> January 1, 2025
            </span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <span>
              <strong>Jurisdiction:</strong> Federal Republic of Nigeria (Lagos State)
            </span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <span>
              <strong>Version:</strong> 3.1
            </span>
          </div>
        </div>
      </section>

      {/* 2. Key Pillars Strip */}
      <section className="border-b border-navy-800/8 bg-white py-8 dark:border-navy-800 dark:bg-navy-900/50 print:py-4">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  Escrow Protection
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  Funds are locked upfront and only disbursed after Client
                  digital inspection approval.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-600 dark:text-gold-400 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  Verified Taskers
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  All taskers undergo mandatory NIN screening and BVN
                  name-matching validation.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-500 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  No Off-Platform Cash
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  Direct cash exchanges outside the escrow vault void Client
                  guarantees and result in permanent bans.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-navy-700 dark:text-navy-300 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  24–48h Resolution
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  Our Lagos Resolution Desk actively reviews disputes and issues
                  evidence-backed settlement decisions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Main Terms Layout */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Mobile Jump-to-Section Navigation (< lg screens) */}
        <div className="sticky top-16 z-20 mb-8 rounded-2xl border border-navy-800/10 bg-white/95 p-3.5 shadow-xs backdrop-blur-sm lg:hidden dark:border-navy-800 dark:bg-navy-900/95 print:hidden">
          <div className="flex items-center gap-2">
            <label htmlFor="mobile-terms-nav" className="sr-only">
              Jump to agreement section
            </label>
            <div className="relative flex-1">
              <select
                id="mobile-terms-nav"
                value={activeSection}
                onChange={(e) => scrollToSection(e.target.value)}
                className="min-h-11 w-full appearance-none rounded-xl border border-navy-800/15 bg-cream/40 px-3.5 py-2.5 pr-10 text-xs font-semibold text-navy-950 focus:border-brand-500 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
              >
                {TERMS_SECTIONS.map((section) => (
                  <option key={section.id} value={section.id} className="dark:bg-navy-900">
                    {section.title}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-500 dark:text-navy-400"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-navy-800/15 bg-cream/40 text-navy-700 transition-colors hover:bg-navy-100 hover:text-navy-950 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-navy-700 dark:bg-navy-950 dark:text-navy-300 dark:hover:bg-navy-800 dark:hover:text-white"
              title="Print Terms"
              aria-label="Print or Save Terms of Service as PDF"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Sticky Table of Contents (Desktop) */}
          <aside className="hidden lg:col-span-4 lg:block print:hidden">
            <div className="sticky top-24 rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                  <FileText className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                  <span>Agreement Sections</span>
                </h3>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-navy-600 transition-colors hover:text-brand-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-navy-400 dark:hover:text-brand-400"
                  title="Print or Save PDF"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print</span>
                </button>
              </div>

              <nav className="mt-4 flex flex-col space-y-1 text-xs" aria-label="Terms of Service Sections">
                {TERMS_SECTIONS.map((section) => {
                  const isActive = activeSection === section.id;
                  return (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(section.id);
                        if (typeof window !== "undefined") {
                          window.history.pushState(null, "", `#${section.id}`);
                        }
                      }}
                      className={cn(
                        "flex min-h-11 items-center rounded-xl px-3.5 py-2.5 font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500",
                        isActive
                          ? "bg-brand-50 font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                          : "text-navy-600 hover:bg-navy-50 hover:text-navy-900 dark:text-navy-400 dark:hover:bg-navy-800/60 dark:hover:text-white"
                      )}
                    >
                      {section.title}
                    </a>
                  );
                })}
              </nav>

              {/* Legal Desk Box */}
              <div className="mt-6 rounded-xl border border-navy-800/8 bg-cream/70 p-4 dark:border-navy-800 dark:bg-navy-950">
                <p className="text-xs font-bold text-navy-800 dark:text-navy-200">
                  Legal & Compliance Department
                </p>
                <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                  For formal subpoenas, notices, and contract inquiries:
                </p>
                <a
                  href="mailto:legal@task4cash.ng"
                  className="mt-2 inline-flex min-h-11 items-center gap-2 font-mono text-xs font-bold text-brand-600 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>legal@task4cash.ng</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Right Column: Full Legal Terms Text */}
          <article className="space-y-12 lg:col-span-8 print:space-y-8">
            {/* Section 1 */}
            <section id="acceptance" className="scroll-mt-24">
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                1. Acceptance of Terms & Eligibility
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  These Terms of Service (&ldquo;<strong>Terms</strong>&rdquo;,
                  &ldquo;<strong>Agreement</strong>&rdquo;) constitute a legally
                  binding contract between you (&ldquo;<strong>User</strong>&rdquo;,
                  &ldquo;<strong>Client</strong>&rdquo;, or &ldquo;<strong>Tasker</strong>&rdquo;)
                  and <strong>Task 4 Cash Marketplace Ltd</strong> (&ldquo;<strong>Task 4 Cash</strong>&rdquo;,
                  &ldquo;<strong>we</strong>&rdquo;, &ldquo;<strong>us</strong>&rdquo;, or
                  &ldquo;<strong>our</strong>&rdquo;), a company duly incorporated under the laws
                  of the Federal Republic of Nigeria.
                </p>
                <p>
                  By creating an account, browsing tasks, submitting quotes, or using any feature
                  on <strong>task4cash.ng</strong> or associated APIs, you confirm that:
                </p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    You are at least <strong>18 years of age</strong> and legally capable of
                    entering into binding contracts under Nigerian law.
                  </li>
                  <li>
                    You possess the legal authority and valid identification required to engage
                    in commercial trade in Lagos State.
                  </li>
                  <li>
                    You agree to comply unconditionally with all provisions set forth in this
                    Agreement, our Privacy Policy, and community safety guidelines.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 2 */}
            <section
              id="definitions"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                2. Definitions & Marketplace Roles
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>Throughout these Terms, key definitions apply:</p>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong className="text-navy-950 dark:text-white print:text-black">
                      Client:
                    </strong>{" "}
                    An individual or corporate entity that posts a task requirement and funds
                    the associated escrow vault.
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong className="text-navy-950 dark:text-white print:text-black">
                      Tasker (Service Provider):
                    </strong>{" "}
                    An independent trade professional or worker who registers, verifies their
                    identity, and provides labor or services for remuneration.
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong className="text-navy-950 dark:text-white print:text-black">
                      Escrow Vault:
                    </strong>{" "}
                    The automated financial clearing mechanism wherein task funds are securely
                    held in trust pending Client inspection and digital release authorization.
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong className="text-navy-950 dark:text-white print:text-black">
                      Milestone Release Code:
                    </strong>{" "}
                    A one-time digital token generated upon escrow funding, provided to the Client
                    to authorize final payment disbursement to the tasker.
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section
              id="account-kyc"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                3. Account Creation & NIN/BVN Screening
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  To preserve trust and physical safety across Lagos neighborhoods, Task 4 Cash
                  enforces strict verification protocols:
                </p>
                <ul className="list-disc space-y-2.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Accurate Information:</strong> Users must provide true, current, and
                    complete legal names, active Nigerian mobile numbers (+234), and accurate
                    residential/business LGAs.
                  </li>
                  <li>
                    <strong>Tasker Verification (KYC):</strong> Prior to accepting jobs or receiving
                    payouts, taskers must submit their National Identification Number (NIN),
                    verify their Bank Verification Number (BVN) name matching, and complete
                    biometric liveness checks.
                  </li>
                  <li>
                    <strong>Account Security:</strong> You are responsible for safeguarding your
                    login credentials. You must notify Task 4 Cash immediately at{" "}
                    <code className="rounded-md bg-navy-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">
                      safety@task4cash.ng
                    </code>{" "}
                    if you suspect unauthorized account access.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 4 */}
            <section
              id="escrow-vault"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                4. Escrow Vault & Financial Integrity
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Task 4 Cash operates an immutable double-entry financial ledger calculated in
                  minor currency units (Nigerian Kobo).
                </p>
                <div className="rounded-2xl border border-brand-500/20 bg-brand-50/50 p-5 dark:border-brand-400/20 dark:bg-brand-950/20 print:border-black">
                  <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-brand-900 dark:text-brand-300 print:text-black">
                    <Lock className="h-4 w-4 text-brand-600 dark:text-brand-400 print:text-black" aria-hidden="true" />
                    <span>The Escrow Vault Guarantee</span>
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                    When a Client accepts a task quote, the total agreed task budget is locked
                    inside the Escrow Vault before the tasker arrives. The funds are held in trust
                    and will <strong>NOT</strong> be released until the Client formally authorizes
                    release via in-app confirmation or supplies the verified milestone release code.
                  </p>
                </div>
                <p className="text-xs sm:text-sm">
                  Taskers are strictly advised not to commence physical travel or purchase materials
                  until the platform displays the verified &ldquo;<strong>Escrow Vault Funded</strong>&rdquo;
                  indicator on the task workspace.
                </p>
              </div>
            </section>

            {/* Section 5 */}
            <section
              id="fees-settlements"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                5. Platform Fees & Payout Schedules
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>Our fee structure is transparent with zero hidden deductions:</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <span className="font-heading text-xs font-bold text-brand-600 dark:text-brand-400 print:text-black">
                      Client Protection Fee
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      A modest 5% escrow protection and dispute insurance fee is calculated at
                      checkout to cover transaction processing and guarantee reserves.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <span className="font-heading text-xs font-bold text-gold-600 dark:text-gold-400 print:text-black">
                      Tasker Commission (10–15%)
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Deducted automatically from gross task payouts upon completion. Taskers
                      retain 85% to 90% of their earnings based on their loyalty tier.
                    </p>
                  </div>
                </div>
                <p className="text-xs sm:text-sm">
                  <strong>Payout Velocity:</strong> As soon as the Client authorizes release, net
                  funds are immediately transferred to the tasker’s registered Nigerian commercial
                  bank account via automated NIBSS/interbank channels (under 5 minutes settlement).
                </p>
              </div>
            </section>

            {/* Section 6 */}
            <section
              id="task-fulfillment"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                6. Task Posting, Quotes & Inspection
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>During the lifecycle of a task on Task 4 Cash:</p>
                <ul className="list-disc space-y-2.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Scope Accuracy:</strong> Clients must describe task requirements
                    accurately, including location specifics (e.g. floor number, generator model,
                    plumbing pipe access).
                  </li>
                  <li>
                    <strong>Trade Standards:</strong> Taskers represent that they possess the
                    skills, tools, and equipment necessary to complete the agreed work in a
                    professional and workmanlike manner.
                  </li>
                  <li>
                    <strong>Inspection Obligation:</strong> Clients agree to promptly inspect
                    completed work upon the tasker marking the job as complete. If work is
                    satisfactory, release must be authorized within 24 hours.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section
              id="anti-circumvention"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                7. Anti-Circumvention & Off-Platform Ban
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <div className="rounded-2xl border border-red-500/20 bg-red-50/50 p-5 dark:border-red-400/20 dark:bg-red-950/20 print:border-black">
                  <h3 className="flex items-center gap-2 font-heading text-sm font-bold text-red-700 dark:text-red-400 print:text-black">
                    <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Strict Anti-Circumvention Policy</span>
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-navy-800 dark:text-navy-200 print:text-black">
                    Users connected through Task 4 Cash agree to transact exclusively through the
                    platform. Requesting, offering, or accepting direct cash, bank transfers, or
                    payment outside the Escrow Vault constitutes a material breach of this
                    Agreement.
                  </p>
                </div>
                <p className="text-xs sm:text-sm">
                  Off-platform transactions immediately void all dispute rights, escrow
                  protections, and safety guarantees. Users found soliciting off-platform
                  arrangements will face permanent account termination and forfeiture of pending
                  loyalty benefits.
                </p>
              </div>
            </section>

            {/* Section 8 */}
            <section
              id="cancellations-disputes"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                8. Cancellations, Refunds & Disputes
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>Our cancellation and dispute procedures are structured for maximum fairness:</p>
                <ul className="list-disc space-y-2.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Pre-Commencement Cancellation:</strong> Clients may cancel tasks at any
                    time prior to tasker dispatch for a 100% immediate escrow refund.
                  </li>
                  <li>
                    <strong>Dispute Flagging:</strong> If work is incomplete, defective, or not in
                    accordance with agreed specifications, the Client must click &ldquo;<strong>Raise Dispute</strong>&rdquo;
                    before funds are released. This automatically freezes the escrow balance.
                  </li>
                  <li>
                    <strong>Lagos Resolution Desk SLA:</strong> Our dispute arbitration team reviews
                    photo evidence, chat history, and milestone logs to issue an equitable
                    determination or refund within <strong>24 to 48 hours</strong>. The decision
                    of the Resolution Desk is final and binding on the platform.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 9 */}
            <section
              id="prohibited-activities"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                9. Prohibited Services & Conduct
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>The following task categories and activities are strictly prohibited:</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                    <span className="text-xs leading-relaxed">
                      Any illegal activity, contraband transport, or unauthorized security
                      enforcement.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                    <span className="text-xs leading-relaxed">
                      Academic impersonation, test forgery, or financial fraud services.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                    <span className="text-xs leading-relaxed">
                      High-voltage utility tampering without authorized DISCO clearance.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
                    <span className="text-xs leading-relaxed">
                      Harassment, discrimination, abusive behavior, or physical threats.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 10 */}
            <section
              id="liability-indemnity"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                10. Warranties & Limitation of Liability
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Task 4 Cash provides a technology communications and escrow platform connecting
                  independent parties. Taskers operate as independent contractors and are not
                  employees, agents, or joint venturers of Task 4 Cash.
                </p>
                <p className="text-xs sm:text-sm">
                  To the maximum extent permitted by Nigerian law, Task 4 Cash shall not be
                  liable for indirect, incidental, punitive, or consequential damages arising from
                  on-site service delivery, property damage, or delays caused by third-party
                  logistics or Lagos traffic conditions. Our total aggregate liability for any
                  direct claim shall not exceed the escrow service fees paid on the specific task
                  in question.
                </p>
              </div>
            </section>

            {/* Section 11 */}
            <section
              id="intellectual-property"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                11. Intellectual Property & Content
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  All logos, trademarks, software code, and interface designs on Task 4 Cash are
                  the exclusive intellectual property of Task 4 Cash Marketplace Ltd. Users
                  retain ownership of work photos and profile media uploaded to the platform, but
                  grant Task 4 Cash a royalty-free license to display such materials for marketing
                  and trade verification purposes.
                </p>
              </div>
            </section>

            {/* Section 12 */}
            <section
              id="governing-law"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                12. Governing Law & Dispute Jurisdiction
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  These Terms shall be governed by, construed, and enforced exclusively in
                  accordance with the laws of the <strong>Federal Republic of Nigeria</strong>.
                </p>
                <p className="text-xs sm:text-sm">
                  Any legal dispute that cannot be amicably resolved through our internal
                  Resolution Desk within 30 days shall be submitted to binding commercial
                  mediation at the <strong>Lagos Multi-Door Courthouse (LMDC)</strong> or the
                  Lagos Court of Arbitration (LCA).
                </p>
              </div>
            </section>

            {/* Section 13 */}
            <section
              id="legal-contact"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                13. Legal Notices & Contact Desk
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  For formal legal correspondence, regulatory notices, or contract inquiries,
                  contact our legal desk:
                </p>

                <div className="rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900 print:border-black">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-heading text-base font-bold text-navy-950 dark:text-white print:text-black">
                        Task 4 Cash Marketplace Ltd — Legal & Compliance
                      </p>
                      <p className="mt-1 text-xs text-navy-600 dark:text-navy-400 print:text-black">
                        Corporate Operations Hub • Victoria Island / Lekki Corridor, Lagos, Nigeria
                      </p>
                      <p className="mt-2 font-mono text-xs font-bold text-brand-600 dark:text-brand-400 print:text-black">
                        Email: legal@task4cash.ng / compliance@task4cash.ng
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 print:hidden">
                      <Link
                        href="/contact"
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-navy-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-600 dark:hover:bg-brand-700"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>Contact Support</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </article>
        </div>
      </section>

      {/* Back to Top Floating Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-24 right-5 z-40 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-navy-900 text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 sm:bottom-8 sm:right-8 dark:bg-brand-600 print:hidden"
          aria-label="Scroll back to top of Terms of Service"
          title="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}