import Link from 'next/link';
import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';

async function getHomepageCategories() {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');

  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder))
    .limit(12);
}

export default async function HomePage() {
  const topCategories = await getHomepageCategories();

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight text-[#172B3A] sm:text-5xl">
          Post a task. Get it done.{' '}
          <span className="text-[#087F5B]">Get paid.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
          Task 4 Cash connects customers in Lagos with trusted taskers for
          everyday tasks, skilled services, and professional work.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href="/register"
            className="rounded-lg bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#066347]"
          >
            Post a task
          </Link>
          <Link
            href="/become-a-tasker"
            className="rounded-lg border border-[#F4A340] bg-white px-6 py-3 text-sm font-semibold text-[#172B3A] hover:bg-[#F4A340]/10"
          >
            Earn as a tasker
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-2xl font-bold text-[#172B3A]">Popular categories</h2>
          <Link href="/categories" className="text-sm font-medium text-[#087F5B] hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {topCategories.map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#087F5B] hover:shadow-sm"
            >
              <p className="text-sm font-semibold text-[#172B3A]">{c.name}</p>
              {c.description && (
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{c.description}</p>
              )}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-center text-2xl font-bold text-[#172B3A]">How it works</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#F4A340]">Step 1</p>
            <h3 className="mt-2 text-lg font-semibold text-[#172B3A]">Post your task</h3>
            <p className="mt-2 text-sm text-slate-600">
              Describe what you need, set your budget, and publish. It takes a few minutes.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#F4A340]">Step 2</p>
            <h3 className="mt-2 text-lg font-semibold text-[#172B3A]">Compare offers</h3>
            <p className="mt-2 text-sm text-slate-600">
              Review applications, compare prices and profiles, and pick your tasker.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#F4A340]">Step 3</p>
            <h3 className="mt-2 text-lg font-semibold text-[#172B3A]">Pay securely</h3>
            <p className="mt-2 text-sm text-slate-600">
              Pay through supported providers. Taskers get paid once work is done.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-2xl bg-[#172B3A] px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold">Have a skill? Earn on Task 4 Cash.</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-200">
            Browse open tasks in Lagos and apply to the ones that match your skills.
          </p>
          <Link
            href="/become-a-tasker"
            className="mt-6 inline-block rounded-lg bg-[#F4A340] px-6 py-3 text-sm font-semibold text-[#172B3A] hover:bg-[#e5942e]"
          >
            Start earning
          </Link>
        </div>
      </section>
    </div>
  );
}
