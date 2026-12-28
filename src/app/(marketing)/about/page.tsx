/* eslint-disable @typescript-eslint/no-unused-vars */
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Wallet,
  Building2,
  Users2,
  CheckCircle2,
  ArrowRight,
  Scale,
  Sparkles,
  MapPin,
  BadgeCheck,
  TrendingUp,
  Cpu,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About Us | Building Lagos’s Trust Infrastructure | TASK 4 CASH",
  description:
    "Task 4 Cash is the premier two-sided services marketplace for Lagos, Nigeria, eliminating hiring and payment risks through bank-grade escrow and verified identity.",
  openGraph: {
    title: "About Us | TASK 4 CASH",
    description:
      "Building the trust infrastructure for Lagos’s task and service economy.",
    url: "https://task4cash.ng/about",
    type: "website",
  },
};

const PILLARS = [
  {
    icon: Lock,
    title: "Institutional Escrow Protection",
    description:
      "We eliminate the traditional friction of paying upfront for unfinished work or completing jobs without payment guarantees. Funds remain safely sequestered in vault escrow until task completion is verified.",
    badge: "Zero Upfront Risk",
  },
  {
    icon: BadgeCheck,
    title: "Government Identity Verification",
    description:
      "Trust begins with accountability. We cross-verify government-issued NIN and BVN credentials for task professionals, creating a traceable, secure marketplace for homes and businesses.",
    badge: "NIN & BVN Screened",
  },
  {
    icon: TrendingUp,
    title: "Dignified Economic Mobility",
    description:
      "We empower skilled Nigerian technicians, taskers, freelancers, and service specialists with direct market access, instant bank payouts, and a verifiable reputation ledger to scale their livelihoods.",
    badge: "Fair Trade & Wages",
  },
  {
    icon: Scale,
    title: "Transparent Commerce & Mediation",
    description:
      "All monetary figures are calculated with immutable integer accounting. If scope disagreements arise, our dedicated Lagos dispute mediation protocol provides fair, evidence-based arbitration.",
    badge: "Impartial Resolution",
  },
];

