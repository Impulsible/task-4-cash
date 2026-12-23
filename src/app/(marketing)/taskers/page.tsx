import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/db';
import { profiles, users, taskerProfiles } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { TaskerCard } from '@/components/shared/tasker-card';
import { EmptyState } from '@/components/shared/empty-state';

export const metadata = {
  title: 'Find taskers — Task 4 Cash',
};

async function getTaskers() {
  'use cache';
  cacheLife('minutes');
  cacheTag('taskers');

  return db
    .select({
      userId: users.id,
      name: users.name,
      headline: taskerProfiles.headline,
      averageRating: profiles.averageRating,
      totalReviews: profiles.totalReviews,
      completedTasksCount: profiles.completedTasksCount,
      skills: profiles.skills,
      isVerified: taskerProfiles.isVerified,
    })
    .from(users)
    .innerJoin(profiles, eq(users.id, profiles.userId))
    .innerJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
    .where(and(eq(profiles.isTasker, true)))
    .orderBy(desc(profiles.averageRating), desc(profiles.completedTasksCount))
    .limit(36);
}

export default async function TaskersPage() {
  const rows = await getTaskers();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-[#172B3A]">Find a tasker</h1>
      <p className="mt-1 text-sm text-slate-600">
        Discover skilled professionals ready to help across Lagos.
      </p>

      <div className="mt-8">
        {rows.length === 0 ? (
          <EmptyState
            title="No taskers listed yet"
            description="Taskers are onboarding now. Check back soon or sign up to be one of the first."
            ctaLabel="Become a tasker"
            ctaHref="/become-a-tasker"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => (
              <TaskerCard key={r.userId} {...r} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
