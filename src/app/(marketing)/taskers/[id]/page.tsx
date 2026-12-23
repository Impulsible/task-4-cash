import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { cacheLife, cacheTag } from 'next/cache';
import type { Metadata } from 'next';
import { db } from '@/db';
import { users, profiles, taskerProfiles, reviews } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';

async function getTaskerProfile(id: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('taskers', `tasker-${id}`);

  const [row] = await db
    .select({
      userId: users.id,
      name: users.name,
      bio: profiles.bio,
      city: profiles.city,
      state: profiles.state,
      skills: profiles.skills,
      portfolio: profiles.portfolio,
      averageRating: profiles.averageRating,
      totalReviews: profiles.totalReviews,
      completedTasksCount: profiles.completedTasksCount,
      headline: taskerProfiles.headline,
      hourlyRate: taskerProfiles.hourlyRate,
      currency: taskerProfiles.currency,
      languages: taskerProfiles.languages,
      yearsExperience: taskerProfiles.yearsExperience,
      isVerified: taskerProfiles.isVerified,
    })
    .from(users)
    .innerJoin(profiles, eq(users.id, profiles.userId))
    .innerJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
    .where(eq(users.id, id))
    .limit(1);

  return row ?? null;
}

async function getTaskerReviews(id: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('reviews', `tasker-reviews-${id}`);

  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      authorName: users.name,
    })
    .from(reviews)
    .leftJoin(users, eq(reviews.authorId, users.id))
    .where(and(eq(reviews.targetId, id), eq(reviews.isVisible, 'true')))
    .orderBy(desc(reviews.createdAt))
    .limit(5);
}

async function TaskerContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await getTaskerProfile(id);
  if (!row) notFound();

  const recentReviews = await getTaskerReviews(id);

  return (
    <>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy text-2xl font-semibold text-white">
            {(row.name ?? '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-navy">{row.name ?? 'Tasker'}</h1>
              {row.isVerified && (
                <span className="rounded-full bg-emerald/10 px-2 py-0.5 text-xs font-semibold text-emerald">
                  Verified
                </span>
              )}
            </div>
            {row.headline && (
              <p className="mt-1 text-sm text-slate-600">{row.headline}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
              <span>⭐ {Number(row.averageRating).toFixed(1)} ({row.totalReviews} reviews)</span>
              <span>{row.completedTasksCount} tasks completed</span>
              {row.yearsExperience > 0 && <span>{row.yearsExperience} yrs experience</span>}
            </div>
          </div>
        </div>

        {row.bio && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">About</p>
            <p className="mt-2 whitespace-pre-line text-sm text-slate">{row.bio}</p>
          </div>
        )}

        {row.skills.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skills</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {row.skills.map((skill) => (
                <span key={skill} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {row.portfolio.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Portfolio</p>
            <ul className="mt-2 space-y-2 text-sm">
              {row.portfolio.map((item, i) => (
                <li key={i}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald hover:underline"
                  >
                    {item.title}
                  </a>
                  {item.description && <span className="text-slate-500"> — {item.description}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {recentReviews.length > 0 && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-navy">Recent reviews</h2>
          <ul className="mt-4 space-y-4">
            {recentReviews.map((r) => (
              <li key={r.id} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-navy">{r.authorName ?? 'Customer'}</span>
                  <span className="text-amber">
                    {'★'.repeat(r.rating)}
                    {'☆'.repeat(5 - r.rating)}
                  </span>
                </div>
                {r.comment && <p className="mt-1 text-sm text-slate-600">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function TaskerSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 rounded-full bg-slate-200" />
        <div className="flex-1">
          <div className="h-6 w-1/2 rounded bg-slate-200" />
          <div className="mt-2 h-4 w-3/4 rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-6 h-4 w-1/4 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-full rounded bg-slate-100" />
      <div className="mt-1 h-3 w-5/6 rounded bg-slate-100" />
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const row = await getTaskerProfile(id);
  return {
    title: row ? `${row.name ?? 'Tasker'} — Task 4 Cash` : 'Tasker — Task 4 Cash',
  };
}

export default function TaskerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Suspense fallback={<TaskerSkeleton />}>
        <TaskerContent params={params} />
      </Suspense>
    </div>
  );
}
