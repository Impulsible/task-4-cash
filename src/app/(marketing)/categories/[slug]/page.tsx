import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import { db } from "@/db";
import { categories, tasks } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import { getCategoryConfig } from "@/config/marketplace-catalog";
import {
  ShieldCheck,
  ShieldAlert,
  MapPin,
  ArrowRight,
  PlusCircle,
  CheckCircle2,
  Lock,
  ChevronRight,
  Zap,
  FolderOpen,
  HelpCircle,
} from "lucide-react";

/* ─── Canonical Lagos Categories Fallback & Static Params ─── */
const CANONICAL_CATEGORY_SLUGS = [
  "home-cleaning",
  "ac-repair-installation",
  "electrical-wiring",
  "plumbing-drainage",
  "generator-repair-solar",
  "carpentry-furniture",
  "painting-masonry",
  "dispatch-errands",
  "laundry-dry-cleaning",
  "moving-relocation",
  "auto-mechanic-towing",
  "tech-cctv-installation",
] as const;

interface CategoryFallback {
  name: string;
  description: string;
  isHighRisk: boolean;
}

const CANONICAL_CATEGORIES: Record<string, CategoryFallback> = {
  "home-cleaning": {
    name: "Home & Office Cleaning",
    description:
      "Deep residential cleaning, post-construction cleanup, fumigation, and weekly office janitorial services across Lagos.",
    isHighRisk: false,
  },
  "ac-repair-installation": {
    name: "AC Repair & Servicing",
    description:
      "Inverter AC diagnostics, refrigerant gas refilling, split unit installation, and routine maintenance.",
    isHighRisk: true,
  },
  "electrical-wiring": {
    name: "Electrical & Inverter Wiring",
    description:
      "Certified residential rewiring, distribution board repairs, changeover switch setup, and solar inverter integration.",
    isHighRisk: true,
  },
  "plumbing-drainage": {
    name: "Plumbing & Water Systems",
    description:
      "Water pump installation, overhead tank piping, leak detection, drainage clearing, and bathroom fixture fitting.",
    isHighRisk: true,
  },
  "generator-repair-solar": {
    name: "Generator & Solar Maintenance",
    description:
      "Diesel and petrol generator overhauling, soundproof servicing, solar panel array mounting, and battery bank maintenance.",
    isHighRisk: true,
  },
  "carpentry-furniture": {
    name: "Carpentry & Woodwork",
    description:
      "Custom kitchen cabinets, wardrobe construction, door hanging, wooden bed repairs, and bespoke Lagos woodwork.",
    isHighRisk: false,
  },
  "painting-masonry": {
    name: "Painting & POP Ceiling",
    description:
      "Interior and exterior wall painting, screeding, POP ceiling casting, tile laying, and masonry restoration.",
    isHighRisk: false,
  },
  "dispatch-errands": {
    name: "Dispatch Riders & Errands",
    description:
      "Same-day parcel delivery, grocery market sourcing, document drops, and logistics across Island and Mainland.",
    isHighRisk: false,
  },
  "laundry-dry-cleaning": {
    name: "Laundry & Dry Cleaning",
    description:
      "Wash, dry, press, stain removal, and bulk linen laundry with scheduled doorstep pickup and drop-off.",
    isHighRisk: false,
  },
  "moving-relocation": {
    name: "Relocation & Heavy Lifting",
    description:
      "Apartment moving, office relocation, furniture dismantling, loading vans, and careful packing assistance.",
    isHighRisk: false,
  },
  "auto-mechanic-towing": {
    name: "Auto Mechanic & Towing",
    description:
      "Mobile engine diagnostics, brake replacement, electrical troubleshooting, and emergency breakdown towing in Lagos.",
    isHighRisk: true,
  },
  "tech-cctv-installation": {
    name: "Tech & CCTV Installation",
    description:
      "Smart security camera mounting, Starlink/Wi-Fi router setup, TV wall mounting, and biometric access control.",
    isHighRisk: true,
  },
};

/**
 * Robust budget formatter supporting string and number types
 */
