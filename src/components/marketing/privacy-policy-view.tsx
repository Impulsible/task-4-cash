"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  FileText,
  UserCheck,
  EyeOff,
  Mail,
  Scale,
  CheckCircle2,
  Printer,
  ChevronDown,
  ArrowUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "overview", title: "1. Overview & Regulatory Scope" },
  { id: "data-controller", title: "2. Data Controller Information" },
  { id: "data-we-collect", title: "3. Information We Collect" },
  { id: "legal-basis", title: "4. Legal Bases for Processing" },
  { id: "how-we-use-data", title: "5. How We Use Your Information" },
  { id: "sharing-disclosures", title: "6. Sharing & Third-Party Disclosures" },
  { id: "escrow-financial", title: "7. Financial Data & Escrow Ledger" },
  { id: "retention", title: "8. Data Retention & Deletion" },
  { id: "your-rights", title: "9. Your NDPA Data Subject Rights" },
  { id: "security-measures", title: "10. Security Safeguards & Encryption" },
  { id: "dpo-contact", title: "11. Contact the Data Protection Officer" },
];

export function PrivacyPolicyView() {
  const [activeSection, setActiveSection] = React.useState("overview");
  const [showScrollTop, setShowScrollTop] = React.useState(false);

  // Modern, high-performance scroll spy via IntersectionObserver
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

    SECTIONS.forEach(({ id }) => {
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
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px] print:hidden" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-bold text-brand-300 print:border-black print:text-black">
            <ShieldCheck className="h-4 w-4 text-brand-400 print:text-black" />
            <span>NDPA 2023 Compliant Privacy Framework</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl print:text-3xl">
            Privacy Policy
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg print:text-black">
            How Task 4 Cash protects your personal identity, payment data, and
            transaction records across Lagos, Nigeria.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-navy-300 print:text-black">
            <span>
              <strong>Effective Date:</strong> January 1, 2025
            </span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <span>
              <strong>Version:</strong> 2.4 (Lagos, Nigeria)
            </span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <span>
              <strong>Governing Law:</strong> Nigeria Data Protection Act (NDPA 2023)
            </span>
          </div>
        </div>
      </section>

      {/* 2. Key Privacy Guarantees */}
      <section className="border-b border-navy-800/8 bg-white py-8 dark:border-navy-800 dark:bg-navy-900/50 print:py-4">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  Zero Data Selling
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  We never sell, rent, or monetize your personal information to
                  third-party advertisers.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-600 dark:text-gold-400 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  NIN / BVN Protection
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  Verification numbers are encrypted and authenticated solely via
                  licensed regulatory identity APIs.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  Card-Free Vaulting
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  Payment card credentials (PAN/CVV) are handled directly via PCI-DSS
                  Tier 1 gateways; never stored on our servers.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/10 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
              <Scale className="mt-0.5 h-5 w-5 shrink-0 text-navy-700 dark:text-navy-300 print:text-black" />
              <div>
                <h2 className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                  Full NDPA Rights
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                  Access, rectify, or request deletion of your records via our
                  designated Data Protection Officer.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Main Policy Document Layout */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Mobile Jump-to-Section Navigation (< lg screens) */}
        <div className="sticky top-16 z-20 mb-8 rounded-2xl border border-navy-800/10 bg-white/95 p-3.5 shadow-xs backdrop-blur-sm lg:hidden dark:border-navy-800 dark:bg-navy-900/95 print:hidden">
          <div className="flex items-center gap-2">
            <label htmlFor="mobile-section-nav" className="sr-only">
              Jump to policy section
            </label>
            <div className="relative flex-1">
              <select
                id="mobile-section-nav"
                value={activeSection}
                onChange={(e) => scrollToSection(e.target.value)}
                className="min-h-11 w-full appearance-none rounded-xl border border-navy-800/15 bg-cream/40 px-3.5 py-2.5 pr-10 text-xs font-semibold text-navy-950 focus:border-brand-500 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
              >
                {SECTIONS.map((section) => (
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
              title="Print Policy"
              aria-label="Print or Save Privacy Policy as PDF"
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
                  <span>Document Contents</span>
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

              <nav className="mt-4 flex flex-col space-y-1 text-xs" aria-label="Privacy Policy Sections">
                {SECTIONS.map((section) => {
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

              {/* DPO Desk Card */}
              <div className="mt-6 rounded-xl border border-navy-800/8 bg-cream/70 p-4 dark:border-navy-800 dark:bg-navy-950">
                <p className="text-xs font-bold text-navy-800 dark:text-navy-200">
                  Data Protection Officer (DPO)
                </p>
                <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                  Direct privacy inquiries & erasure requests:
                </p>
                <a
                  href="mailto:privacy@task4cash.ng"
                  className="mt-2 inline-flex min-h-11 items-center gap-2 font-mono text-xs font-bold text-brand-600 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-400"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>privacy@task4cash.ng</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Right Column: Full Legal Policy Text */}
          <article className="space-y-12 lg:col-span-8 print:space-y-8">
            {/* Section 1 */}
            <section id="overview" className="scroll-mt-24">
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                1. Overview & Regulatory Scope
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Task 4 Cash operates an escrow-protected, on-demand marketplace connecting
                  Clients seeking domestic, commercial, and professional services with screened,
                  verified taskers across Lagos, Nigeria.
                </p>
                <p>
                  We are committed to maintaining the confidentiality, integrity, and security
                  of personal information collected through our website (<strong>task4cash.ng</strong>),
                  mobile interfaces, APIs, and communication services. This Privacy Policy outlines
                  our data governance framework pursuant to the{" "}
                  <strong>Nigeria Data Protection Act (NDPA 2023)</strong> and guidelines issued
                  by the <strong>Nigeria Data Protection Commission (NDPC)</strong>.
                </p>
                <p>
                  By creating an account, posting a task, submitting a quote, or engaging with
                  our platform, you acknowledge the collection and processing of your personal
                  information as set forth in this policy.
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section
              id="data-controller"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                2. Data Controller Information
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  The data controller responsible for personal information processed under this
                  policy is:
                </p>
                <div className="rounded-xl border border-navy-800/10 bg-white p-5 text-xs text-navy-800 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-200 print:border-black">
                  <p className="text-sm font-bold text-navy-950 dark:text-white print:text-black">
                    Task 4 Cash Marketplace Ltd
                  </p>
                  <p className="mt-1">
                    Lagos Operations Hub, Victoria Island / Lekki Corridor, Lagos, Nigeria
                  </p>
                  <p className="mt-0.5">
                    Corporate Affairs Commission (CAC) Registered Entity
                  </p>
                  <p className="mt-2">
                    Designated DPO Email:{" "}
                    <a
                      href="mailto:privacy@task4cash.ng"
                      className="font-mono font-semibold text-brand-600 underline hover:text-brand-700 dark:text-brand-400"
                    >
                      privacy@task4cash.ng
                    </a>
                  </p>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section
              id="data-we-collect"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                3. Information We Collect
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  We collect information necessary to authenticate users, facilitate escrow
                  transactions, maintain safety on-site, and comply with statutory
                  anti-money laundering (AML) and know-your-customer (KYC) requirements:
                </p>

                <div className="space-y-3">
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white print:text-black">
                      A. Account & Contact Information
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Full legal name, email address, Nigerian mobile phone number (+234),
                      residential/business LGA, profile photography, and role selection (Client
                      or Verified Tasker).
                    </p>
                  </div>

                  <div className="rounded-xl border border-navy-800/10 bg-white p-4.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white print:text-black">
                      B. Identity & Verification Data (Taskers)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      National Identification Number (NIN), Bank Verification Number (BVN)
                      name-matching records, government-issued photo identity cards (NIN slip,
                      Driver’s License, International Passport, or Voter’s Card), live biometric
                      liveness selfies, and vocational trade certificates.
                    </p>
                  </div>

                  <div className="rounded-xl border border-navy-800/10 bg-white p-4.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white print:text-black">
                      C. Task, Location & Operational Data
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Task descriptions, budgets in Naira, scheduled completion times, Lagos
                      district coordinates, on-site check-in GPS timestamps, photo attachments
                      of work requirements, and in-app Client/tasker message logs.
                    </p>
                  </div>

                  <div className="rounded-xl border border-navy-800/10 bg-white p-4.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white print:text-black">
                      D. Financial & Settlement Data
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Nigerian Uniform Bank Account Number (NUBAN) details, bank name, payment
                      reference hashes, escrow deposit timestamps, disbursement ledger entries,
                      and milestone release authorization logs.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4 */}
            <section
              id="legal-basis"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                4. Legal Bases for Processing
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Under Section 25 of the <strong>Nigeria Data Protection Act 2023</strong>, we
                  process personal data under the following lawful bases:
                </p>
                <ul className="list-disc space-y-2.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Contract Performance:</strong> To create your account, match tasks
                    with verified taskers, lock escrow deposits, and settle completed jobs.
                  </li>
                  <li>
                    <strong>Legal & Regulatory Obligation:</strong> To satisfy Central Bank of
                    Nigeria (CBN) AML/CFT rules, statutory tax reporting, and NDPC compliance.
                  </li>
                  <li>
                    <strong>Legitimate Interests:</strong> To detect fraud, prevent off-platform
                    circumvention scams, preserve marketplace trust, and resolve on-site trade
                    disputes.
                  </li>
                  <li>
                    <strong>Explicit Consent:</strong> For biometric liveness screening and
                    optional marketing communications (which can be withdrawn at any time).
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 5 */}
            <section
              id="how-we-use-data"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                5. How We Use Your Information
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Your data is utilized strictly for the following operational workflows:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
                    <span className="text-xs leading-relaxed">
                      Authenticating user access and securing accounts against unauthorized
                      takeovers.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
                    <span className="text-xs leading-relaxed">
                      Locking task funds in the Escrow Vault and releasing verified payouts to
                      tasker bank accounts.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
                    <span className="text-xs leading-relaxed">
                      Screening tasker credentials with federal identity databases (NIMC / NIBSS).
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-navy-800/10 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400 print:text-black" />
                    <span className="text-xs leading-relaxed">
                      Investigating disputed tasks and delivering evidence-backed resolution
                      outcomes.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 6 */}
            <section
              id="sharing-disclosures"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                6. Sharing & Third-Party Disclosures
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  We share your data only with trusted, bound service partners essential to
                  platform execution:
                </p>
                <ul className="space-y-3 text-xs sm:text-sm">
                  <li className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong>Other Marketplace Users:</strong> When a task offer is accepted, the
                    assigned tasker and Client receive each other’s verified first name, phone
                    contact, and task location address.
                  </li>
                  <li className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong>Licensed Payment Gateways:</strong> Payment processors (e.g., Paystack,
                    Flutterwave, Monnify, NIBSS) for card tokenization, direct bank debits, and
                    automated commercial payouts.
                  </li>
                  <li className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong>Identity Verification Partners:</strong> Licensed identity verification
                    providers to validate NIN, BVN name matching, and biometric liveness.
                  </li>
                  <li className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <strong>Law Enforcement & Regulatory Authorities:</strong> When legally
                    compelled by court subpoenas, NDPC enforcement orders, or Nigerian law
                    enforcement agencies investigating financial fraud or violent crime.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section
              id="escrow-financial"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                7. Financial Data & Escrow Ledger
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Financial integrity is fundamental to Task 4 Cash. All transactions are recorded
                  in an <strong>immutable double-entry ledger</strong> stored in minor currency
                  units (Nigerian Kobo).
                </p>
                <div className="rounded-xl border border-brand-500/20 bg-brand-50/50 p-4.5 dark:border-brand-400/20 dark:bg-brand-950/20 print:border-black">
                  <h3 className="flex items-center gap-2 font-heading text-xs font-bold text-brand-800 dark:text-brand-300 print:text-black">
                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Payment Card Security (PCI-DSS Compliance)</span>
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                    Task 4 Cash does <strong>NOT</strong> capture, store, or process raw 16-digit
                    debit card numbers, expiration dates, or 3-digit CVV codes on our application
                    servers. All card submissions are securely tokenized directly through
                    CBN-licensed, PCI-DSS Level 1 compliant payment infrastructures.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 8 */}
            <section
              id="retention"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                8. Data Retention & Deletion
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  We retain personal information only for as long as necessary to fulfill
                  marketplace operations and statutory regulatory mandates:
                </p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Active Account Data:</strong> Retained for the lifetime of your account
                    until an account closure request is officially processed.
                  </li>
                  <li>
                    <strong>Financial & Ledger Records:</strong> Retained for a statutory minimum of{" "}
                    <strong>6 to 7 years</strong> following transaction completion in accordance
                    with Nigerian accounting standards and Money Laundering (Prevention and
                    Prohibition) Acts.
                  </li>
                  <li>
                    <strong>Dispute Records & In-App Communications:</strong> Retained for 3 years
                    after case closure to prevent recidivist fraudulent claims.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 9 */}
            <section
              id="your-rights"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                9. Your NDPA Data Subject Rights
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  As a data subject under the NDPA 2023, you are entitled to exercise the
                  following legal rights:
                </p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                      Right of Access & Portability
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Request a complete copy of your personal data and transaction history in
                      machine-readable JSON format.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                      Right to Rectification
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Correct inaccurate profile details, updated phone numbers, or revised trade
                      certifications.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                      Right to Erasure (To Be Forgotten)
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      Request deletion of non-statutory records when there are no ongoing active
                      escrow tasks or open disputes.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/10 bg-white p-4 dark:border-navy-800 dark:bg-navy-900 print:border-black">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white print:text-black">
                      Right to Lodge a Complaint
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600 dark:text-navy-400 print:text-black">
                      File a complaint directly with the Nigeria Data Protection Commission (NDPC)
                      if you believe your rights have been infringed.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 10 */}
            <section
              id="security-measures"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                10. Security Safeguards & Encryption
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  Task 4 Cash enforces bank-grade technical and organizational safeguards:
                </p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Transit Encryption:</strong> All client-to-server network traffic is
                    encrypted using modern Transport Layer Security (TLS 1.3 / HTTPS).
                  </li>
                  <li>
                    <strong>At-Rest Encryption:</strong> Database stores, identity records, and
                    verification files are encrypted using AES-256 standard algorithms.
                  </li>
                  <li>
                    <strong>Password Security:</strong> Passwords are cryptographic hashes produced
                    using Scrypt with individual salt factors; raw passwords are never logged.
                  </li>
                  <li>
                    <strong>Access Controls:</strong> Strict Role-Based Access Control (RBAC)
                    ensures only authorized compliance personnel access sensitive records.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 11 */}
            <section
              id="dpo-contact"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800 print:pt-4"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white print:text-xl">
                11. Contact the Data Protection Officer
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-navy-700 dark:text-navy-300 print:text-black">
                <p>
                  For all data privacy inquiries, subject access requests, or regulatory questions,
                  reach our designated Data Protection Officer:
                </p>

                <div className="rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900 print:border-black">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-heading text-base font-bold text-navy-950 dark:text-white print:text-black">
                        Office of the Data Protection Officer (DPO)
                      </p>
                      <p className="mt-1 text-xs text-navy-600 dark:text-navy-400 print:text-black">
                        Task 4 Cash Marketplace Ltd • Lagos, Nigeria
                      </p>
                      <p className="mt-2 font-mono text-xs font-bold text-brand-600 dark:text-brand-400 print:text-black">
                        Email: privacy@task4cash.ng / dpo@task4cash.ng
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 print:hidden">
                      <Link
                        href="/contact"
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-navy-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-brand-600 dark:hover:bg-brand-700"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>Contact Support Desk</span>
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
          aria-label="Scroll back to top of Privacy Policy"
          title="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}