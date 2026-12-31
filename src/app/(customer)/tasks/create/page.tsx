import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  CreateTaskForm,
  type CategoryItem,
} from "@/components/forms/create-task-form";
import {
  ShieldCheck,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Lock,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Post a Task & Hire Pros | Solis Escrow",
  description:
    "Post your task requirements and receive competitive quotes from verified electricians, plumbers, AC technicians, and cleaners.",
  robots: {
    index: false,
    follow: false,
  },
};

interface CreateTaskPageProps {
  searchParams: Promise<{ template?: string }>;
}

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "cat_ac_repair", name: "HVAC & AC Repairs", slug: "ac-repairs" },
  {
    id: "cat_generator",
    name: "Generator Servicing & Electrician",
    slug: "generators",
  },
  { id: "cat_plumbing", name: "Plumbing & Borehole Repairs", slug: "plumbing" },
  { id: "cat_cleaning", name: "House & Deep Cleaning", slug: "cleaning" },
  {
    id: "cat_carpentry",
    name: "Carpentry & Furniture Assembly",
    slug: "carpentry",
  },
  { id: "cat_moving", name: "Moving & Logistics", slug: "moving" },
  { id: "cat_tech", name: "IT, Tech & Remote Services", slug: "tech" },
];

/**
 * Zero-CLS structural skeleton matching task creation layout
 */
function CreateTaskSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-6 animate-pulse">
      {/* Top Nav Skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-6 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-36 rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* Header Banner Skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-slate-200 dark:bg-slate-800 sm:h-10 sm:w-80" />
        <div className="h-4 w-full max-w-md rounded bg-slate-200 dark:bg-slate-800" />
      </div>

      {/* Form Card Skeleton */}
      <div className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8">
        {/* Category Pills Skeleton */}
        <div className="space-y-2.5">
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="flex flex-wrap gap-2">
            <div className="h-9 w-24 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            <div className="h-9 w-32 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            <div className="h-9 w-28 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            <div className="h-9 w-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          </div>
        </div>

        {/* Title Field Skeleton */}
        <div className="space-y-2">
          <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-11 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>

        {/* Description Field Skeleton */}
        <div className="space-y-2">
          <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-32 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>

        {/* Budget Row Skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>

        {/* Submit Button Skeleton */}
        <div className="h-12 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

async function CreateTaskContainer({ searchParams }: CreateTaskPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`);
  }

  const { template = "" } = await searchParams;

  let categoryList: CategoryItem[] = [];
  try {
    categoryList = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder))
      .limit(30);
  } catch (err) {
    console.warn("[CreateTaskPage] Using fallback categories:", err);
  }

  const finalCategories: CategoryItem[] =
    categoryList.length > 0 ? categoryList : DEFAULT_CATEGORIES;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-5 sm:space-y-6">
      {/* ── TOP NAV & REASSURANCE PILL ── */}
      <nav aria-label="Breadcrumb" className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="group inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:text-emerald-600 active:scale-[0.98] dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>100% Escrow Protected</span>
        </span>
      </nav>

      {/* ── HEADER BANNER ── */}
      <header className="space-y-2 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/80 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            Zero Upfront Charges to Post
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl md:text-4xl">
          Post a Task
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm max-w-xl leading-relaxed">
          Describe what you need done. Verified professionals and taskers will
          review your specifications and submit competitive quotes.
        </p>
      </header>

      {/* ── INTERACTIVE TASK CREATION FORM CONTAINER ── */}
      <section
        aria-labelledby="form-heading"
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-8"
      >
        <h2 id="form-heading" className="sr-only">
          Task Specification Form
        </h2>
        <CreateTaskForm categories={finalCategories} initialTemplate={template} />
      </section>

      {/* ── ESCROW TRUST FOOTER CALLOUT ── */}
      <aside
        aria-label="Escrow Guarantee Details"
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/60 bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-slate-800/60 dark:bg-slate-800/30 dark:text-slate-400 sm:grid-cols-3 sm:p-5"
      >
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <strong className="font-semibold text-slate-900 dark:text-slate-200">
              Verified Taskers
            </strong>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              Identity verified with reviews and skill metrics.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <strong className="font-semibold text-slate-900 dark:text-slate-200">
              Safe Escrow Vault
            </strong>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              Funds are held securely until you inspect the work.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <strong className="font-semibold text-slate-900 dark:text-slate-200">
              Satisfaction Release
            </strong>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              Milestone payouts release only upon your approval.
            </p>
          </div>
        </div>
      </aside>
    </main>
  );
}

export default function CreateTaskPage({ searchParams }: CreateTaskPageProps) {
  return (
    <Suspense fallback={<CreateTaskSkeleton />}>
      <CreateTaskContainer searchParams={searchParams} />
    </Suspense>
  );
}