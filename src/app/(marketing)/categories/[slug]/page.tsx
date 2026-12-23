import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cacheLife, cacheTag } from 'next/cache';
import type { Metadata } from 'next';
import { db } from '@/db';
import { categories, tasks } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { TaskCard } from '@/components/shared/task-card';
import { EmptyState } from '@/components/shared/empty-state';

async function getCategoryBySlug(slug: string) {
  'use cache';
  cacheLife('hours');
  cacheTag('categories', `category-${slug}`);

  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);

  return category ?? null;
}

async function getOpenTasksForCategory(categoryId: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('tasks', `category-tasks-${categoryId}`);

  return db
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
    .where(and(eq(tasks.categoryId, categoryId), eq(tasks.status, 'open')))
    .orderBy(desc(tasks.publishedAt))
    .limit(24);
}

async function CategoryContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category || !category.isActive) notFound();

  const openTasks = await getOpenTasksForCategory(category.id);

  return (
    <>
      <div className="mt-4">
        <h1 className="text-3xl font-bold text-[#172B3A]">{category.name}</h1>
        {category.description && (
          <p className="mt-2 text-sm text-slate-600">{category.description}</p>
        )}
        {category.isHighRisk && (
          <p className="mt-3 rounded-lg bg-[#F4A340]/10 px-3 py-2 text-xs text-[#b07317]">
            This category includes regulated or high-risk work. Taskers must provide qualifying credentials before being assigned.
          </p>
        )}
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-[#172B3A]">Open tasks</h2>
        {openTasks.length === 0 ? (
          <EmptyState
            title="No open tasks in this category yet"
            description="Be the first to post one — it only takes a few minutes."
            ctaLabel="Post a task"
            ctaHref="/register"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {openTasks.map((t) => (
              <TaskCard key={t.id} {...t} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function CategorySkeleton() {
  return (
    <>
      <div className="mt-4">
        <div className="h-8 w-64 rounded bg-slate-200" />
        <div className="mt-3 h-4 w-96 rounded bg-slate-100" />
      </div>
      <div className="mt-8">
        <div className="mb-4 h-6 w-32 rounded bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 rounded-xl border border-slate-200 bg-white p-5">
              <div className="h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-full rounded bg-slate-100" />
              <div className="mt-1 h-3 w-5/6 rounded bg-slate-100" />
              <div className="mt-6 h-4 w-1/2 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return {
    title: category
      ? `${category.name} tasks — Task 4 Cash`
      : 'Category not found — Task 4 Cash',
  };
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/categories" className="text-sm text-[#087F5B] hover:underline">
        ← All categories
      </Link>

      <Suspense fallback={<CategorySkeleton />}>
        <CategoryContent params={params} />
      </Suspense>
    </div>
  );
}
