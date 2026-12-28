/* eslint-disable react-hooks/purity */
import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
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
  title: "Portfolio & Proof of Work | Task 4 Cash",
  description:
    "Showcase your photos, videos, and project documentation to prospective Nigerian Customers.",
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
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-28">
      {/* 1. Static Breadcrumb Navigation (Prerendered immediately) */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <li>
            <Link
              href="/dashboard"
              className="flex items-center gap-1 transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Dashboard</span>
            </Link>
          </li>
          <li>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li>
            <Link
              href="/profile"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Tasker Profile
            </Link>
          </li>
          <li>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li
            aria-current="page"
            className="font-semibold text-slate-900 dark:text-white"
          >
            Portfolio Proof
          </li>
        </ol>
      </nav>

      {/* 2. Dynamic Content Streamed Inside Suspense */}
      <Suspense fallback={<PortfolioSkeleton />}>
        <PortfolioAsyncContainer />
      </Suspense>
    </div>
  );
}

async function PortfolioAsyncContainer() {
  const user = await getCurrentUser();

  if (!user?.id) {
    redirect("/login?callbackUrl=/profile/portfolio");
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
    console.error("[Portfolio DB Error]:", error);
  }

  const initialPortfolio: PortfolioItem[] = Array.isArray(rawPortfolio)
    ? (rawPortfolio as Array<Record<string, unknown>>).map((item, index) => {
        const url = (item.url as string) || (item.imageUrl as string) || "";
        let mType: PortfolioMediaType = "image";
        if (
          item.mediaType === "video" ||
          item.mediaType === "document" ||
          item.mediaType === "image"
        ) {
          mType = item.mediaType;
        } else if (
          url.endsWith(".mp4") ||
          url.includes("youtube") ||
          url.includes("youtu.be")
        ) {
          mType = "video";
        } else if (url.endsWith(".pdf") || url.endsWith(".doc")) {
          mType = "document";
        }

        return {
          id: (item.id as string) || `port-${index}-${Date.now()}`,
          title: (item.title as string) || "Completed Job",
          url: url,
          mediaType: mType,
          description: (item.description as string) || "",
          category: (item.category as string) || "",
          completedDate: (item.completedDate as string) || "",
          fileSize: (item.fileSize as string) || "",
        };
      })
    : [];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Sub-Navigation Tabs */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 text-xs font-bold no-scrollbar">
        <Link
          href="/profile"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <User className="h-4 w-4" />
          <span>General Profile</span>
        </Link>

        <Link
          href="/profile/skills"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <Wrench className="h-4 w-4" />
          <span>Skills &amp; Specialties</span>
        </Link>

        <Link
          href="/profile/portfolio"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-white shadow-xs"
        >
          <FolderGit2 className="h-4 w-4" />
          <span>Portfolio Proof</span>
        </Link>

        <Link
          href="/profile/verification"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>NIN Verification</span>
        </Link>

        {/* Same-tab direct navigation */}
        <Link
          href={`/taskers/${user.id}`}
          className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 py-2 text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <span>View Public Page</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Interactive Customer Portfolio Editor */}
      <PortfolioEditorCustomer
        userId={user.id}
        initialPortfolio={initialPortfolio}
      />
    </div>
  );
}

function PortfolioSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6 dark:border-slate-800">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-72 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        </div>
        <div className="h-11 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-4/3 rounded-2xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex items-center justify-center text-slate-300"
          >
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          </div>
        ))}
      </div>
    </div>
  );
}
