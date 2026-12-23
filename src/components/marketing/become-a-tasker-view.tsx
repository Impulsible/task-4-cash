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
  BadgeCheck,
  Banknote,
  Wrench,
  Zap,
  Sun,
  Droplets,
  Truck,
  Laptop,
  Sparkles,
  ChevronDown,
  Building2,
  AlertCircle,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';

const HIGH_DEMAND_SERVICES = [
  {
    icon: Zap,
    title: 'AC, Inverter & Generator Services',
    description: 'HVAC repair, solar system maintenance, and generator servicing across Island & Mainland.',
    payoutBaseline: '₦15,000 – ₦150,000+ per task',
  },
  {
    icon: Droplets,
    title: 'Plumbing & Water Systems',
    description: 'Borehole pumps, water heater installations, pipe leak repairs, and bathroom fittings.',
    payoutBaseline: '₦10,000 – ₦85,000 per task',
  },
  {
    icon: Wrench,
    title: 'Electrical & Power Installations',
    description: 'DB board wiring, prepaid meter troubleshooting, changeover switch setup, and lighting.',
    payoutBaseline: '₦12,000 – ₦90,000 per task',
  },
  {
    icon: Sun,
    title: 'Solar & Clean Energy Setup',
    description: 'Solar panel roof mounting, lithium battery bank configurations, and energy audits.',
    payoutBaseline: '₦25,000 – ₦250,000+ per task',
  },
  {
    icon: Truck,
    title: 'Errands, Moving & Logistics',
    description: 'Apartment relocations, verified document dispatch, market purchasing, and haulage.',
    payoutBaseline: '₦8,000 – ₦60,000 per task',
  },
  {
    icon: Laptop,
    title: 'Digital, Web & Tech Support',
    description: 'CCTV setup, Wi-Fi networking, computer diagnostics, web design, and branding.',
    payoutBaseline: '₦20,000 – ₦180,000 per task',
  },
];

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Create Your Professional Profile',
    desc: 'Register for free, choose your primary trade categories, and select the specific Lagos districts you want to operate in (Lekki, Ikeja, Yaba, Surulere, etc.).',
  },
  {
    step: '02',
    title: 'Verify Your NIN / BVN Identity',
    desc: 'Complete automated government identity verification. You will receive the "Verified Tasker" badge that gives clients the confidence to hire and book you.',
  },
  {
    step: '03',
    title: 'Quote on Escrow-Funded Jobs',
    desc: 'Browse live task requests in your trade. Submit customized bids. When accepted, verify that the client has funded escrow before starting work.',
  },
  {
    step: '04',
    title: 'Get Paid Same-Day to Your Bank',
    desc: 'Upload completion evidence. Once approved by the customer, funds release immediately to your linked commercial bank account (GTBank, Zenith, Access, Kuda, etc.).',
  },
];

const TASKER_FAQS = [
  {
    q: 'Does it cost money to join or submit quotes on Task 4 Cash?',
    a: 'No. Joining Task 4 Cash and submitting quotes on open tasks is 100% free. You never pay upfront fees or buy "credits" just to bid on jobs.',
  },
  {
    q: 'How does the Escrow Vault guarantee I will get paid?',
    a: 'Before you travel or start work, the customer must lock the full agreed budget into the secure Task 4 Cash Escrow Vault. This eliminates the risk of clients making excuses, bouncing transfers, or refusing to pay after you have completed the job.',
  },
  {
    q: 'How fast do I receive my money once a task is completed?',
    a: 'Payouts are automated and instant. As soon as the customer taps "Approve & Release Funds", our payment engine dispatches the payout directly to your linked Nigerian commercial bank account via NIBSS/Paystack within minutes.',
  },
  {
    q: 'What if a customer refuses to release payment after I do the work?',
    a: 'Funds remain frozen in escrow while our dedicated Lagos dispute resolution team reviews your completion proof (before/after photos, task chat logs, material invoices). If work was executed according to agreed scope, funds are legally released to you.',
  },
  {
    q: 'What documents do I need to get verified?',
    a: 'You need a valid National Identification Number (NIN) or Bank Verification Number (BVN) cross-referenced with your Nigerian bank account name, plus a valid phone number for instant task SMS notifications.',
  },
];

