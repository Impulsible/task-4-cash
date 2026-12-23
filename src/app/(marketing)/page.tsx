import Link from 'next/link';
import Image from 'next/image';
import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/db';
import { categories, tasks } from '@/db/schema';
import { eq, desc, asc } from 'drizzle-orm';
import { formatMoney } from '@/lib/payments/money';
import { getCategoryConfig } from '@/config/marketplace-catalog';
import {
  ShieldCheck,
  CheckCircle2,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  PlusCircle,
  Briefcase,
  Lock,
} from 'lucide-react';

async function getHomepageCategories() {
  'use cache';
  cacheLife('hours');
  cacheTag('homepage', 'categories');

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

    return data;
  } catch (error) {
    console.error('[DATABASE_ERROR] Failed to fetch homepage categories:', error);
    return [];
  }
}

async function getRecentOpenTasks() {
  'use cache';
  cacheLife('minutes');
  cacheTag('homepage', 'tasks');

  try {
    const data = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        currency: tasks.currency,
        city: tasks.city,
        type: tasks.type,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(eq(tasks.status, 'open'))
      .orderBy(desc(tasks.createdAt))
      .limit(4);

    return data;
  } catch (error) {
    console.error('[DATABASE_ERROR] Failed to fetch homepage open tasks:', error);
    return [];
  }
}

