import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import PortfolioEditorCustomer from "./portfolio-editor-client";
import {
  Home,
  ChevronRight,
  User,
  Wrench,
  FolderGit2,
  ShieldCheck,
  ArrowRight,
  Loader2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Portfolio & Proof of Work | TASK 4 CASH Lagos",
  description:
    "Showcase your photos, videos, and project documentation to prospective Nigerian clients and increase your quote win rate.",
};

export type PortfolioMediaType = "image" | "video" | "document";

export interface PortfolioItem {
  id: string;
  title: string;
  url: string;
  mediaType: PortfolioMediaType;
  description?: string;
  category?: string;
  completedDate?: string;
  fileSize?: string;
}

export default function TaskerPortfolioPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-28 md:pb-16">
      {/* ── 1. BREADCRUMB NAVIGATION ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <li>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg py-2 px-1 text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:text-white"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600 shrink-0" />
          </li>
          <li>
            <Link
              href="/profile"
              className="inline-flex min-h-11 items-center rounded-lg py-2 px-1 text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:text-white"
            >
              Tasker Profile
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600 shrink-0" />
          </li>
          <li
            aria-current="page"
            className="inline-flex min-h-11 items-center py-2 px-1 font-bold text-slate-900 dark:text-white"
          >
            Portfolio Proof
          </li>
        </ol>
      </nav>

      {/* ── 2. DYNAMIC CONTENT STREAMED INSIDE SUSPENSE ── */}
      <Suspense fallback={<PortfolioSkeleton />}>
        <PortfolioAsyncContainer />
      </Suspense>
    </div>
  );
}

async function PortfolioAsyncContainer() {
  await connection();

  const user = await getCurrentUser();
  if (!user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/profile/portfolio")}`);
  }

  let rawPortfolio: unknown = null;
  try {
    const [userProfile] = await db
      .select({
        portfolio: profiles.portfolio,
      })
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    rawPortfolio = userProfile?.portfolio;
  } catch (error) {
    console.error("[Portfolio DB Read Error]:", error);
  }

  // Handle both stringified JSON and direct parsed arrays safely
  let parsedArray: unknown[] = [];
  if (typeof rawPortfolio === "string") {
    try {
      const parsed = JSON.parse(rawPortfolio);
      if (Array.isArray(parsed)) parsedArray = parsed;
    } catch {
      parsedArray = [];
    }
  } else if (Array.isArray(rawPortfolio)) {
    parsedArray = rawPortfolio;
  }

  const initialPortfolio: PortfolioItem[] = parsedArray.map((rawItem, index) => {
    const item = (rawItem && typeof rawItem === "object" ? rawItem : {}) as Record<
      string,
      unknown
    >;

    const url = String(item.url || item.imageUrl || "").trim();
    let mType: PortfolioMediaType = "image";

    if (
      item.mediaType === "video" ||
      item.mediaType === "document" ||
      item.mediaType === "image"
    ) {
      mType = item.mediaType;
    } else if (
      url.endsWith(".mp4") ||
      url.endsWith(".webm") ||
      url.includes("youtube.com") ||
      url.includes("youtu.be")
    ) {
      mType = "video";
    } else if (
      url.endsWith(".pdf") ||
      url.endsWith(".doc") ||
      url.endsWith(".docx")
    ) {
      mType = "document";
    }

    return {
      id: String(item.id || `port-${index}-${Date.now()}`),
      title: String(item.title || "Completed Job"),
      url,
      mediaType: mType,
      description: item.description ? String(item.description) : "",
      category: item.category ? String(item.category) : "",
      completedDate: item.completedDate ? String(item.completedDate) : "",
      fileSize: item.fileSize ? String(item.fileSize) : "",
    };
  });

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Profile Section Navigation Bar */}
      <nav
        aria-label="Tasker profile management sections"
        className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 text-xs font-bold scrollbar-none"
      >
        <Link
          href="/profile"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-700 transition-colors hover:border-emerald-500 hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
        >
          <User className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>General Profile</span>
        </Link>

        <Link
          href="/profile/skills"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-700 transition-colors hover:border-emerald-500 hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
        >
          <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Skills &amp; Specialties</span>
        </Link>

        <Link
          href="/profile/portfolio"
          aria-current="page"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-white shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <FolderGit2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Portfolio Proof</span>
        </Link>

        <Link
          href="/profile/verification"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-700 transition-colors hover:border-emerald-500 hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-800 dark:bg-navy-900 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>NIN Verification</span>
        </Link>

        {/* Public profile external jump */}
        <Link
          href={`/taskers/${user.id}`}
          className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <span>View Public Page</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </nav>

      {/* Interactive Client Portfolio Editor */}
      <PortfolioEditorCustomer
        userId={user.id}
        initialPortfolio={initialPortfolio}
      />
    </div>
  );
}

/**
 * 1:1 Matching Zero-CLS Loading Skeleton
 */
function PortfolioSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading portfolio items"
      className="space-y-6 sm:space-y-8 animate-pulse"
    >
      {/* Sub-nav Skeleton */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <div className="h-11 w-36 shrink-0 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="h-11 w-44 shrink-0 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="h-11 w-36 shrink-0 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="h-11 w-40 shrink-0 rounded-xl bg-slate-200 dark:bg-navy-800" />
        <div className="ml-auto h-11 w-32 shrink-0 rounded-xl bg-slate-200 dark:bg-navy-800" />
      </div>

      {/* Editor Header Skeleton */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-navy-800">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-lg bg-slate-200 dark:bg-navy-800" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-slate-100 dark:bg-navy-800/60" />
        </div>
        <div className="h-11 w-36 rounded-xl bg-slate-200 dark:bg-navy-800" />
      </div>

      {/* Media Grid Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="aspect-4/3 rounded-2xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-navy-800 flex items-center justify-center text-slate-400"
          >
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          </div>
        ))}
      </div>
    </div>
  );
}