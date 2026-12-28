import { Metadata } from "next";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { CategoriesView } from "@/components/categories/categories-view";
import {
  ShieldCheck,
  FileCheck,
  ArrowRight,
  Zap,
  CheckCircle2,
  MapPin,
  Lock,
  BadgeCheck,
  ChevronRight,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "All Service Categories | Task 4 Cash Lagos",
  description:
    "Browse verified task categories in Lagos, Nigeria. From home domestic services and electrical repairs to express delivery and digital assistance. 100% Escrow protected.",
  openGraph: {
    title: "Explore Service Categories — Task 4 Cash",
    description:
      "Find vetted taskers, handymen, and professionals across Lekki, Ikeja, Yaba, Victoria Island, and all Lagos districts.",
    url: "https://task4cash.ng/categories",
    siteName: "Task 4 Cash",
    locale: "en_NG",
    type: "website",
  },
  alternates: {
    canonical: "/categories",
  },
};

/* ─── Canonical fallback - prevents crash if DB is empty / not migrated ─── */
const FALLBACK_CATEGORIES = [
  {
    id: "home-cleaning",
    name: "Home & Office Cleaning",
    slug: "home-cleaning",
    description:
      "Deep residential cleaning, post-construction cleanup, fumigation, and weekly office janitorial services across Lagos.",
    isHighRisk: false,
    sortOrder: 1,
  },
  {
    id: "ac-repair-installation",
    name: "AC Repair & Servicing",
    slug: "ac-repair-installation",
    description:
      "Inverter AC diagnostics, refrigerant gas refilling, split unit installation, and routine maintenance.",
    isHighRisk: true,
    sortOrder: 2,
  },
  {
    id: "electrical-wiring",
    name: "Electrical & Inverter Wiring",
    slug: "electrical-wiring",
    description:
      "Certified residential rewiring, distribution board repairs, changeover switch setup, and solar inverter integration.",
    isHighRisk: true,
    sortOrder: 3,
  },
  {
    id: "plumbing-drainage",
    name: "Plumbing & Water Systems",
    slug: "plumbing-drainage",
    description:
      "Water pump installation, overhead tank piping, leak detection, drainage clearing, and bathroom fixture fitting.",
    isHighRisk: true,
    sortOrder: 4,
  },
  {
    id: "generator-repair-solar",
    name: "Generator & Solar Maintenance",
    slug: "generator-repair-solar",
    description:
      "Diesel and petrol generator overhauling, soundproof servicing, solar panel array mounting, and battery bank maintenance.",
    isHighRisk: true,
    sortOrder: 5,
  },
  {
    id: "carpentry-furniture",
    name: "Carpentry & Woodwork",
    slug: "carpentry-furniture",
    description:
      "Custom kitchen cabinets, wardrobe construction, door hanging, wooden bed repairs, and bespoke Lagos woodwork.",
    isHighRisk: false,
    sortOrder: 6,
  },
  {
    id: "painting-masonry",
    name: "Painting & POP Ceiling",
    slug: "painting-masonry",
    description:
      "Interior and exterior wall painting, screeding, POP ceiling casting, tile laying, and masonry restoration.",
    isHighRisk: false,
    sortOrder: 7,
  },
  {
    id: "dispatch-errands",
    name: "Dispatch Riders & Errands",
    slug: "dispatch-errands",
    description:
      "Same-day parcel delivery, grocery market sourcing, document drops, and logistics across Island and Mainland.",
    isHighRisk: false,
    sortOrder: 8,
  },
  {
    id: "laundry-dry-cleaning",
    name: "Laundry & Dry Cleaning",
    slug: "laundry-dry-cleaning",
    description:
      "Wash, dry, press, stain removal, and bulk linen laundry with scheduled doorstep pickup and drop-off.",
    isHighRisk: false,
    sortOrder: 9,
  },
  {
    id: "moving-relocation",
    name: "Relocation & Heavy Lifting",
    slug: "moving-relocation",
    description:
      "Apartment moving, office relocation, furniture dismantling, loading vans, and careful packing assistance.",
    isHighRisk: false,
    sortOrder: 10,
  },
  {
    id: "auto-mechanic-towing",
    name: "Auto Mechanic & Towing",
    slug: "auto-mechanic-towing",
    description:
      "Mobile engine diagnostics, brake replacement, electrical troubleshooting, and emergency breakdown towing in Lagos.",
    isHighRisk: true,
    sortOrder: 11,
  },
  {
    id: "tech-cctv-installation",
    name: "Tech & CCTV Installation",
    slug: "tech-cctv-installation",
    description:
      "Smart security camera mounting, Starlink/Wi-Fi router setup, TV wall mounting, and biometric access control.",
    isHighRisk: true,
    sortOrder: 12,
  },
];

