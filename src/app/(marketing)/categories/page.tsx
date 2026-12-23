import Link from 'next/link';
import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';

export const metadata = {
  title: 'Categories — Task 4 Cash',
};

async function getAllCategories() {
  'use cache';
  cacheLife('hours');
  cacheTag('categories');

  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      isHighRisk: categories.isHighRisk,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));
}

export default async function CategoriesPage() {
  const rows = await getAllCategories();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-navy">Browse categories</h1>
      <p className="mt-1 text-sm text-slate-600">
        Explore the services available on Task 4 Cash.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {rows.map((c) => (
          <Link
            key={c.id}
            href={`/categories/${c.slug}`}
            className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-emerald hover:shadow-sm"
          >
            <p className="text-sm font-semibold text-navy">{c.name}</p>
            {c.description && (
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">{c.description}</p>
            )}
            {c.isHighRisk && (
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-amber">
                Qualification required
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