const DISTRICTS = [
  { zone: "Lekki Phase 1 & Ikoyi", label: "Residential & Corporate Hubs" },
  { zone: "Ikeja GRA & Maryland", label: "Commercial & Mainland Centers" },
  { zone: "Victoria Island", label: "Financial & Professional District" },
  { zone: "Yaba & Surulere", label: "Tech, Creative & Trade Corridors" },
  { zone: "Ajah, Sangotedo & Epe", label: "Emerging Urban Growth Zones" },
  { zone: "Magodo & Gbagada", label: "High-Density Residential Hubs" },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-cream antialiased selection:bg-brand/10 selection:text-brand">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-20">
        {/* ====================================================================
            1. HERO / EXECUTIVE SUMMARY
            ==================================================================== */}
        <section className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-brand text-xs font-bold tracking-wide">
            <Building2 className="w-4 h-4 text-brand" />
            <span>Task 4 Cash Technologies Ltd • Lagos, Nigeria</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-navy tracking-tight leading-[1.15]">
            Building the{" "}
            <span className="text-brand font-cursive font-normal text-4xl sm:text-5xl lg:text-6xl block sm:inline">
              trust infrastructure
            </span>{" "}
            for Lagos&apos;s service economy.
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            We are bridging the gap between everyday Lagosians who need reliable
            help and verified professionals seeking guaranteed pay. No more
            roadside uncertainty, no more unpaid work.
          </p>
        </section>

        {/* ====================================================================
            2. THE PROBLEM & OUR ORIGIN (STORY SECTION)
            ==================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xs">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
              <span>Why We Started</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy leading-tight">
              Solving the Fundamental Friction of Informal Service Hiring
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              In Lagos, finding a skilled plumber, electrician, technician, or
              assistant traditionally relies on informal word-of-mouth or
              roadside negotiations. Customers frequently face sub-standard
              work, inflated pricing, or unverified strangers entering their
              homes.
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              At the same time, honest, hardworking taskers regularly complete
              strenuous work only to be delayed, shortchanged, or denied payment
              altogether.
            </p>
            <p className="text-xs sm:text-sm font-semibold text-navy leading-relaxed">
              Task 4 Cash creates an institutional layer of certainty: every
              task is escrow-funded upfront, identity-verified, and settled
              immediately upon completion.
            </p>
          </div>

          {/* Infographic Metric Highlights */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
              <Lock className="w-6 h-6 text-brand" />
              <p className="text-xl font-extrabold font-heading text-navy">
                100%
              </p>
              <p className="text-xs font-bold text-slate-700">
                Escrow Security
              </p>
              <p className="text-[11px] text-slate-500 leading-normal">
                Funds are held in neutral vault holding before work begins.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
              <BadgeCheck className="w-6 h-6 text-gold" />
              <p className="text-xl font-extrabold font-heading text-navy">
                NIN / BVN
              </p>
              <p className="text-xs font-bold text-slate-700">
                Identity Checks
              </p>
              <p className="text-[11px] text-slate-500 leading-normal">
                Government ID verification cross-referenced for safety.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
              <Wallet className="w-6 h-6 text-emerald-600" />
              <p className="text-xl font-extrabold font-heading text-navy">
                ₦0
              </p>
              <p className="text-xs font-bold text-slate-700">Upfront Risk</p>
              <p className="text-[11px] text-slate-500 leading-normal">
                No money is released until you physically verify satisfaction.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
              <Cpu className="w-6 h-6 text-navy" />
              <p className="text-xl font-extrabold font-heading text-navy">
                &lt; 15 min
              </p>
              <p className="text-xs font-bold text-slate-700">Fast Matching</p>
              <p className="text-[11px] text-slate-500 leading-normal">
                Quick responses from verified professionals in your local area.
              </p>
            </div>
          </div>
        </section>

        {/* ====================================================================
            3. OUR CORE PILLARS & VALUES
            ==================================================================== */}
        <section className="space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-brand">
              Core Principles
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
              What Guides Every Decision We Make
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Our marketplace is engineered with strict safeguards to protect
              both the Customer&apos;s hard-earned money and the tasker&apos;s
              labor.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-brand shadow-2xs">
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {pillar.badge}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-navy leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ====================================================================
            4. LAGOS SERVICE COVERAGE FOOTPRINT
            ==================================================================== */}
        <section className="rounded-3xl bg-navy text-white p-8 sm:p-12 relative overflow-hidden shadow-xl">
          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-gold text-xs font-bold uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              <span>Operational Territory</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-white">
              Proudly Tailored for Lagos State
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              We focus exclusively on the specific geographic, logistic, and
              security realities of Lagos commerce across both Island and
              Mainland hubs.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DISTRICTS.map((item) => (
              <div
                key={item.zone}
                className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-brand/20 border border-brand/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{item.zone}</p>
                  <p className="text-[10px] text-slate-300">{item.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Direct NIBSS Payouts to all Nigerian Commercial Banks</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>NDPR Data Protection & 256-Bit SSL Encryption</span>
            </div>
          </div>
        </section>

        {/* ====================================================================
            5. EXECUTIVE CALL TO ACTION
            ==================================================================== */}
        <section className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xs text-center space-y-6">
          <div className="space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy">
              Join the New Standard of Service Commerce
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Whether you need to hire trusted help today or want to monetize
              your specialized trade skills, Task 4 Cash provides the guaranteed
              platform you need.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/login?redirect=/tasks/create"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-navy hover:bg-slate-900 text-white font-bold text-sm shadow-md transition-all text-center flex items-center justify-center gap-2"
            >
              <span>Post a Task (Free)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register?role=tasker"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-brand hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-brand/20 transition-all text-center flex items-center justify-center gap-2"
            >
              <span>Become a Verified Tasker</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
