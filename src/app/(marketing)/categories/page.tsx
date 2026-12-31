import { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isHighRisk: boolean;
  sortOrder: number | null;
}

/* ─── Canonical fallback - prevents crash if DB is empty / not migrated ─── */
const FALLBACK_CATEGORIES: CategoryItem[] = [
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

async function getAllCategories(): Promise<CategoryItem[]> {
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

    if (dbResults && dbResults.length > 0) {
      return dbResults.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        isHighRisk: Boolean(cat.isHighRisk),
        sortOrder: cat.sortOrder,
      }));
    }
  } catch (error) {
    console.warn("[CATEGORIES] DB not ready, using canonical fallback:", error);
  }

  return FALLBACK_CATEGORIES;
}

function CategoriesGridSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-slate-200" />
          <div className="h-6 w-48 rounded-lg bg-slate-200" />
        </div>
        <div className="h-8 w-28 rounded-full bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100" />
            <div className="mt-4 h-5 w-3/4 rounded-md bg-slate-200" />
            <div className="mt-2 h-3.5 w-full rounded bg-slate-100" />
            <div className="mt-1 h-3.5 w-5/6 rounded bg-slate-100" />
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="h-3 w-16 rounded bg-slate-100" />
              <div className="h-3 w-4 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function CategoriesSection() {
  const dbCategories = await getAllCategories();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Service Categories in Lagos | Task 4 Cash",
    description:
      "Browse verified home improvement, artisan, dispatch, and professional services across Lagos, Nigeria.",
    url: "https://task4cash.ng/categories",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: dbCategories.map((cat, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: cat.name,
        url: `https://task4cash.ng/categories/${cat.slug}`,
        description: cat.description ?? undefined,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Service Directory
          </p>
          <h2
            id="categories-heading"
            className="mt-1 font-heading text-xl font-bold text-navy-950 sm:text-2xl"
          >
            Explore all categories
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Select a trade to view live tasks, pricing signals, and verified
            local taskers.
          </p>
        </div>
        <p className="self-start rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs sm:self-auto">
          {dbCategories.length} categories available
        </p>
      </div>

      <CategoriesView categories={dbCategories} />
    </>
  );
}

export default function CategoriesPage() {
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        {/* Decorative ambient gradients */}
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] bg-size-[24px_24px] opacity-70"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/70">
              <li>
                <Link
                  href="/"
                  className="rounded p-1 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5 text-white/40" />
              </li>
              <li className="font-semibold text-white" aria-current="page">
                Categories
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Verified Lagos Service Directory</span>
              </div>
              <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-tight">
                Browse Task Categories
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Connect with background-checked taskers, artisans, and
                professionals across Lagos. Every booking is safeguarded by
                milestone escrow protection.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Post a Custom Task</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/tasks"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Zap className="h-4 w-4 text-amber-400" />
                  <span>View Live Tasks</span>
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:gap-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div className="text-left">
                <p className="font-heading text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  12+
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Curated
                  <br />
                  Categories
                </p>
              </div>
              <div className="text-left">
                <p className="font-heading text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  100%
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Escrow
                  <br />
                  Protected
                </p>
              </div>
              <div className="text-left">
                <p className="font-heading text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  20+
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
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
      <section
        aria-label="Platform Trust Safeguards"
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:-mt-6">
          {[
            {
              icon: BadgeCheck,
              bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
              title: "NIN & BVN Verified",
              desc: "Tasker identities confirmed",
            },
            {
              icon: Lock,
              bg: "bg-navy-950 text-white border-navy-800",
              title: "Escrow Safeguard",
              desc: "Funds released on satisfaction",
            },
            {
              icon: MapPin,
              bg: "bg-amber-50 text-amber-700 border-amber-200",
              title: "Island & Mainland",
              desc: "Lekki, Ikeja, Yaba, VI & more",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${item.bg}`}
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

      {/* ── MAIN GRID / DIRECTORY (Suspense Streamed) ── */}
      <section
        aria-labelledby="categories-heading"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      >
        <Suspense fallback={<CategoriesGridSkeleton />}>
          <CategoriesSection />
        </Suspense>
      </section>

      {/* ── COMPLIANCE & ACCREDITATION NOTICE ── */}
      <section
        aria-labelledby="compliance-heading"
        className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8"
      >
        <div className="relative overflow-hidden rounded-3xl border border-amber-200/90 bg-linear-to-br from-amber-50 via-white to-amber-50/60 p-6 sm:p-8 lg:p-10 shadow-xs">
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-200/30 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative grid gap-8 lg:grid-cols-[1fr_320px] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg bg-amber-900 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-50">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Regulatory Safety & Trade Compliance</span>
              </div>
              <h2
                id="compliance-heading"
                className="mt-3 font-heading text-xl font-bold text-navy-950 sm:text-2xl"
              >
                High-Risk Categories Require Verified Credentials
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
                Categories flagged with{" "}
                <strong className="font-bold text-amber-950">
                  “Qualification Required”
                </strong>{" "}
                involve high-voltage electrical circuits, structural loads, or
                flammable gas systems. Taskers must upload accredited trade
                certifications before placing quotes.
              </p>
              <ul className="mt-4 grid gap-2 text-xs font-semibold text-slate-800 sm:grid-cols-2">
                {[
                  "Licensed electricians & solar installers",
                  "Structural & load-bearing safety checks",
                  "Certified plumbing & gas technicians",
                  "Insurance & escrow-backed guarantees",
                ].map((text) => (
                  <li key={text} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-navy-950 p-6 text-white shadow-xl">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <FileCheck className="h-5 w-5 text-amber-400" />
              </div>
              <p className="mt-3 font-heading text-base font-bold">
                Are you a certified artisan or tasker?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Get verified once and unlock premium high-risk jobs with higher
                Lagos market payouts.
              </p>
              <Link
                href="/become-a-tasker"
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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