function formatTaskBudget(
  minVal?: string | number | null,
  maxVal?: string | number | null,
  currency = "NGN"
): string {
  const min = minVal != null && minVal !== "" ? Number(minVal) : null;
  const max = maxVal != null && maxVal !== "" ? Number(maxVal) : null;

  const validMin = min != null && !Number.isNaN(min) ? min : null;
  const validMax = max != null && !Number.isNaN(max) ? max : null;

  if (validMin == null && validMax == null) return "Open to quotes";

  if (validMin != null && validMax != null) {
    if (validMin === validMax || validMax <= validMin) {
      return formatMoney(validMin, currency);
    }
    return `${formatMoney(validMin, currency)} – ${formatMoney(validMax, currency)}`;
  }

  if (validMin != null) return `From ${formatMoney(validMin, currency)}`;
  if (validMax != null) return `Up to ${formatMoney(validMax, currency)}`;
  return "Open to quotes";
}

/* ─── Static Prerender Generation ─── */
export async function generateStaticParams() {
  try {
    const dbCategories = await db
      .select({ slug: categories.slug })
      .from(categories)
      .where(eq(categories.isActive, true));

    if (dbCategories.length > 0) {
      return dbCategories.map((c: { slug: string }) => ({
        slug: c.slug,
      }));
    }
  } catch (error) {
    console.warn(
      "[STATIC_PARAMS] DB not ready during build; using canonical slugs:",
      error
    );
  }

  return CANONICAL_CATEGORY_SLUGS.map((slug) => ({ slug }));
}

/* ─── Cached Database Queries ─── */
async function getCategoryBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("categories", `category-${slug}`);

  try {
    const [category] = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        isHighRisk: categories.isHighRisk,
        isActive: categories.isActive,
      })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);

    if (category) return category;
  } catch (error) {
    console.error(
      `[DATABASE_ERROR] Failed to fetch category "${slug}":`,
      error
    );
  }

  // Graceful fallback to canonical definition during seeding or initial cold-start
  const fallback = CANONICAL_CATEGORIES[slug];
  if (fallback) {
    return {
      id: slug,
      name: fallback.name,
      slug: slug,
      description: fallback.description,
      isHighRisk: fallback.isHighRisk,
      isActive: true,
    };
  }

  return null;
}

async function getOpenTasksForCategory(categoryId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("tasks", `category-tasks-${categoryId}`);

  try {
    return await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        city: tasks.city,
        status: tasks.status,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(and(eq(tasks.categoryId, categoryId), eq(tasks.status, "open")))
      .orderBy(desc(tasks.createdAt))
      .limit(24);
  } catch (error) {
    console.error(
      `[DATABASE_ERROR] Failed to fetch tasks for category "${categoryId}":`,
      error
    );
    return [];
  }
}

/* ─── Dynamic SEO Metadata ─── */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Category Not Found | Task 4 Cash Lagos",
      description:
        "The requested service category is currently unavailable on Task 4 Cash.",
    };
  }

  const catalog = getCategoryConfig(category.slug);

  return {
    title: `${category.name} Services & Tasks in Lagos | Task 4 Cash`,
    description:
      category.description ||
      `Find vetted taskers and specialists for ${category.name.toLowerCase()} in Lagos. Compare transparent offers with 100% escrow payment protection.`,
    openGraph: {
      title: `${category.name} Tasks in Lagos — Task 4 Cash`,
      description:
        category.description ||
        `Book verified domestic and commercial ${category.name.toLowerCase()} assistance across Lekki, Ikeja, Yaba, and VI.`,
      images: [
        {
          url: catalog.cardImage,
          width: 1200,
          height: 630,
          alt: category.name,
        },
      ],
      type: "website",
      locale: "en_NG",
    },
    alternates: {
      canonical: `/categories/${category.slug}`,
    },
  };
}