async function getAllCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  try {
    const dbResults = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        isHighRisk: categories.isHighRisk,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder));

    if (dbResults && dbResults.length > 0) return dbResults;
  } catch (error) {
    console.warn("[CATEGORIES] DB not ready, using canonical fallback:", error);
  }

  return FALLBACK_CATEGORIES;
}

export default async function CategoriesPage() {
  const dbCategories = await getAllCategories();

  return (
    <div className="min-h-screen bg-cream">
      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        {/* Decorative glows */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[32px_32px] mask-[radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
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
                Categories
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verified Lagos Service Directory</span>
              </div>
              <h1 className="font-heading mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[44px] lg:leading-[1.1]">
                Browse Task Categories
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Connect with background-checked taskers and professionals across
                Lagos. Every booking is backed by immutable escrow protection.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/login?redirect=/tasks/create"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 transition hover:bg-emerald-700 active:scale-[0.98]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Post a Custom Task</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 active:scale-[0.98]"
                >
                  <Zap className="h-4 w-4 text-gold" />
                  <span>View Live Tasks</span>
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="font-heading text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  {dbCategories.length}+
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Curated
                  <br />
                  Categories
                </p>
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  100%
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Escrow
                  <br />
                  Protected
                </p>
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  20+
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Lagos LGAs
                  <br />
                  Covered
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST PILLARS (overlapping cards) ── */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:-mt-6">
          {[
            {
              icon: BadgeCheck,
              bg: "bg-emerald-50 text-emerald-700",
              title: "NIN & BVN Verified",
              desc: "Tasker identities checked",
            },
            {
              icon: Lock,
              bg: "bg-navy-950 text-white",
              title: "Escrow Safeguard",
              desc: "Released only on approval",
            },
            {
              icon: MapPin,
              bg: "bg-amber-50 text-amber-700",
              title: "Island & Mainland",
              desc: "Lekki, Ikeja, Yaba, VI & more",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.bg}`}
              >
                <item.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-navy-950">
                  {item.title}
                </p>
                <p className="truncate text-xs text-slate-500">{item.desc}</p>
              </div>
              <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-600" />
            </div>
          ))}
        </div>
      </section>

      {/* ── MAIN GRID ── */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              Service Directory
            </p>
            <h2 className="font-heading mt-1 text-xl font-bold text-navy-950 sm:text-2xl">
              Explore all categories
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a trade to view live tasks, pricing signals, and verified
              taskers.
            </p>
          </div>
          <p className="hidden shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 sm:block">
            {dbCategories.length} categories available
          </p>
        </div>

        <CategoriesView categories={dbCategories} />
      </section>

      {/* ── COMPLIANCE NOTICE ── */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-linear-to-br from-amber-50 via-white to-amber-50/60 p-6 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-200/30 blur-3xl" />

          <div className="relative grid gap-8 lg:grid-cols-[1fr_320px] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg bg-amber-900 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-50">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Regulatory Safety & Trade Compliance</span>
              </div>
              <h2 className="font-heading mt-3 text-xl font-bold text-navy-950 sm:text-2xl">
                High-Risk Categories Require Verified Credentials
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                Categories flagged with{" "}
                <span className="font-bold text-amber-900">
                  “Qualification Required”
                </span>{" "}
                involve high-voltage circuits, structural work, or gas systems.
                Taskers must upload accredited certificates before bidding.
              </p>
              <ul className="mt-4 grid gap-2 text-xs font-medium text-slate-700 sm:grid-cols-2">
                {[
                  "Licensed electricians only",
                  "Structural safety checks",
                  "Verified trade certificates",
                  "Insurance-backed jobs",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-navy-950 p-6 text-white shadow-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <FileCheck className="h-5 w-5 text-gold" />
              </div>
              <p className="font-heading mt-3 text-base font-bold">
                Are you a certified tasker?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Get verified once and unlock premium high-risk jobs with higher
                payouts.
              </p>
              <Link
                href="/register?role=tasker"
                className="mt-4 inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-slate-100"
              >
                <span>Get Certified as a Tasker</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
