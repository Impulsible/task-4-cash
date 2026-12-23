/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Lock,
  Wallet,
  CheckCircle2,
  ArrowRight,
  FileText,
  Sparkles,
  CreditCard,
  AlertTriangle,
  ChevronDown,
  Building2,
  BadgeCheck,
  Search,
  MessageSquareCheck,
  Smartphone,
  Banknote,
  Users2,
  Check,
  X,
} from 'lucide-react';

/* --------------------------------------------------------------------------
   Data Definitions
-------------------------------------------------------------------------- */

const CUSTOMER_STEPS = [
  {
    step: '01',
    title: 'Describe Your Task & Set Budget',
    subtitle: 'Free to post in under 2 minutes',
    description:
      'Specify what needs to be done, whether on-site anywhere across Lagos (Lekki, Ikeja, Yaba, VI, etc.) or remotely. Choose your estimated budget in Naira.',
    icon: FileText,
    highlight: 'Zero upfront fees to post',
    badge: 'Post',
  },
  {
    step: '02',
    title: 'Compare Offers & Verified Profiles',
    subtitle: 'Review NIN badges, ratings, and quotes',
    description:
      'Available Taskers in your area review your task and submit proposals. Inspect their government-verified credentials, skill portfolio, and past job performance.',
    icon: Search,
    highlight: 'Verified credentials on every bid',
    badge: 'Compare',
  },
  {
    step: '03',
    title: 'Lock Payment in Escrow Vault',
    subtitle: 'Your money is safe, not sent to the Tasker yet',
    description:
      'When you accept a proposal, your payment is securely deposited into the Task 4 Cash Escrow Vault. The Tasker is notified that funds are guaranteed and begins work.',
    icon: Lock,
    highlight: 'Bank-grade vault protection',
    badge: 'Protect',
  },
  {
    step: '04',
    title: 'Inspect Work & Release Payout',
    subtitle: 'You are in 100% control of release',
    description:
      'Once the task is completed to your satisfaction, verify the work and tap Release Funds. Payment is instantly transferred directly to the Tasker’s Nigerian bank account.',
    icon: CheckCircle2,
    highlight: 'Instant payout upon your approval',
    badge: 'Complete',
  },
];

const TASKER_STEPS = [
  {
    step: '01',
    title: 'Verify Your Identity & Trade Skills',
    subtitle: 'Government ID & skill certification',
    description:
      'Create your professional profile, select your Lagos service zones, and complete automated NIN/BVN verification to receive your verified safety badge.',
    icon: BadgeCheck,
    highlight: 'Instant identity verification badge',
    badge: 'Onboard',
  },
  {
    step: '02',
    title: 'Browse Open Tasks & Quote Your Price',
    subtitle: 'Find clients matching your trade',
    description:
      'Browse real-time job listings matching your skills across Lagos. Send competitive quotes and chat directly with customers to clarify task scope.',
    icon: MessageSquareCheck,
    highlight: 'Access high-demand Lagos jobs',
    badge: 'Apply',
  },
  {
    step: '03',
    title: 'Work With Guaranteed Funding',
    subtitle: 'Never work with risk of non-payment',
    description:
      'Before you travel or start work, confirm the task has the "Escrow Funded" status badge. The client’s money is already locked in vault escrow for you.',
    icon: ShieldCheck,
    highlight: '100% guaranteed payment guarantee',
    badge: 'Execute',
  },
  {
    step: '04',
    title: 'Submit Proof & Receive Instant Payout',
    subtitle: 'Direct settlement to your commercial bank',
    description:
      'Upload completion photos or hand over the job. Once approved, earnings are credited immediately and can be withdrawn directly to any commercial bank in Nigeria.',
    icon: Banknote,
    highlight: 'Same-day NIBSS / Paystack settlement',
    badge: 'Get Paid',
  },
];

const COMPARISON_POINTS = [
  {
    feature: 'Payment Security',
    traditional: 'Risky cash/transfer before work or endless chasing for balance',
    task4cash: '100% Bank-grade Escrow Vault. Funds locked before work starts.',
  },
  {
    feature: 'Identity Verification',
    traditional: 'Unverified strangers with no traceable government ID',
    task4cash: 'NIN and BVN verified credentials required for task access',
  },
  {
    feature: 'Dispute Resolution',
    traditional: 'No recourse if artisan damages property or abandons job',
    task4cash: 'Dedicated Lagos mediation team with evidence-based resolution',
  },
  {
    feature: 'Price Transparency',
    traditional: 'Hidden charges and unexpected mid-task price inflation',
    task4cash: 'Pre-agreed all-inclusive budget with itemized materials tracking',
  },
  {
    feature: 'Earnings Settlement',
    traditional: 'Delayed or bounced client bank transfers after hard work',
    task4cash: 'Instant, automated release to any Nigerian commercial bank',
  },
];

