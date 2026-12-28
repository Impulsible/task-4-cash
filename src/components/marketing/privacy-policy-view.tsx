/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  FileText,
  UserCheck,
  EyeOff,
  Database,
  RefreshCw,
  Mail,
  Scale,
  CheckCircle2,
  AlertCircle,
  Building2,
  ExternalLink,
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

  React.useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;
      for (const section of SECTIONS) {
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
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#087F5B_1px,transparent_1px)] bg-size-[24px_24px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-bold text-brand-300">
            <ShieldCheck className="h-4 w-4 text-brand-400" />
            <span>NDPA 2023 Compliant Privacy Framework</span>
          </div>

          <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-navy-200 sm:text-lg">
            How Task 4 Cash protects your personal identity, payment data, and
            transaction records across Lagos.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-navy-300">
            <span>
              <strong>Effective Date:</strong> January 1, 2025
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              <strong>Version:</strong> 2.4 (Lagos, Nigeria)
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              <strong>Governing Law:</strong> Nigeria Data Protection Act (NDPA
              2023)
            </span>
          </div>
        </div>
      </section>

      {/* 2. Key Privacy Guarantees */}
      <section className="border-b border-navy-800/8 bg-white py-8 dark:border-navy-800 dark:bg-navy-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  Zero Data Selling
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  We never sell, rent, or monetize your personal information to
                  third-party advertisers.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-600 dark:text-gold-400" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  NIN / BVN Protection
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  Verification numbers are encrypted and verified solely via
                  licensed regulatory identity APIs.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  Card-Free Vaulting
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  Payment card numbers (PAN/CVV) are processed directly via
                  PCI-DSS Tier 1 gateways; never stored on our servers.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-navy-800/5 bg-cream/40 p-4 dark:border-navy-800 dark:bg-navy-900">
              <Scale className="mt-0.5 h-5 w-5 shrink-0 text-navy-700 dark:text-navy-300" />
              <div>
                <h4 className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                  Full NDPA Rights
                </h4>
                <p className="mt-0.5 text-[11px] text-navy-600 dark:text-navy-400">
                  Access, rectify, or request deletion of your records via our
                  Data Protection Officer.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Main Policy Document Layout */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column: Sticky Table of Contents */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <h3 className="flex items-center gap-2 font-heading text-xs font-extrabold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                <FileText className="h-4 w-4 text-brand-600" />
                <span>Document Contents</span>
              </h3>

              <nav className="mt-4 flex flex-col space-y-1 text-xs">
                {SECTIONS.map((section) => {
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

              {/* DPO Desk Card */}
              <div className="mt-6 rounded-xl border border-navy-800/8 bg-cream/70 p-4 dark:border-navy-800 dark:bg-navy-950">
                <p className="text-[11px] font-bold text-navy-800 dark:text-navy-200">
                  Data Protection Officer (DPO)
                </p>
                <p className="mt-1 text-[11px] text-navy-500 dark:text-navy-400">
                  Direct privacy inquiries & erasure requests:
                </p>
                <a
                  href="mailto:privacy@task4cash.ng"
                  className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-brand-600 hover:underline dark:text-brand-400"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>privacy@task4cash.ng</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Right Column: Full Legal Policy Text */}
          <article className="space-y-12 lg:col-span-8">
            {/* Section 1 */}
            <section id="overview" className="scroll-mt-24">
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                1. Overview & Regulatory Scope
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Task 4 Cash operates an escrow-protected, on-demand
                  marketplace connecting Clients seeking domestic, commercial,
                  and professional services with screened, verified taskers in
                  Lagos, Nigeria.
                </p>
                <p>
                  We are committed to maintaining the confidentiality,
                  integrity, and security of personal information collected
                  through our website (<strong>task4cash.ng</strong>), mobile
                  interfaces, APIs, and communication services. This Privacy
                  Policy outlines our data governance framework pursuant to the{" "}
                  <strong>Nigeria Data Protection Act (NDPA 2023)</strong> and
                  guidelines issued by the{" "}
                  <strong>Nigeria Data Protection Commission (NDPC)</strong>.
                </p>
                <p>
                  By creating an account, posting a task, submitting a quote, or
                  engaging with our platform, you acknowledge the collection and
                  processing of your personal information as set forth in this
                  policy.
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section
              id="data-controller"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                2. Data Controller Information
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  The data controller responsible for personal information
                  processed under this policy is:
                </p>
                <div className="rounded-xl border border-navy-800/10 bg-white p-4.5 text-xs text-navy-800 dark:border-navy-800 dark:bg-navy-900 dark:text-navy-200">
                  <p className="font-bold text-navy-950 dark:text-white">
                    Task 4 Cash Marketplace Ltd
                  </p>
                  <p className="mt-0.5">
                    Lagos Operations Hub, Victoria Island / Lekki Corridor,
                    Lagos, Nigeria
                  </p>
                  <p className="mt-0.5">
                    Corporate Affairs Commission (CAC) Registered Entity
                  </p>
                  <p className="mt-0.5">
                    Designated DPO Email:{" "}
                    <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                      privacy@task4cash.ng
                    </span>
                  </p>
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section
              id="data-we-collect"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                3. Information We Collect
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  We collect information necessary to authenticate users,
                  facilitate escrow transactions, maintain safety on-site, and
                  comply with statutory anti-money laundering (AML) and
                  know-your-Client (KYC) requirements:
                </p>

                <div className="space-y-3">
                  <div className="rounded-xl border border-navy-800/5 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white">
                      A. Account & Contact Information
                    </h3>
                    <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                      Full legal name, email address, Nigerian mobile phone
                      number (+234), residential/business LGA, profile
                      photography, and role selection (Client or Verified
                      Tasker).
                    </p>
                  </div>

                  <div className="rounded-xl border border-navy-800/5 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white">
                      B. Identity & Verification Data (Taskers)
                    </h3>
                    <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                      National Identification Number (NIN), Bank Verification
                      Number (BVN) name-matching records, government-issued
                      photo identity cards (NIN slip, Driver’s License,
                      International Passport, or Voter’s Card), live biometric
                      liveness selfies, and vocational trade certificates.
                    </p>
                  </div>

                  <div className="rounded-xl border border-navy-800/5 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white">
                      C. Task, Location & Operational Data
                    </h3>
                    <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                      Task descriptions, budgets in Naira, scheduled completion
                      times, Lagos district coordinates, on-site check-in GPS
                      timestamps, photo attachments of work requirements, and
                      in-app Client/tasker message logs.
                    </p>
                  </div>

                  <div className="rounded-xl border border-navy-800/5 bg-white p-4 dark:border-navy-800 dark:bg-navy-900">
                    <h3 className="font-heading font-bold text-navy-950 dark:text-white">
                      D. Financial & Settlement Data
                    </h3>
                    <p className="mt-1 text-xs text-navy-600 dark:text-navy-400">
                      Nigerian Uniform Bank Account Number (NUBAN) details, bank
                      name, payment reference hashes, escrow deposit timestamps,
                      disbursement ledger entries, and milestone release
                      authorization logs.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4 */}
            <section
              id="legal-basis"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                4. Legal Bases for Processing
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Under Section 25 of the{" "}
                  <strong>Nigeria Data Protection Act 2023</strong>, we process
                  personal data under the following lawful bases:
                </p>
                <ul className="list-disc space-y-2 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Contract Performance:</strong> To create your
                    account, match tasks with trade taskers, lock escrow
                    deposits, and settle completed jobs.
                  </li>
                  <li>
                    <strong>Legal & Regulatory Obligation:</strong> To satisfy
                    Central Bank of Nigeria (CBN) AML/CFT rules, tax reporting,
                    and NDPC compliance.
                  </li>
                  <li>
                    <strong>Legitimate Interests:</strong> To detect fraud,
                    prevent off-platform scams, preserve marketplace trust, and
                    resolve on-site trade disputes.
                  </li>
                  <li>
                    <strong>Explicit Consent:</strong> For biometric liveness
                    screening and non-essential marketing notifications (which
                    can be withdrawn at any time).
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 5 */}
            <section
              id="how-we-use-data"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                5. How We Use Your Information
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Your data is used strictly for the following operational
                  workflows:
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span className="text-xs">
                      Authenticating user access and securing accounts against
                      unauthorized takeovers.
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span className="text-xs">
                      Locking task funds in the Escrow Vault and releasing
                      payouts to tasker bank accounts.
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span className="text-xs">
                      Screening tasker credentials with federal identity
                      databases (NIMC / NIBSS).
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span className="text-xs">
                      Investigating disputed tasks and providing evidence-backed
                      resolution outcomes.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 6 */}
            <section
              id="sharing-disclosures"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                6. Sharing & Third-Party Disclosures
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  We share your data only with trusted, bound service partners
                  essential to service execution:
                </p>
                <ul className="space-y-2.5 text-xs sm:text-sm">
                  <li className="rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <strong>Other Marketplace Users:</strong> When a task offer
                    is accepted, the assigned tasker and Client receive each
                    other’s verified first name, phone contact, and task
                    location address.
                  </li>
                  <li className="rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <strong>Licensed Payment Gateways:</strong> Payment
                    processors (e.g., Paystack, Flutterwave, Monnify, NIBSS) for
                    card tokenization, direct bank debits, and automated
                    commercial payouts.
                  </li>
                  <li className="rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <strong>Identity Verification Partners:</strong> Licensed
                    identity verification providers to validate NIN, BVN name
                    matching, and biometric liveness.
                  </li>
                  <li className="rounded-lg border border-navy-800/5 bg-white p-3 dark:border-navy-800 dark:bg-navy-900">
                    <strong>Law Enforcement & Regulatory Authorities:</strong>{" "}
                    When legally compelled by court subpoenas, NDPC orders, or
                    Nigerian law enforcement agencies investigating violent
                    crime or financial fraud.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section
              id="escrow-financial"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                7. Financial Data & Escrow Ledger
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Financial integrity is fundamental to Task 4 Cash. All
                  transactions are recorded in an{" "}
                  <strong>immutable double-entry ledger</strong> stored in minor
                  currency units (Nigerian Kobo).
                </p>
                <div className="rounded-xl border border-brand-500/20 bg-brand-50/50 p-4 dark:border-brand-400/20 dark:bg-brand-950/20">
                  <h4 className="flex items-center gap-2 font-heading text-xs font-bold text-brand-800 dark:text-brand-300">
                    <Lock className="h-4 w-4" />
                    <span>Payment Card Security (PCI-DSS Compliance)</span>
                  </h4>
                  <p className="mt-1 text-xs text-navy-700 dark:text-navy-300">
                    Task 4 Cash does <strong>NOT</strong> capture, store, or
                    process raw 16-digit debit card numbers, expiration dates,
                    or 3-digit CVV codes on our application servers. All card
                    submissions are securely tokenized directly through
                    CBN-licensed, PCI-DSS Level 1 compliant payment
                    infrastructures.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 8 */}
            <section
              id="retention"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                8. Data Retention & Deletion
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  We retain personal information only for as long as necessary
                  to fulfill marketplace operations and statutory regulatory
                  mandates:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Active Account Data:</strong> Retained for the
                    lifetime of your account until an account closure request is
                    submitted.
                  </li>
                  <li>
                    <strong>Financial & Ledger Records:</strong> Retained for a
                    statutory minimum of <strong>6 to 7 years</strong> following
                    transaction completion in accordance with Nigerian
                    accounting standards and Money Laundering (Prevention and
                    Prohibition) Acts.
                  </li>
                  <li>
                    <strong>Dispute Records & In-App Communications:</strong>{" "}
                    Retained for 3 years after case closure to prevent
                    recidivist fraudulent claims.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 9 */}
            <section
              id="your-rights"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                9. Your NDPA Data Subject Rights
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  As a data subject under the NDPA 2023, you are entitled to
                  exercise the following legal rights:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Right of Access & Portability
                    </p>
                    <p className="mt-1 text-[11px] text-navy-600 dark:text-navy-400">
                      Request a complete copy of your personal data and
                      transaction history in machine-readable JSON format.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Right to Rectification
                    </p>
                    <p className="mt-1 text-[11px] text-navy-600 dark:text-navy-400">
                      Correct inaccurate profile details, updated phone numbers,
                      or revised trade certifications.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Right to Erasure (To Be Forgotten)
                    </p>
                    <p className="mt-1 text-[11px] text-navy-600 dark:text-navy-400">
                      Request deletion of non-statutory records when there are
                      no ongoing active escrow tasks or open disputes.
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-800/5 bg-white p-3.5 dark:border-navy-800 dark:bg-navy-900">
                    <p className="font-heading text-xs font-bold text-navy-950 dark:text-white">
                      Right to Lodge a Complaint
                    </p>
                    <p className="mt-1 text-[11px] text-navy-600 dark:text-navy-400">
                      File a complaint directly with the Nigeria Data Protection
                      Commission (NDPC) if you believe your rights have been
                      infringed.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 10 */}
            <section
              id="security-measures"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                10. Security Safeguards & Encryption
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  Task 4 Cash enforces bank-grade technical and organizational
                  safeguards:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Transit Encryption:</strong> All client-to-server
                    traffic is protected using Transport Layer Security (TLS 1.3
                    / HTTPS).
                  </li>
                  <li>
                    <strong>At-Rest Encryption:</strong> Database records and
                    identity documents are encrypted using AES-256 standard
                    encryption.
                  </li>
                  <li>
                    <strong>Password Security:</strong> Passwords are
                    cryptographic hashes produced using Scrypt with individual
                    salt factors; raw passwords are never logged or stored.
                  </li>
                  <li>
                    <strong>Access Controls:</strong> Strict Role-Based Access
                    Control (RBAC) ensures only authorized dispute resolution
                    personnel access verification records.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 11 */}
            <section
              id="dpo-contact"
              className="scroll-mt-24 border-t border-navy-800/10 pt-8 dark:border-navy-800"
            >
              <h2 className="font-heading text-xl font-extrabold text-navy-950 sm:text-2xl dark:text-white">
                11. Contact the Data Protection Officer
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-navy-700 dark:text-navy-300">
                <p>
                  For all data privacy inquiries, subject access requests, or
                  regulatory questions, reach our designated Data Protection
                  Officer:
                </p>

                <div className="rounded-2xl border border-navy-800/10 bg-white p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-heading text-base font-bold text-navy-950 dark:text-white">
                        Office of the Data Protection Officer (DPO)
                      </p>
                      <p className="mt-0.5 text-xs text-navy-600 dark:text-navy-400">
                        Task 4 Cash Marketplace Ltd • Lagos, Nigeria
                      </p>
                      <p className="mt-2 font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                        Email: privacy@task4cash.ng / dpo@task4cash.ng
                      </p>
                    </div>

                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-navy-800 dark:bg-brand-600"
                    >
                      <Mail className="h-4 w-4" />
                      <span>Contact Support Desk</span>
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