export function BecomeATaskerView() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="space-y-20 pb-16 antialiased selection:bg-brand/10 selection:text-brand">
      {/* ====================================================================
          1. HERO SECTION
          ==================================================================== */}
      <section className="relative pt-12 pb-6 text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-brand text-xs font-bold tracking-wide">
          <BadgeCheck className="w-4 h-4 text-brand" />
          <span>Lagos Professional Tasker Network</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-navy tracking-tight leading-[1.15]">
          Turn your trade and skills into{' '}
          <span className="text-brand font-cursive font-normal text-4xl sm:text-5xl lg:text-6xl block sm:inline mt-1 sm:mt-0">
            guaranteed
          </span>{' '}
          daily income.
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Never chase clients for unpaid invoices or delayed transfers again.
          Work with high-value Lagos homeowners and businesses with 100% escrow funding locked before you start.
        </p>

        {/* Primary CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/register?role=tasker"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brand hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-brand/20 transition-all active:scale-[0.99] flex items-center justify-center gap-2"
          >
            <span>Create Free Tasker Account</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/tasks"
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-navy font-bold text-sm transition-all shadow-2xs text-center"
          >
            Explore Open Tasks in Lagos
          </Link>
        </div>

        {/* Value Pills Strip */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ₦0 Bidding Fees
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            100% Escrow Protection
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Same-Day Bank Settlement
          </span>
        </div>
      </section>

      {/* ====================================================================
          2. CORE VALUE PROPOSITION PILLARS
          ==================================================================== */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-xs space-y-4 hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-brand">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy">
              Guaranteed Escrow Payouts
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              Before you step out or purchase materials, the client’s money is already locked in escrow. Complete the job and your payout is guaranteed.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-xs space-y-4 hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-gold">
            <Banknote className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy">
              Direct Commercial Bank Settlement
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              Earnings are paid directly to any Nigerian bank (GTBank, Zenith, Access, Kuda, Moniepoint) via instant NIBSS automated transfer.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-xs space-y-4 hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-navy">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy">
              Build a Verifiable Reputation
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              Every completed task and 5-star review builds your permanent digital profile, helping you win higher-paying jobs across Lekki, Ikeja, and VI.
            </p>
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. HIGH-DEMAND TRADE SERVICES IN LAGOS
          ==================================================================== */}
      <section className="space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">
            In-Demand Trade Categories
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
            What Services Are Lagos Clients Booking?
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            From emergency repairs to scheduled maintenance, verified professionals across these categories earn consistent weekly payouts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {HIGH_DEMAND_SERVICES.map((srv, idx) => {
            const Icon = srv.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-brand/40 transition-all"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-navy">
                    <Icon className="w-5 h-5 text-brand" />
                  </div>
                  <h3 className="text-sm font-bold text-navy">{srv.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {srv.description}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 font-medium">Est. Range:</span>
                  <span className="font-bold text-navy font-mono">
                    {srv.payoutBaseline}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ====================================================================
          4. 4-STEP ONBOARDING WALKTHROUGH
          ==================================================================== */}
      <section className="rounded-3xl bg-navy text-white p-8 sm:p-12 relative overflow-hidden shadow-xl">
        <div className="relative z-10 max-w-2xl mx-auto text-center space-y-3 mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-gold">
            Fast Onboarding
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-white">
            How to Start Earning in 4 Steps
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Get onboarded, verified, and ready to bid on jobs across Lagos in under 10 minutes.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {ONBOARDING_STEPS.map((step) => (
            <div
              key={step.step}
              className="rounded-2xl bg-white/5 border border-white/10 p-6 space-y-3 backdrop-blur-xs flex flex-col justify-between"
            >
              <div className="space-y-2">
                <span className="text-xs font-mono font-black text-gold">
                  STEP {step.step}
                </span>
                <h3 className="text-sm font-bold text-white">{step.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative z-10 mt-10 text-center">
          <Link
            href="/register?role=tasker"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-brand hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all"
          >
            <span>Start Your Tasker Application</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ====================================================================
          5. VERIFICATION REQUIREMENTS CHECKLIST
          ==================================================================== */}
      <section className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200/80 shadow-xs max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-brand shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold font-heading text-navy">
              Tasker Safety & Verification Standards
            </h2>
            <p className="text-xs text-slate-500">
              To protect the integrity of our marketplace, all professionals must provide:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-navy">National Identity (NIN or BVN)</p>
              <p className="text-slate-500 mt-0.5">
                Cross-referenced with federal databases for security screening.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-navy">Nigerian Bank Account</p>
              <p className="text-slate-500 mt-0.5">
                Bank account name must match your legal verified identity.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-navy">Active Phone Number</p>
              <p className="text-slate-500 mt-0.5">
                For real-time SMS alerts when tasks in your area are published.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-navy">Trade Certifications (Regulated)</p>
              <p className="text-slate-500 mt-0.5">
                Electrical, HVAC, and Solar specialists undergo skill verification.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          6. TASKER FAQ ACCORDION
          ==================================================================== */}
      <section className="space-y-6 max-w-3xl mx-auto">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">
            Tasker Support
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {TASKER_FAQS.map((faq, index) => {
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
          7. BOTTOM CONVERSION BANNER
          ==================================================================== */}
      <section className="rounded-3xl bg-linear-to-r from-brand via-emerald-800 to-brand text-white p-8 sm:p-12 text-center space-y-6 shadow-xl">
        <div className="space-y-2 max-w-xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-white">
            Ready to Start Earning with Escrow Certainty?
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100">
            Join hundreds of verified artisans, technicians, and service professionals getting paid safely across Lagos.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/register?role=tasker"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white text-navy font-bold text-sm shadow-md hover:bg-slate-100 transition-all text-center"
          >
            Register as a Tasker (Free)
          </Link>
          <Link
            href="/tasks"
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-black/20 hover:bg-black/30 border border-white/20 text-white font-bold text-sm transition-all text-center"
          >
            Browse Open Tasks
          </Link>
        </div>
      </section>
    </div>
  );
}