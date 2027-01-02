import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, users, taskerProfiles, reviews } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  CreateTaskForm,
  DirectTaskerItem,
} from "@/components/forms/create-task-form";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Post a Task | TASK 4 CASH Lagos",
  description:
    "Post your task to get quotes from verified Lagos taskers or re-hire a trusted professional.",
};

interface PageProps {
  searchParams: Promise<{
    template?: string;
    category?: string;
    directTaskerId?: string;
    taskerId?: string;
  }>;
}

function CreateTaskSkeleton() {
  return (
    <div className="mx-auto max-w-4xl w-full px-3.5 sm:px-6 lg:px-8 py-10 flex flex-col items-center justify-center min-h-[40vh] space-y-3">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      <p className="text-xs font-semibold text-slate-500">
        Loading task workspace...
      </p>
    </div>
  );
}

async function CreateTaskContent({ searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const resolvedParams = await searchParams;
  const template = resolvedParams.template;
  const category = resolvedParams.category;
  const targetTaskerId =
    resolvedParams.directTaskerId || resolvedParams.taskerId;

  // 1. Fetch categories
  let allCategories: { id: string; name: string; slug?: string }[] = [];
  try {
    allCategories = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(categories)
      .orderBy(categories.name);
  } catch (err) {
    console.warn("[CreateTaskPage] Categories fetch fallback:", err);
  }

  if (allCategories.length === 0) {
    allCategories = [
      { id: "home-cleaning", name: "Home Cleaning", slug: "home-cleaning" },
      { id: "plumbing", name: "Plumbing", slug: "plumbing" },
      { id: "electrical", name: "Electrical Repair", slug: "electrical" },
      { id: "painting", name: "Painting & Decorating", slug: "painting" },
      { id: "moving", name: "Moving & Delivery", slug: "moving" },
      { id: "carpentry", name: "Carpentry & Furniture", slug: "carpentry" },
      { id: "ac-repair", name: "AC & Refrigeration", slug: "ac-repair" },
      { id: "other", name: "General / Other", slug: "other" },
    ];
  }

  // 2. Fetch Direct Tasker Details if re-hiring
  let directTasker: DirectTaskerItem | null = null;

  if (targetTaskerId) {
    try {
      const [taskerRow] = await db
        .select({
          id: users.id,
          name: users.name,
          image: users.image,
          headline: taskerProfiles.headline,
          isVerified: taskerProfiles.isVerified,
        })
        .from(users)
        .leftJoin(taskerProfiles, eq(users.id, taskerProfiles.userId))
        .where(eq(users.id, targetTaskerId))
        .limit(1);

      if (taskerRow) {
        let completedCount = 0;
        let avgRating: number | undefined = undefined;
        let reviewCount = 0;

        // Fetch completed jobs count
        try {
          const taskCountRes = (await db.execute(sql`
            SELECT COUNT(*)::int as count 
            FROM tasks 
            WHERE (assigned_to_id = ${targetTaskerId}::uuid OR assigned_to_id::text = ${targetTaskerId})
              AND status = 'completed';
          `)) as any;
          const tRow = taskCountRes.rows ? taskCountRes.rows[0] : taskCountRes[0];
          if (tRow?.count != null) {
            completedCount = Number(tRow.count);
          } else {
            // Also check bookings table if tasks table is not used
            const bookingCountRes = (await db.execute(sql`
              SELECT COUNT(*)::int as count 
              FROM bookings 
              WHERE (tasker_id = ${targetTaskerId}::uuid OR tasker_id::text = ${targetTaskerId})
                AND status = 'completed';
            `)) as any;
            const bRow = bookingCountRes.rows ? bookingCountRes.rows[0] : bookingCountRes[0];
            if (bRow?.count != null) completedCount = Number(bRow.count);
          }
        } catch (e) {
          console.warn("[CreateTaskPage] Completed count query fallback:", e);
        }

        // Fetch Reviews using targetId and isVisible = 'true'
        try {
          const [reviewStat] = await db
            .select({
              avgRating: sql<number | null>`AVG(${reviews.rating})::float`,
              reviewCount: sql<number>`COUNT(${reviews.id})::int`,
            })
            .from(reviews)
            .where(
              and(
                eq(reviews.targetId, targetTaskerId),
                eq(reviews.isVisible, "true")
              )
            );

          if (reviewStat) {
            const count = Number(reviewStat.reviewCount || 0);
            reviewCount = count;
            if (count > 0 && reviewStat.avgRating != null) {
              avgRating = Math.round(Number(reviewStat.avgRating) * 10) / 10;
            }
          }
        } catch {
          // SQL Fallback targeting target_id
          try {
            const reviewsRes = (await db.execute(sql`
              SELECT 
                AVG(rating)::float as "avgRating",
                COUNT(*)::int as "reviewCount"
              FROM reviews 
              WHERE (target_id = ${targetTaskerId}::uuid OR target_id::text = ${targetTaskerId})
                AND is_visible = 'true';
            `)) as any;
            const rRow = reviewsRes.rows ? reviewsRes.rows[0] : reviewsRes[0];
            if (rRow) {
              const count = Number(rRow.reviewCount || 0);
              reviewCount = count;
              if (count > 0 && rRow.avgRating != null) {
                avgRating = Math.round(Number(rRow.avgRating) * 10) / 10;
              }
            }
          } catch (sqlErr) {
            console.warn("[CreateTaskPage] Review query error:", sqlErr);
          }
        }

        directTasker = {
          id: taskerRow.id,
          name: taskerRow.name || "Verified Professional",
          image: taskerRow.image ?? null,
          headline: taskerRow.headline ?? "Experienced Lagos Tasker",
          rating: avgRating, // Remains undefined if reviewCount is 0
          reviewsCount: reviewCount,
          completedTasksCount: completedCount,
          isVerified: Boolean(taskerRow.isVerified ?? true),
        };
      }
    } catch (err) {
      console.warn("[CreateTaskPage] Could not load direct re-hire profile:", err);
    }
  }

  return (
    <div className="mx-auto max-w-4xl w-full px-3.5 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
      <CreateTaskForm
        categories={allCategories}
        initialTemplate={template}
        initialCategory={category}
        directTasker={directTasker}
      />
    </div>
  );
}

export default function CreateTaskPage(props: PageProps) {
  return (
    <Suspense fallback={<CreateTaskSkeleton />}>
      <CreateTaskContent {...props} />
    </Suspense>
  );
}