import { Suspense, cache } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { db } from "@/db";
import { categories, tasks } from "@/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import { getCategoryConfig } from "@/config/marketplace-catalog";
import { HeroCarousel } from "@/components/marketing/hero-carousel";
import {
  MapPin,
  ArrowRight,
  ArrowUpRight,
  PlusCircle,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Task 4 Cash | Hire Verified Artisans & Taskers in Lagos, Nigeria",
  description:
    "Connect with verified artisans and freelance taskers across Lekki, Ikeja, Victoria Island, Yaba, and all Lagos districts. 100% Escrow protected payments.",
  keywords: [
    "hire artisans in Lagos",
    "Lagos home cleaning services",
    "AC repair Lekki Ikeja",
    "dispatch riders Lagos",
    "electrician Victoria Island",
    "taskers Nigeria escrow",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Task 4 Cash Lagos | Verified Artisans & Escrow Protected Tasks",
    description:
      "Find reliable help for home maintenance, errands, repairs, and professional services across Lagos State.",
    url: "https://task4cash.ng",
    siteName: "Task 4 Cash Nigeria",
    locale: "en_NG",
    type: "website",
  },
};

const DEFAULT_HOMEPAGE_CATEGORIES = [
  {
    id: "cat-cleaning",
    name: "Home & Office Cleaning",
    slug: "home-cleaning",
    description:
      "Deep cleaning, move-in sanitization, and regular maid service across Lagos.",
  },
  {
    id: "cat-electrical",
    name: "Electrical & AC Repairs",
    slug: "ac-repair-installation",
    description:
      "Inverter setups, generator maintenance, and certified air conditioner servicing.",
  },
  {
    id: "cat-dispatch",
    name: "Dispatch & Errands",
    slug: "dispatch-errands",
    description:
      "Same-day express delivery, document dispatch, and market shopping in Lagos.",
  },
  {
    id: "cat-plumbing",
    name: "Plumbing & Water Systems",
    slug: "plumbing-drainage",
    description:
      "Borehole installations, pump maintenance, pipe leak fixes, and sanitary fittings.",
  },
  {
    id: "cat-carpentry",
    name: "Carpentry & Furniture",
    slug: "carpentry-furniture",
    description:
      "Custom wardrobe fittings, kitchen cabinet building, and office desk repairs.",
  },
  {
    id: "cat-painting",
    name: "Painting & POP Design",
    slug: "painting-masonry",
    description:
      "Interior/exterior wall painting, POP ceiling design, and screeding specialists.",
  },
];

function formatTaskBudget(
  minVal?: string | number | null,
  maxVal?: string | number | null,
  currency = "NGN",
): string {
  const min = minVal != null && minVal !== "" ? Number(minVal) : null;
  const max = maxVal != null && maxVal !== "" ? Number(maxVal) : null;

  const validMin = min != null && !Number.isNaN(min) ? min : null;
  const validMax = max != null && !Number.isNaN(max) ? max : null;

  if (validMin == null && validMax == null) return "Open to offers";

  if (validMin != null && validMax != null) {
    if (validMin === validMax || validMax <= validMin) {
      return formatMoney(validMin, currency);
    }
    return `${formatMoney(validMin, currency)} – ${formatMoney(validMax, currency)}`;
  }

  if (validMin != null) return `From ${formatMoney(validMin, currency)}`;
  if (validMax != null) return `Up to ${formatMoney(validMax, currency)}`;
  return "Open to offers";
}

const getHomepageCategories = cache(async () => {
  try {
    const data = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder))
      .limit(6);

    if (data && data.length > 0) {
      return data;
    }
    return DEFAULT_HOMEPAGE_CATEGORIES;
  } catch {
    return DEFAULT_HOMEPAGE_CATEGORIES;
  }
});

const getRecentOpenTasks = cache(async () => {
  try {
    const data = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        city: tasks.city,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(eq(tasks.status, "open"))
      .orderBy(desc(tasks.createdAt))
      .limit(4);

    return data || [];
  } catch {
    return [];
  }
});