export default async function HomePage() {
  const [dbCategories, openTasks] = await Promise.all([
    getHomepageCategories(),
    getRecentOpenTasks(),
  ]);

  // Real database categories only; catalog is used exclusively for verified photography and icons
  const displayCategories = dbCategories.map((c) => ({
    ...c,
    config: c.slug ? getCategoryConfig(c.slug) : undefined,
  }));

  return (
    <main className="min-h-screen bg-cream">
      {/* ── 1. HERO SECTION ── */}
      <section className="relative overflow-hidden bg-navy pt-12 pb-20 text-white sm:pt-16 sm:pb-28">
        {/* Ambient brand radial gradients using Tailwind v4 canonical sizing */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 h-137.5 w-187.5 rounded-full bg-brand/20 blur-[130px]" />
          <div className="absolute top-1/3 right-10 h-87.5 w-87.5 rounded-full bg-gold/15 blur-[110px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="text-center lg:col-span-7 lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/15 px-4 py-1.5 text-xs font-bold text-emerald-300 backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                <span>Verified Task Marketplace in Lagos</span>
              </div>

              <h1 className="mt-6 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl sm:leading-[1.12]">
                Post a task. <br className="hidden sm:inline" />
                Get it done.{' '}
                <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 via-emerald-300 to-gold">
                  Get paid.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Connect with vetted artisans, domestic pros, and freelancers across Lagos.
                Compare offers, hire with confidence, and pay securely through traceable escrow protection.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row lg:justify-start">
                <Link
                  href="/login?redirect=/tasks/create"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-brand px-7 py-4 text-base font-bold text-white shadow-xl shadow-brand/30 transition-all hover:bg-emerald-800 active:scale-[0.98]"
                >
                  <PlusCircle className="h-5 w-5" />
                  <span>Post a Task — Free</span>
                </Link>

                <Link
                  href="/register?role=tasker"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-gold/50 bg-gold/10 px-6 py-4 text-base font-bold text-gold transition-all hover:bg-gold/20 active:scale-[0.98]"
                >
                  <Briefcase className="h-5 w-5 text-gold" />
                  <span>Earn as a Tasker</span>
                </Link>
              </div>

              {/* Honest trust pillars — zero fabricated metrics */}
              <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-800 pt-6 text-left sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-brand mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-white">ID Verification</p>
                    <p className="text-xs text-slate-400">NIN, phone &amp; identity checks</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="h-5 w-5 shrink-0 text-brand mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-white">Escrow Safeguard</p>
                    <p className="text-xs text-slate-400">Funds released upon completion</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-white">Verified Reviews</p>
                    <p className="text-xs text-slate-400">Ratings only after finished work</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Hero Image using Tailwind v4 canonical height */}
            <div className="relative lg:col-span-5">
              <div className="relative mx-auto w-full max-w-md lg:max-w-none">
                <div className="relative h-105 sm:h-120 w-full overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
                  <Image
                    src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=80"
                    alt="Professional artisan delivering verified service in Lagos"
                    fill
                    priority
                    className="object-cover object-center brightness-95"
                    sizes="(max-width: 768px) 100vw, 500px"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/30 to-transparent" />

                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="rounded-2xl border border-white/10 bg-navy/85 p-3.5 backdrop-blur-md">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                          <Lock className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">
                            Secure, Traceable Payments
                          </p>
                          <p className="text-[11px] text-slate-300">
                            Double-entry ledger records every deposit and release
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. SERVICE DISTRICTS ── */}
      <section className="border-y border-slate-200/80 bg-white py-4 shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5 font-bold text-navy">
              <MapPin className="h-4 w-4 text-brand" />
              Serving Lagos Metro:
            </span>
            <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-slate-700">
              <span>Lekki &amp; Ikoyi</span>
              <span className="text-slate-300">•</span>
              <span>Victoria Island</span>
              <span className="text-slate-300">•</span>
              <span>Ikeja &amp; Maryland</span>
              <span className="text-slate-300">•</span>
              <span>Yaba &amp; Surulere</span>
              <span className="text-slate-300">•</span>
              <span>Ajah &amp; Sangotedo</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. POPULAR CATEGORIES (DB ONLY) ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Verified Marketplace
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Popular Services in Lagos
            </h2>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Find help for domestic care, generator repairs, bulk errands, delivery, and digital tasks.
            </p>
          </div>
          <Link
            href="/categories"
            className="group inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:text-emerald-800 transition-colors"
          >
            <span>Explore all categories</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {displayCategories.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h3 className="font-heading text-lg font-bold text-navy">
              Categories are being synchronized
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Service categories will appear here once loaded. You can still post a custom task anytime.
            </p>
            <Link
              href="/login?redirect=/tasks/create"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Post a Task</span>
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayCategories.map((cat) => {
              const config = cat.config;
              const Icon = config?.icon;

              return (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-brand/40 hover:shadow-xl"
                >
                  <div className="relative h-52 w-full overflow-hidden bg-navy">
                    {config?.cardImage ? (
                      <Image
                        src={config.cardImage}
                        alt={cat.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-navy">
                        {Icon && <Icon className="h-12 w-12 text-slate-600" />}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-navy/90 via-navy/30 to-transparent" />

                    {Icon && (
                      <div className="absolute top-3.5 left-3.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/95 text-brand shadow-md">
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                    )}

                    {config?.startingPriceDisplay && (
                      <div className="absolute bottom-3 left-4">
                        <span className="text-[11px] font-medium text-slate-300">
                          Typical starting from{' '}
                          <span className="font-heading font-extrabold text-white text-base">
                            {config.startingPriceDisplay}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-navy transition-colors group-hover:text-brand">
                        {cat.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {cat.description ||
                          config?.description ||
                          `Hire background-checked artisans and taskers for ${cat.name.toLowerCase()} in Lagos.`}
                      </p>

                      {config?.popularSubServices && config.popularSubServices.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {config.popularSubServices.slice(0, 3).map((sub, i) => (
                            <span
                              key={i}
                              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                            >
                              {sub}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-brand group-hover:text-emerald-800">
                      <span>Browse Tasks &amp; Taskers</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 4. HOW IT WORKS ── */}
      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Simple &amp; Transparent
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-navy sm:text-3xl">
              Get Work Done in 3 Simple Steps
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-slate-200/80 bg-cream p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-heading text-lg font-black text-white">
                1
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-navy">Post your task</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Describe what you need done, your location in Lagos, and your budget. Posting is 100% free.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-cream p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-heading text-lg font-black text-white">
                2
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-navy">Compare and hire</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Review verified tasker credentials, ratings, and quotes. Select the best match for your needs.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-cream p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-heading text-lg font-black text-white">
                3
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-navy">Confirm and pay</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Funds are held in escrow and only released to the tasker when you inspect and approve the work.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. RECENT OPEN TASKS (DB ONLY) ── */}
      <section className="bg-navy py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Live Marketplace
              </span>
              <h2 className="mt-1 font-heading text-2xl font-extrabold text-white sm:text-3xl">
                Recently Posted Tasks
              </h2>
            </div>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-cream transition-colors hover:bg-slate-700"
            >
              <span>Explore All Tasks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {openTasks.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-12 text-center">
              <h3 className="font-heading text-lg font-bold text-white">
                No open tasks right now
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                Be the first to post an open task in Lagos, or join as a tasker to get notified as work arrives.
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login?redirect=/tasks/create"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Post the First Task</span>
                </Link>
                <Link
                  href="/register?role=tasker"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-6 py-3 text-sm font-bold text-white hover:bg-slate-700"
                >
                  <span>Become a Tasker</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {openTasks.map((task) => {
                const currency = task.currency ?? 'NGN';

                // Correct budget rendering avoiding duplicated bounds
                const budgetFormatted =
                  task.budgetMin && task.budgetMax
                    ? task.budgetMin === task.budgetMax
                      ? formatMoney(task.budgetMin, currency)
                      : `${formatMoney(task.budgetMin, currency)} – ${formatMoney(task.budgetMax, currency)}`
                    : task.budgetMin
                      ? `From ${formatMoney(task.budgetMin, currency)}`
                      : 'Open to offers';

                // Human-friendly task type badge
                const taskTypeLabel = task.type === 'physical' ? 'On-site' : 'Remote';

                return (
                  <Link
                    key={task.id}
                    href={`/tasks/${task.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-5 transition-all duration-200 hover:border-brand/60 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 font-medium capitalize">
                          <MapPin className="h-3.5 w-3.5 text-brand" />
                          {task.city || 'Lagos'}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                          {taskTypeLabel}
                        </span>
                      </div>

                      <h3 className="mt-3 font-heading text-base font-bold text-white transition-colors group-hover:text-emerald-300 line-clamp-2">
                        {task.title}
                      </h3>

                      <p className="mt-2 text-xs leading-relaxed text-slate-400 line-clamp-2">
                        {task.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          Budget
                        </span>
                        <p className="font-heading text-sm font-black text-gold tabular-nums">
                          {budgetFormatted}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-brand/20 px-2.5 py-1 text-xs font-bold text-emerald-300 transition-all group-hover:bg-brand group-hover:text-white">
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

      {/* ── 6. DUAL CALL TO ACTION ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Customer CTA using Tailwind v4 canonical min-height */}
          <div className="relative flex min-h-90 flex-col justify-between overflow-hidden rounded-3xl bg-navy p-8 text-white shadow-xl sm:p-10">
            <Image
              src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80"
              alt="Customer booking a task"
              fill
              className="object-cover opacity-20"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            <div className="relative z-10">
              <span className="inline-block rounded-full border border-brand/30 bg-brand/20 px-3.5 py-1 text-xs font-bold text-emerald-300">
                Need Something Done?
              </span>
              <h3 className="mt-4 font-heading text-2xl font-extrabold text-white sm:text-3xl">
                Get reliable help for your home or business.
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
                Post any errand, repair, cleaning, or professional gig. Receive offers and pick the best person for the job.
              </p>
            </div>
            <div className="relative z-10 mt-8">
              <Link
                href="/login?redirect=/tasks/create"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-emerald-800 active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Post a Task Now</span>
              </Link>
            </div>
          </div>

          {/* Tasker CTA using Tailwind v4 canonical min-height */}
          <div className="relative flex min-h-90 flex-col justify-between overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl sm:p-10">
            <Image
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80"
              alt="Skilled professional artisan in Nigeria"
              fill
              className="object-cover opacity-20"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            <div className="relative z-10">
              <span className="inline-block rounded-full border border-gold/30 bg-gold/20 px-3.5 py-1 text-xs font-black uppercase tracking-wide text-gold">
                Earn on Your Terms
              </span>
              <h3 className="mt-4 font-heading text-2xl font-extrabold text-white sm:text-3xl">
                Have a trade, skill, or vehicle?
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
                Find flexible earning opportunities across Lagos matching your expertise. Set your own rates and receive direct bank payouts.
              </p>
            </div>
            <div className="relative z-10 mt-8">
              <Link
                href="/register?role=tasker"
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3.5 text-sm font-bold text-navy transition-all hover:bg-amber-400 active:scale-[0.98]"
              >
                <Briefcase className="h-4 w-4 text-navy" />
                <span>Join as a Tasker</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}