import type { Metadata } from "next";
import Link from "next/link";
import {
  Lock,
  Wallet,
  Building2,
  CheckCircle2,
  ArrowRight,
  Scale,
  MapPin,
  BadgeCheck,
  TrendingUp,
  Cpu,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About Us | Building Lagos’s Trust Infrastructure | TASK 4 CASH",
  description:
    "Task 4 Cash is the premier two-sided services marketplace for Lagos, Nigeria, eliminating hiring and payment risks through bank-grade escrow and verified identity.",
  alternates: { canonical: "/about" },
  robots: { index: true, follow: true },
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
    badge: "NIN Screened",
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

const GUARANTEES = [
  {
    icon: Lock,
    iconClassName: "text-brand",
    value: "100%",
    label: "Escrow Security",
    description:
      "Funds are held in neutral vault holding before work begins.",
  },
  {
    icon: BadgeCheck,
    iconClassName: "text-gold",
    value: "NIN",
    label: "Identity Checks",
    description:
      "Government ID verification cross-referenced for safety.",
  },
  {
    icon: Wallet,
    iconClassName: "text-emerald-600",
    value: "₦0",
    label: "Upfront Risk",
    description:
      "No money is released until you physically verify satisfaction.",
  },
  {
    icon: Cpu,
    iconClassName: "text-navy",
    value: "< 15 min",
    label: "Fast Matching",
    description:
      "Quick responses from verified professionals in your local area.",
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
    <div className="min-h-dvh bg-cream antialiased selection:bg-brand/10 selection:text-brand">
      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:space-y-16 sm:px-6 sm:py-16 lg:space-y-20 lg:px-8">
        {/* ====================================================================
            1. HERO / EXECUTIVE SUMMARY
            ==================================================================== */}
        <section className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold tracking-wide text-brand">
            <Building2 className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Task 4 Cash Technologies Ltd • Lagos, Nigeria</span>
          </div>

          <h1 className="font-heading text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl lg:text-5xl">
            Building the{" "}
            <span className="block font-cursive text-4xl font-normal sm:inline sm:text-5xl lg:text-6xl">
              trust infrastructure
            </span>{" "}
            for Lagos&apos;s service economy.
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            We are bridging the gap between everyday Lagosians who need reliable
            help and verified professionals seeking guaranteed pay. No more
            roadside uncertainty, no more unpaid work.
          </p>
        </section>

        {/* ====================================================================
            2. THE PROBLEM & OUR ORIGIN (STORY SECTION)
            ==================================================================== */}
        <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-2 lg:p-12">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-700">
              <span>Why We Started</span>
            </div>
            <h2 className="font-heading text-2xl font-extrabold leading-tight text-navy sm:text-3xl">
              Solving the Fundamental Friction of Informal Service Hiring
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              In Lagos, finding a skilled plumber, electrician, technician, or
              assistant traditionally relies on informal word-of-mouth or
              roadside negotiations. Customers frequently face sub-standard
              work, inflated pricing, or unverified strangers entering their
              homes.
            </p>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              At the same time, honest, hardworking taskers regularly complete
              strenuous work only to be delayed, shortchanged, or denied payment
              altogether.
            </p>
            <p className="text-xs font-semibold leading-relaxed text-navy sm:text-sm">
              Task 4 Cash creates an institutional layer of certainty: every
              task is escrow-funded upfront, identity-verified, and settled
              immediately upon completion.
            </p>
          </div>

          {/* Infographic Metric Highlights — semantic definition list */}
          <div className="grid grid-cols-2 gap-4">
            {GUARANTEES.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex flex-col gap-2 rounded-2xl border border-slate-200/70 bg-slate-50 p-4 sm:p-6"
                >
                  <Icon
                    className={`h-6 w-6 shrink-0 ${stat.iconClassName}`}
                    aria-hidden="true"
                  />
                  <dl className="flex flex-col gap-1">
                    <dt className="order-2 text-xs font-bold text-slate-700">
                      {stat.label}
                    </dt>
                    <dd className="order-1 font-heading text-xl font-extrabold text-navy">
                      {stat.value}
                    </dd>
                    <dd className="order-3 text-xs leading-normal text-slate-500">
                      {stat.description}
                    </dd>
                  </dl>
                </div>
              );
            })}
          </div>
        </section>

        {/* ====================================================================
            3. OUR CORE PILLARS & VALUES
            ==================================================================== */}
        <section className="space-y-8">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-brand">
              Core Principles
            </span>
            <h2 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              What Guides Every Decision We Make
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Our marketplace is engineered with strict safeguards to protect
              both the Client&apos;s hard-earned money and the tasker&apos;s
              labor.
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <li
                  key={pillar.title}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:shadow-md sm:p-7"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-brand shadow-sm">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-700">
                      {pillar.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold leading-snug text-navy">
                    {pillar.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {pillar.description}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ====================================================================
            4. LAGOS SERVICE COVERAGE FOOTPRINT
            ==================================================================== */}
        <section className="relative overflow-hidden rounded-3xl bg-navy p-6 text-white shadow-xl sm:p-10 lg:p-12">
          <div className="relative z-10 mx-auto mb-8 max-w-3xl space-y-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Operational Territory</span>
            </div>
            <h2 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">
              Proudly Tailored for Lagos State
            </h2>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              We focus exclusively on the specific geographic, logistic, and
              security realities of Lagos commerce across both Island and
              Mainland hubs.
            </p>
          </div>

          <ul className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DISTRICTS.map((item) => (
              <li
                key={item.zone}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand/30 bg-brand/20 text-emerald-400">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{item.zone}</p>
                  <p className="text-xs text-slate-300">{item.label}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <span>Direct NIBSS Payouts to all Nigerian Commercial Banks</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <span>NDPR Data Protection & 256-Bit SSL Encryption</span>
            </div>
          </div>
        </section>

        {/* ====================================================================
            5. EXECUTIVE CALL TO ACTION
            ==================================================================== */}
        <section className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-10 lg:p-12">
          <div className="mx-auto max-w-xl space-y-2">
            <h2 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Join the New Standard of Service Commerce
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Whether you need to hire trusted help today or want to monetize
              your specialized trade skills, Task 4 Cash provides the guaranteed
              platform you need.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-slate-900 sm:w-auto"
            >
              <span>Post a Task (Free)</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/register?role=tasker"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-brand/20 transition-all hover:bg-emerald-700 sm:w-auto"
            >
              <span>Become a Verified Tasker</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}