const FAQS = [
  {
    q: 'How does the Task 4 Cash Escrow Vault protect my money?',
    a: 'When you accept an offer, your payment is placed in a secure regulated escrow holding account. The Tasker does not receive the money until you physically inspect and approve the job. If the task is not completed or is abandoned, our dispute resolution protocol refunds your escrow balance.',
  },
  {
    q: 'How do Taskers get verified on the platform?',
    a: 'Every Tasker is required to provide their National Identification Number (NIN) or Bank Verification Number (BVN) cross-referenced with national databases. High-risk categories (electrical, plumbing, solar) also undergo trade skill screening.',
  },
  {
    q: 'Are there any fees to post a task?',
    a: 'Posting a task on Task 4 Cash is 100% free. You only fund the agreed task budget plus standard processing when you formally choose and book a verified Tasker.',
  },
  {
    q: 'How fast do Taskers receive their payouts after completion?',
    a: 'Instantly. Once the customer taps "Approve & Release Funds", the payout engine triggers an automated NIBSS bank settlement directly into your linked Nigerian commercial bank account (GTBank, Zenith, Access, Kuda, Moniepoint, etc.) within minutes.',
  },
  {
    q: 'What happens if there is a disagreement on work quality?',
    a: 'Our dispute team steps in. Funds remain frozen in escrow while both parties submit photos and message records. If the work does not meet agreed specifications, the tasker must rectify it or escrow funds are returned to the customer.',
  },
];

/* --------------------------------------------------------------------------
   Component
-------------------------------------------------------------------------- */