function ServiceDistrictsBar() {
  const districts = [
    "Lekki & Ikoyi",
    "Victoria Island",
    "Ikeja & Maryland",
    "Yaba & Surulere",
    "Ajah & Sangotedo",
    "Magodo & Gbagada",
  ];

  return (
    <section
      aria-label="Lagos Service Districts"
      className="border-b border-slate-200/80 bg-white py-3.5 shadow-xs transition-colors dark:border-slate-800 dark:bg-navy-900"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5 font-bold text-navy-950 dark:text-slate-100">
            <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Serving Lagos Metro:
          </span>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-slate-700 dark:text-slate-300">
            {districts.map((district, idx) => (
              <span key={district} className="inline-flex items-center gap-2">
                <span>{district}</span>
                {idx < districts.length - 1 && (
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                    •
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

async function PopularCategoriesSection() {
  const dbCategories = await getHomepageCategories();

  const displayCategories = dbCategories.map((c) => ({
    ...c,
    config: c.slug ? getCategoryConfig(c.slug) : undefined,
  }));

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Verified Marketplace
          </span>
          <h2 className="mt-1.5 text-2xl font-black tracking-tight text-navy-950 sm:text-3xl dark:text-slate-100">
            Popular Services in Lagos
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
            Connect with vetted taskers for home maintenance, logistics, generator care, and custom crafts.
          </p>
        </div>
        <Link
          href="/categories"
          className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-emerald-700 transition-colors hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          <span>Explore all categories</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {displayCategories.map((cat) => {
          const config = cat.config;
          const Icon = config?.icon;

          return (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-500/40 hover:shadow-xl dark:border-slate-800 dark:bg-navy-900 dark:hover:border-emerald-500/40"
            >
              <div className="relative h-52 w-full overflow-hidden bg-navy-950">
                {config?.cardImage ? (
                  <Image
                    src={config.cardImage}
                    alt={cat.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-navy-950">
                    {Icon && <Icon className="h-12 w-12 text-slate-600" />}
                  </div>
                )}
                <div className="absolute inset-0 bg-linear-to-t from-navy-950/90 via-navy-950/30 to-transparent" />

                {Icon && (
                  <div className="absolute top-3.5 left-3.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/95 text-emerald-700 shadow-md dark:bg-navy-900/95 dark:text-emerald-400">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                )}

                {config?.startingPriceDisplay && (
                  <div className="absolute bottom-3 left-4">
                    <span className="text-xs font-medium text-slate-300">
                      Typical starting from{" "}
                      <strong className="text-sm font-extrabold text-white">
                        {config.startingPriceDisplay}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="text-lg font-bold text-navy-950 transition-colors group-hover:text-emerald-600 dark:text-slate-100 dark:group-hover:text-emerald-400">
                    {cat.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {cat.description ||
                      config?.description ||
                      `Hire background-checked taskers for ${cat.name.toLowerCase()} in Lagos.`}
                  </p>

                  {config?.popularSubServices && config.popularSubServices.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {config.popularSubServices.slice(0, 3).map((sub, i) => (
                        <span
                          key={i}
                          className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-navy-800 dark:text-slate-300"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-emerald-700 group-hover:text-emerald-800 dark:border-slate-800 dark:text-emerald-400 dark:group-hover:text-emerald-300">
                  <span>Browse Tasks &amp; Taskers</span>
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function CategoriesSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20 animate-pulse">
      <div className="flex justify-between border-b border-slate-200/80 pb-6 dark:border-slate-800">
        <div className="space-y-2">
          <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-64 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-8 w-36 rounded bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-96 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900"
          >
            <div className="h-52 w-full rounded-2xl bg-slate-100 dark:bg-navy-950" />
            <div className="mt-4 h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-2 h-4 w-full rounded bg-slate-100 dark:bg-navy-950" />
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      num: 1,
      title: "Post your task",
      description:
        "Describe what you need done, your location in Lagos, and your budget. Posting is 100% free with no commitment.",
    },
    {
      num: 2,
      title: "Compare and hire",
      description:
        "Review verified tasker credentials, customer ratings, and upfront quotes. Select the artisan that best fits your schedule.",
    },
    {
      num: 3,
      title: "Confirm and pay securely",
      description:
        "Funds remain locked in Escrow Vault and are only released to the tasker when you inspect and approve completed work.",
    },
  ];

  return (
    <section className="border-y border-slate-200/80 bg-white py-16 transition-colors dark:border-slate-800 dark:bg-navy-900 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Simple &amp; Transparent
          </span>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-navy-950 sm:text-3xl dark:text-slate-100">
            Get Work Done in 3 Simple Steps
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Every transaction is protected by Task4Cash Escrow Vault and identity screening.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.num}
              className="relative flex flex-col rounded-3xl border border-slate-200/80 bg-slate-50 p-8 shadow-xs transition-colors dark:border-slate-800 dark:bg-navy-950"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-lg font-black text-white shadow-md">
                {step.num}
              </div>
              <h3 className="mt-5 text-lg font-bold text-navy-950 dark:text-slate-100">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

async function RecentOpenTasksSection() {
  const openTasks = await getRecentOpenTasks();

  return (
    <section className="bg-navy-950 py-16 text-white sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Live Marketplace
            </span>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Recently Posted Tasks
            </h2>
          </div>
          <Link
            href="/tasks"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-700"
          >
            <span>Explore All Tasks</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {openTasks.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-12 text-center">
            <h3 className="text-lg font-bold text-white">No open tasks right now</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Be the first to post an open task in Lagos, or join as a tasker to get notified as work arrives.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/tasks/create"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Post the First Task</span>
              </Link>
              <Link
                href="/register?role=tasker"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
              >
                <span>Become a Tasker</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {openTasks.map((task) => {
              const budgetFormatted = formatTaskBudget(
                task.budgetMin,
                task.budgetMax,
                "NGN",
              );
              const taskTypeLabel = task.city ? "On-site" : "Remote";

              return (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-5 transition-all duration-200 hover:border-emerald-500/60 hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 font-medium capitalize">
                        <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                        {task.city || "Lagos"}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                        {taskTypeLabel}
                      </span>
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-base font-bold text-white transition-colors group-hover:text-emerald-300">
                      {task.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {task.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                    <div>
                      <span className="text-xs font-bold uppercase text-slate-400">
                        Budget
                      </span>
                      <p className="text-sm font-black text-amber-400 tabular-nums">
                        {budgetFormatted}
                      </p>
                    </div>
                    <span className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300 transition-all group-hover:bg-emerald-600 group-hover:text-white">
                      View &rarr;
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function TasksSkeleton() {
  return (
    <section className="bg-navy-950 py-16 text-white sm:py-24 animate-pulse">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between border-b border-slate-800 pb-6">
          <div className="h-8 w-48 rounded bg-slate-800" />
          <div className="h-8 w-32 rounded bg-slate-800" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
              <div className="h-4 w-24 rounded bg-slate-800" />
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-800" />
              <div className="mt-2 h-4 w-full rounded bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DualCtaSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {/* Customer Card */}
        <div className="relative flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl bg-navy-950 p-8 text-white shadow-xl sm:p-10">
          <Image
            src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80"
            alt="Customer booking a task"
            fill
            className="object-cover opacity-20"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Need Something Done?
            </span>
            <h3 className="mt-4 text-2xl font-black text-white sm:text-3xl">
              Get reliable help for your home or business.
            </h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              Post any errand, repair, cleaning, or professional gig. Receive quotes from vetted artisans and pick the best person for the job.
            </p>
          </div>
          <div className="relative z-10 mt-8">
            <Link
              href="/tasks/create"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-emerald-500 active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Post a Task Now</span>
            </Link>
          </div>
        </div>

        {/* Tasker Card */}
        <div className="relative flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl sm:p-10 dark:border dark:border-slate-800">
          <Image
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80"
            alt="Skilled professional tasker in Nigeria"
            fill
            className="object-cover opacity-20"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/20 px-3.5 py-1 text-xs font-black uppercase tracking-wide text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Earn on Your Terms
            </span>
            <h3 className="mt-4 text-2xl font-black text-white sm:text-3xl">
              Have a trade, skill, or vehicle?
            </h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              Find flexible earning opportunities across Lagos matching your expertise. Set your own rates and receive direct bank payouts.
            </p>
          </div>
          <div className="relative z-10 mt-8">
            <Link
              href="/register?role=tasker"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-navy-950 transition-all hover:bg-amber-300 active:scale-[0.98]"
            >
              <Briefcase className="h-4 w-4 text-navy-950" />
              <span>Join as a Tasker</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const websiteSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://task4cash.ng/#website",
        url: "https://task4cash.ng",
        name: "Task 4 Cash Lagos",
        description:
          "On-demand marketplace connecting customers with verified artisans and taskers in Lagos, Nigeria.",
        publisher: {
          "@type": "Organization",
          name: "Task 4 Cash Marketplace Ltd",
          url: "https://task4cash.ng",
          logo: "https://task4cash.ng/logo.png",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Lagos",
            addressRegion: "Lagos State",
            addressCountry: "NG",
          },
        },
      },
    ],
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 transition-colors dark:bg-navy-950 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />

      {/* 1. Hero with Interactive Carousel */}
      <HeroCarousel />

      {/* 2. Service Districts Bar */}
      <ServiceDistrictsBar />

      {/* 3. Popular Categories (Suspense Streamed) */}
      <Suspense fallback={<CategoriesSkeleton />}>
        <PopularCategoriesSection />
      </Suspense>

      {/* 4. How It Works (Static Steps) */}
      <HowItWorksSection />

      {/* 5. Recent Open Tasks (Suspense Streamed) */}
      <Suspense fallback={<TasksSkeleton />}>
        <RecentOpenTasksSection />
      </Suspense>

      {/* 6. Dual Call to Action */}
      <DualCtaSection />
    </div>
  );
}