/* ─── Async Content Component ─── */
async function CategoryContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category || !category.isActive) {
    notFound();
  }

  const [openTasks, catalog] = await Promise.all([
    getOpenTasksForCategory(category.id),
    getCategoryConfig(category.slug),
  ]);

  const CategoryIcon = catalog.icon;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* ── Breadcrumbs ── */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs font-medium text-slate-500"
      >
        <ol className="flex items-center space-x-1.5 sm:space-x-2">
          <li>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center hover:text-brand-600 transition-colors"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          </li>
          <li>
            <Link
              href="/categories"
              className="inline-flex min-h-11 items-center hover:text-brand-600 transition-colors"
            >
              Categories
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          </li>
          <li
            className="font-semibold text-navy-950 truncate max-w-44 sm:max-w-none"
            aria-current="page"
          >
            {category.name}
          </li>
        </ol>
      </nav>

      {/* ── Category Hero Banner (Mobile-First) ── */}
      <section className="relative overflow-hidden rounded-3xl bg-navy-950 text-white shadow-xl">
        <div className="relative h-72 sm:h-80 lg:h-96 w-full">
          <Image
            src={catalog.heroImage || catalog.cardImage}
            alt={category.name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 90vw, 1200px"
            className="object-cover brightness-75"
          />
          <div className="absolute inset-0 bg-linear-to-t from-navy-950 via-navy-950/65 to-navy-950/20" />

          {/* Overlay Content */}
          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-10">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{catalog.badge}</span>
              </span>

              {category.isHighRisk && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Qualification Required</span>
                </span>
              )}
            </div>

            <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl text-white">
              {category.name}
            </h1>

            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-200 sm:text-sm sm:leading-normal">
              {category.description || catalog.description}
            </p>

            {/* Mobile Action Buttons Bar */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(
                  `/tasks/create?category=${category.slug}`
                )}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md transition hover:bg-brand-700 active:scale-95"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Post a Task in this Category</span>
              </Link>

              <Link
                href="/register?role=tasker"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
              >
                <span>Earn as a {catalog.shortName || "Tasker"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Sub-Services Tag Pill Bar ── */}
      {catalog.popularSubServices && catalog.popularSubServices.length > 0 && (
        <section className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Common In-Demand Services
          </p>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {catalog.popularSubServices.map((service, index) => (
              <span
                key={index}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-950 shadow-sm"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                <span>{service}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ── High-Risk Regulatory Compliance Banner ── */}
      {category.isHighRisk && (
        <section className="rounded-2xl border border-gold-400/40 bg-gold-400/10 p-4 sm:p-6 text-navy-950">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-heading text-sm font-bold text-amber-950">
                Regulated Trade Category (Safety Enforcement)
              </p>
              <p className="text-xs leading-relaxed text-amber-900">
                Work in <strong>{category.name}</strong> involves specialized
                tools, structural fixtures, or high-voltage circuits. Task 4
                Cash requires taskers to upload verified trade certificates or
                government-accredited licenses before submitting offers.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ── Main Layout: Tasks Grid + Trust Sidebar ── */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Open Tasks (8 Cols) */}
        <section className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-lg sm:text-xl font-bold text-navy-950">
                Open Tasks in Lagos
              </h2>
              <span className="rounded-full bg-brand-500/10 px-2.5 py-0.5 text-xs font-extrabold text-brand-700 tabular-nums">
                {openTasks.length}
              </span>
            </div>

            <p className="text-xs text-slate-500 hidden sm:block">
              Updated in real-time
            </p>
          </div>

          {openTasks.length === 0 ? (
            /* ── Empty State ── */
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center shadow-sm">
              <FolderOpen className="mx-auto h-12 w-12 text-slate-300" aria-hidden="true" />
              <h3 className="font-heading mt-4 text-base font-bold text-navy-950 sm:text-lg">
                No open tasks in {category.name} right now
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 leading-relaxed sm:text-sm">
                Need something done? Be the first to request a quote. Verified
                Lagos taskers are ready to submit competitive offers.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(
                    `/tasks/create?category=${category.slug}`
                  )}`}
                  className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-brand-700 transition active:scale-95"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Post the First Task</span>
                </Link>

                <Link
                  href="/tasks"
                  className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold text-navy-950 hover:bg-slate-100 transition active:scale-95"
                >
                  <Zap className="h-3.5 w-3.5 text-gold-500" aria-hidden="true" />
                  <span>Browse All Active Tasks</span>
                </Link>
              </div>
            </div>
          ) : (
            /* ── Task Cards Grid (Mobile-First) ── */
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {openTasks.map((task) => {
                const budgetDisplay = formatTaskBudget(
                  task.budgetMin,
                  task.budgetMax,
                  "NGN"
                );
                const taskTypeBadge = task.city ? "On-site" : "Remote";

                return (
                  <article
                    key={task.id}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-500/50 hover:shadow-md"
                  >
                    <div>
                      {/* Top Meta Strip */}
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium capitalize text-slate-600">
                          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                          <span>{task.city || "Lagos"}</span>
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                          {taskTypeBadge}
                        </span>
                      </div>

                      {/* Title */}
                      <Link
                        href={`/tasks/${task.id}`}
                        className="block mt-2.5 focus:outline-none"
                      >
                        <h3 className="font-heading text-sm sm:text-base font-bold text-navy-950 line-clamp-2 transition-colors group-hover:text-brand-600">
                          {task.title}
                        </h3>
                      </Link>

                      {/* Description */}
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {task.description}
                      </p>
                    </div>

                    {/* Bottom Action / Pricing */}
                    <div className="mt-5 border-t border-slate-100 pt-3.5 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Customer Budget
                        </span>
                        <p className="font-heading text-sm font-extrabold text-navy-950 tabular-nums">
                          {budgetDisplay}
                        </p>
                      </div>

                      <Link
                        href={`/tasks/${task.id}`}
                        className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-navy-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                      >
                        <span>View Task</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Trust Signals & Sidebar (4 Cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Trust Safeguards Box */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-navy-950">
              Task 4 Cash Guarantee
            </h3>

            <div className="space-y-3.5 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-brand-600 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold text-navy-950">
                    100% Escrow Protection
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Your deposit is held safely in escrow and released only
                    after you verify task completion.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold text-navy-950">Verified Identities</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Taskers undergo national identity (NIN) and telephone
                    verification checks.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-brand-600 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold text-navy-950">
                    Lagos Metro Coverage
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Direct access to local taskers across Lekki, Ikeja, Victoria
                    Island, Yaba, Surulere, and Ajah.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(
                  `/tasks/create?category=${category.slug}`
                )}`}
                className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Post in {category.name}</span>
              </Link>
            </div>
          </div>

          {/* Need Help Box */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-bold text-navy-950">
              <HelpCircle className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <span>Questions about this service?</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed">
              Not sure how to price your task? Check our transparent Lagos
              pricing guide or contact our support team.
            </p>
            <Link
              href="/categories"
              className="mt-3 inline-flex min-h-11 items-center font-bold text-brand-600 hover:underline"
            >
              Browse all categories &rarr;
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ─── Skeleton Loader Component (1:1 Zero-CLS) ─── */
function CategorySkeleton() {
  return (
    <div className="space-y-8 sm:space-y-10 animate-pulse" aria-busy="true" aria-label="Loading category...">
      <div className="h-4 w-48 rounded bg-slate-200" />
      <div className="h-72 sm:h-80 lg:h-96 w-full rounded-3xl bg-slate-200" />
      <div className="flex gap-2">
        <div className="h-8 w-28 rounded-xl bg-slate-200" />
        <div className="h-8 w-32 rounded-xl bg-slate-200" />
        <div className="h-8 w-24 rounded-xl bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-48 rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="h-3 w-1/3 rounded bg-slate-200" />
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-4/5 rounded bg-slate-100" />
                <div className="pt-3 flex justify-between items-center border-t border-slate-100">
                  <div className="h-4 w-20 rounded bg-slate-200" />
                  <div className="h-9 w-24 rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="h-64 rounded-2xl bg-slate-200" />
          <div className="h-28 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

/* ─── Page Root ─── */
export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-dvh bg-cream py-6 sm:py-10 lg:py-12 antialiased selection:bg-brand/10 selection:text-brand">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<CategorySkeleton />}>
          <CategoryContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}