export function HowItWorksView() {
  const [activeTab, setActiveTab] = useState<'customer' | 'tasker'>('customer');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const steps = activeTab === 'customer' ? CUSTOMER_STEPS : TASKER_STEPS;

  return (
    <div className="space-y-20 pb-16 antialiased selection:bg-brand/10 selection:text-brand">
      {/* ====================================================================
          1. HERO HEADER
          ==================================================================== */}
      <section className="relative pt-12 pb-6 text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-brand text-xs font-bold tracking-wide">
          <ShieldCheck className="w-4 h-4 text-brand" />
          <span>The Safe, Escrow-Protected Marketplace for Lagos</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-navy tracking-tight leading-[1.15]">
          Post a task. Get it done.{' '}
          <span className="text-brand font-cursive font-normal text-4xl sm:text-5xl lg:text-6xl block sm:inline mt-1 sm:mt-0">
            Guaranteed
          </span>{' '}
          payouts.
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Task 4 Cash eliminates the risk of hiring strangers or doing unpaid work.
          Our bank-grade escrow holds funds securely until both parties are 100% satisfied.
        </p>

        {/* Dual Mode Switcher Tabs */}
        <div className="inline-flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80 shadow-xs max-w-sm w-full mx-auto">
          <button
            type="button"
            onClick={() => setActiveTab('customer')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'customer'
                ? 'bg-navy text-white shadow-md'
                : 'text-slate-600 hover:text-navy'
            }`}
          >
            <Users2 className="w-4 h-4" />
            <span>I Want to Hire Help</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tasker')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'tasker'
                ? 'bg-brand text-white shadow-md'
                : 'text-slate-600 hover:text-navy'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>I Want to Earn Money</span>
          </button>
        </div>
      </section>

      {/* ====================================================================
          2. STEP-BY-STEP PROCESS CARDS
          ==================================================================== */}
      <section className="space-y-6">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">
            {activeTab === 'customer' ? 'Customer Workflow' : 'Tasker Workflow'}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
            {activeTab === 'customer'
              ? '4 Simple Steps to Get Your Task Completed'
              : '4 Steps to Complete Jobs & Build Verified Income'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between group"
              >
                {/* Top Badge & Number */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-black text-slate-400 group-hover:text-brand transition-colors">
                    STEP {item.step}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {item.badge}
                  </span>
                </div>

                {/* Icon & Title */}
                <div className="space-y-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-navy group-hover:bg-brand group-hover:text-white group-hover:border-brand transition-all duration-300 shadow-2xs">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-navy leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11px] font-semibold text-brand mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Bottom Highlight */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{item.highlight}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dynamic CTA Button */}
        <div className="text-center pt-4">
          {activeTab === 'customer' ? (
            <Link
              href="/login?redirect=/tasks/create"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-navy hover:bg-slate-900 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99]"
            >
              <span>Post Your First Task for Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              href="/register?role=tasker"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-brand/20 transition-all active:scale-[0.99]"
            >
              <span>Apply to Join as a Verified Tasker</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </section>

      {/* ====================================================================
          3. HOW THE ESCROW VAULT WORKS (INFOGRAPHIC CARD)
          ==================================================================== */}
      <section className="rounded-3xl bg-navy text-white p-8 sm:p-12 relative overflow-hidden shadow-xl">
        {/* Background Ambient Glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand/20 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold/15 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-gold text-xs font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            <span>Financial Integrity & Escrow Protection</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-white">
            How Escrow Guarantees Peace of Mind
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            In Lagos, direct payments risk incomplete work, while working without a deposit risks non-payment.
            Task 4 Cash solves both with a neutral, tamper-proof escrow vault.
          </p>
        </div>

        {/* 3-Stage Escrow Flow */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-6 space-y-3 backdrop-blur-xs">
            <div className="w-10 h-10 rounded-xl bg-gold/20 border border-gold/30 flex items-center justify-center text-gold font-bold text-sm">
              1
            </div>
            <h3 className="text-base font-bold text-white">Customer Funds Escrow</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Customer deposits agreed budget via debit card or bank transfer. Money sits in the regulated vault, not in the Tasker&apos;s account.
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-6 space-y-3 backdrop-blur-xs">
            <div className="w-10 h-10 rounded-xl bg-brand/20 border border-brand/30 flex items-center justify-center text-emerald-400 font-bold text-sm">
              2
            </div>
            <h3 className="text-base font-bold text-white">Tasker Completes Job</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tasker works with 100% confidence that funds exist and are locked. Work is done according to clear scope requirements.
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-6 space-y-3 backdrop-blur-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 font-bold text-sm">
              3
            </div>
            <h3 className="text-base font-bold text-white">Inspection & Instant Release</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Customer verifies completion and clicks Release. Payout reaches the Tasker&apos;s Nigerian commercial bank account within minutes.
            </p>
          </div>
        </div>

        {/* Bottom Safety Strip */}
        <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Zero payment release without customer confirmation</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>NDPR Data Privacy & 256-Bit SSL Encrypted</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Arbitration mediation for task disputes</span>
          </div>
        </div>
      </section>

      {/* ====================================================================
          4. COMPARISON MATRIX: TRADITIONAL VS TASK 4 CASH
          ==================================================================== */}
      <section className="space-y-6">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Marketplace Comparison
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
            Traditional Hiring vs. Task 4 Cash
          </h2>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 sm:p-5 font-bold text-slate-700 w-1/4">Key Aspect</th>
                  <th className="p-4 sm:p-5 font-bold text-red-700 bg-red-50/50 w-3/8">
                    Traditional / Roadside Hiring
                  </th>
                  <th className="p-4 sm:p-5 font-bold text-brand bg-emerald-50/50 w-3/8">
                    Task 4 Cash Escrow
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {COMPARISON_POINTS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/40 transition-colors">
                    <td className="p-4 sm:p-5 font-bold text-navy">{row.feature}</td>
                    <td className="p-4 sm:p-5 bg-red-50/20 text-slate-600">
                      <div className="flex items-start gap-2">
                        <X className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        <span>{row.traditional}</span>
                      </div>
                    </td>
                    <td className="p-4 sm:p-5 bg-emerald-50/20 font-medium text-navy">
                      <div className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                        <span>{row.task4cash}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ====================================================================
          5. FREQUENTLY ASKED QUESTIONS ACCORDION
          ==================================================================== */}
      <section className="space-y-6 max-w-3xl mx-auto">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">
            Frequently Asked Questions
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
            Everything You Need to Know
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={index}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-navy text-sm sm:text-base hover:text-brand transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-brand' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ====================================================================
          6. BOTTOM CALL TO ACTION BANNER
          ==================================================================== */}
      <section className="rounded-3xl bg-linear-to-r from-navy via-slate-900 to-navy text-white p-8 sm:p-12 text-center space-y-6 shadow-xl border border-slate-800">
        <div className="space-y-2 max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-white">
            Ready to Experience Safe Tasking in Lagos?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Join thousands of homeowners, businesses, and certified professionals getting things done with 100% escrow protection.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/login?redirect=/tasks/create"
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-brand hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-brand/20 transition-all text-center"
          >
            Post a Task Now (Free)
          </Link>
          <Link
            href="/tasks"
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm transition-all text-center"
          >
            Browse Open Tasks
          </Link>
        </div>
      </section>
    </div>
  );
}