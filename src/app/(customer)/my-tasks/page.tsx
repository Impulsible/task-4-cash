// src/app/(customer)/my-tasks/page.tsx

import { redirect, RedirectType } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Redirecting to My Tasks | Solis Escrow",
  description: "Routing to your tasks and escrow management dashboard.",
  robots: {
    index: false,
    follow: false,
  },
};

interface MyTasksRedirectProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Normalizes legacy status queries into standardized dashboard tab keys
 */
function normalizeTabParam(rawTabOrStatus: string | undefined): string | null {
  if (!rawTabOrStatus) return null;
  const cleaned = rawTabOrStatus.trim().toLowerCase();

  const STATUS_TO_TAB_MAP: Record<string, string> = {
    open: "open",
    assigned: "in_progress",
    in_progress: "in_progress",
    under_review: "in_progress",
    submitted: "in_progress",
    completed: "completed",
    closed: "completed",
    cancelled: "cancelled",
    draft: "drafts",
    drafts: "drafts",
  };

  return STATUS_TO_TAB_MAP[cleaned] || cleaned;
}

/**
 * Sanitizes and forwards all existing query parameters to preserve pagination, filters, and searches
 */
function buildDashboardParams(
  rawParams: Record<string, string | string[] | undefined>
): URLSearchParams {
  const params = new URLSearchParams();

  const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

  // 1. Resolve and normalize primary tab filter (preferring 'tab' over legacy 'status')
  const rawTab =
    typeof rawParams.tab === "string"
      ? rawParams.tab
      : typeof rawParams.status === "string"
        ? rawParams.status
        : undefined;

  const normalizedTab = normalizeTabParam(rawTab);
  if (normalizedTab) {
    params.set("tab", normalizedTab);
  }

  // 2. Forward all other legitimate query parameters (q, page, sort, categories, etc.)
  for (const [key, rawValue] of Object.entries(rawParams)) {
    if (key === "tab" || key === "status" || DANGEROUS_KEYS.has(key)) {
      continue;
    }

    const sanitizedKey = key.trim();
    if (!sanitizedKey) continue;

    if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (trimmed) {
        params.set(sanitizedKey, trimmed);
      }
    } else if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (typeof item === "string") {
          const trimmed = item.trim();
          if (trimmed) {
            params.append(sanitizedKey, trimmed);
          }
        }
      }
    }
  }

  return params;
}

export default async function MyTasksPage({
  searchParams,
}: MyTasksRedirectProps) {
  const resolvedParams = await searchParams;
  const forwardedParams = buildDashboardParams(resolvedParams);

  const queryString = forwardedParams.toString();
  const destination = queryString ? `/dashboard?${queryString}` : "/dashboard";

  // RedirectType.replace prevents mobile users from getting trapped in back-button bounce loops
  redirect(destination, RedirectType.replace);
}