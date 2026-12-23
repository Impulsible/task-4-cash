import { Suspense } from 'react';
import Link from 'next/link';
import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/db';
import { tasks, categories } from '@/db/schema';
import { eq, and, or, ilike, gte, lte, desc, asc, sql, SQL } from 'drizzle-orm';
import { TaskCard } from '@/components/shared/task-card';
import { EmptyState } from '@/components/shared/empty-state';

export const metadata = {
  title: 'Browse tasks — Task 4 Cash',
  description: 'Discover open tasks in Lagos and apply to ones that match your skills.',
};

const PAGE_SIZE = 12;

interface SearchParams {
  q?: string;
  category?: string;
  city?: string;
  min?: string;
  max?: string;
  sort?: string;
  page?: string;
}

// ---- Cached data helpers (no request-bound reads inside) ----

async function getTasksPage(args: {
  q: string;
  category: string;
  city: string;
  min: string;
  max: string;
  sort: string;
  page: number;
}) {
  'use cache';
  cacheLife('minutes');
  cacheTag('tasks');

  const { q, category: categorySlug, city, min, max, sort, page } = args;
  const offset = (page - 1) * PAGE_SIZE;

  const conditions: SQL[] = [eq(tasks.status, 'open')];

  if (q) {
    const like = `%${q}%`;
    conditions.push(or(ilike(tasks.title, like), ilike(tasks.description, like))!);
  }
  if (city) conditions.push(ilike(tasks.city, `%${city}%`));
  if (min) {
    const minVal = Number(min);
    if (!Number.isNaN(minVal)) conditions.push(gte(tasks.budgetMax, minVal));
  }
  if (max) {
    const maxVal = Number(max);
    if (!Number.isNaN(maxVal)) conditions.push(lte(tasks.budgetMin, maxVal));
  }
  if (categorySlug) {
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, categorySlug))
      .limit(1);
    if (cat) {
      conditions.push(eq(tasks.categoryId, cat.id));
    } else {
      conditions.push(eq(tasks.id, '00000000-0000-0000-0000-000000000000'));
    }
  }

  const where = and(...conditions);
  const orderBy =
    sort === 'budget_high'
      ? desc(tasks.budgetMax)
      : sort === 'budget_low'
      ? asc(tasks.budgetMin)
      : desc(tasks.publishedAt);

  const [rows, countRow] = await Promise.all([
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        budgetMin: tasks.budgetMin,
        budgetMax: tasks.budgetMax,
        currency: tasks.currency,
        city: tasks.city,
        status: tasks.status,
        publishedAt: tasks.publishedAt,
        categoryName: categories.name,
      })
      .from(tasks)
      .leftJoin(categories, eq(tasks.categoryId, categories.id))
      .where(where)
      .orderBy(orderBy)
      .limit(PAGE_SIZE)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(tasks).where(where),
  ]);

  return { rows, total: countRow[0]?.count ?? 0 };
}

async function getAllCategoriesLite() {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');

  return db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));
}

// ---- Dynamic result section (reads searchParams, wrapped in Suspense below) ----

async function TasksResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const { rows, total } = await getTasksPage({
    q: sp.q ?? '',
    category: sp.category ?? '',
    city: sp.city ?? '',
    min: sp.min ?? '',
    max: sp.max ?? '',
    sort: sp.sort ?? '',
    page,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function buildUrl(overrides: Partial<SearchParams>) {
    const params = new URLSearchParams();
    const merged: SearchParams = { ...sp, ...overrides };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    const qs = params.toString();
    return qs ? `/tasks?${qs}` : '/tasks';
  }

  return (
    <>
      <p className="mb-4 text-sm text-slate-600">
        {total} open {total === 1 ? 'task' : 'tasks'} in Lagos
      </p>

      {rows.length === 0 ? (
        <EmptyState
          title="No tasks match your filters"
          description="Try adjusting your search, or check back soon — new tasks are added regularly."
          ctaLabel="Clear filters"
          ctaHref="/tasks"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((task) => (
            <TaskCard key={task.id} {...task} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          {page > 1 && (
            <Link
              href={buildUrl({ page: String(page - 1) })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-white"
            >
              Previous
            </Link>
          )}
          <span className="px-3 py-2 text-sm text-slate-600">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={buildUrl({ page: String(page + 1) })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-white"
            >
              Next
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div>
      <div className="mb-4 h-4 w-32 rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-40 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-full rounded bg-slate-100" />
            <div className="mt-1 h-3 w-5/6 rounded bg-slate-100" />
            <div className="mt-6 h-4 w-1/2 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Static shell ----

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const allCategories = await getAllCategoriesLite();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[#172B3A]">Browse tasks</h1>
        <p className="mt-1 text-sm text-slate-600">Open tasks in Lagos</p>
      </div>

      <form
        method="GET"
        action="/tasks"
        className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          name="q"
          placeholder="Search tasks"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm lg:col-span-2"
        />
        <select
          name="category"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {allCategories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="sort"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Newest first</option>
          <option value="budget_high">Budget: high to low</option>
          <option value="budget_low">Budget: low to high</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066347]"
        >
          Apply filters
        </button>
      </form>

      <Suspense fallback={<ResultsSkeleton />}>
        <TasksResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
