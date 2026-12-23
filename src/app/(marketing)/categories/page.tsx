import { Metadata } from 'next';
import Link from 'next/link';
import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { CategoriesView } from '@/components/categories/categories-view';
import { ShieldCheck, FileCheck, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'All Service Categories | Task 4 Cash Lagos',
  description:
    'Browse verified task categories in Lagos, Nigeria. From home domestic services and electrical repairs to express delivery and digital assistance. 100% Escrow protected.',
  openGraph: {
    title: 'Explore Service Categories — Task 4 Cash',
    description:
      'Find vetted artisans, handymen, and professionals across Lekki, Ikeja, Yaba, Victoria Island, and all Lagos districts.',
    url: 'https://task4cash.ng/categories',
    siteName: 'Task 4 Cash',
    locale: 'en_NG',
    type: 'website',
  },
  alternates: {
    canonical: '/categories',
  },
};

/**
 * Server-cached query to retrieve all active categories from PostgreSQL
 */
async function getAllCategories() {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');

  try {
    return await db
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
  } catch (error) {
    console.error('[DATABASE_ERROR] Failed to fetch categories from PostgreSQL:', error);
    return [];
  }
}

export default async function CategoriesPage() {
  const dbCategories = await getAllCategories();

  return (
    <div className="min-h-screen bg-cream">
      {/* ── Breadcrumbs & Hero Header ── */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex items-center space-x-2 text-xs font-medium text-slate-500">
              <li>
                <Link href="/" className="hover:text-brand transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <span className="text-slate-300">/</span>
              </li>
              <li className="text-navy font-semibold" aria-current="page">
                Categories
              </li>
            </ol>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand mb-3">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verified Lagos Service Directory</span>
              </div>
              <h1 className="font-heading text-3xl font-extrabold tracking-tight text-navy sm:text-4xl lg:text-5xl">
                Browse Task Categories
              </h1>
              <p className="mt-3 text-base text-slate-600 sm:text-lg">
                Connect with background-checked artisans, logistics partners, and professionals across Lagos.
                Every engagement is backed by our immutable escrow payment protection.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login?redirect=/tasks/create"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
              >
                <span>Post a Custom Task</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/tasks"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-navy transition hover:bg-slate-50 hover:border-slate-300"
              >
                <Zap className="h-4 w-4 text-gold" />
                <span>View Live Tasks</span>
              </Link>
            </div>
          </div>

          {/* ── Key Trust Pillars ── */}
          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
              <span><strong>NIN &amp; BVN Verified</strong> Tasker identities</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
              <span><strong>Escrow Safeguard</strong>: funds released on approval</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
              <span><strong>Lagos Metro Coverage</strong>: Island &amp; Mainland</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Categories View (Client Search + Filter + DB Grid) ── */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CategoriesView categories={dbCategories} />
      </section>

      {/* ── High-Risk Regulatory Compliance Notice ── */}
      <section className="border-t border-slate-200/80 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-gold/30 bg-gold/5 p-6 sm:p-8 lg:flex lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                <FileCheck className="h-4 w-4 text-gold" />
                <span>Regulatory Safety &amp; Trade Compliance</span>
              </div>
              <h2 className="font-heading mt-2 text-xl font-bold text-navy sm:text-2xl">
                High-Risk Categories Require Verified Credentials
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Categories flagged with <span className="font-semibold text-amber-900">“Qualification Required”</span> (such as high-voltage electricals, structural repairs, and specialized plumbing) require taskers to submit accredited trade certifications before bidding.
              </p>
            </div>
            <div className="mt-6 shrink-0 lg:mt-0 lg:ml-8">
              <Link
                href="/register?role=tasker"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy bg-navy px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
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