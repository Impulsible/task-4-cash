// src/app/(tasker)/my-bookings/page.tsx
import { redirect, RedirectType } from "next/navigation";
import { connection } from "next/server";

interface TaskerMyBookingsRedirectPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Maps legacy or explicit status queries to dashboard tab keys
 */
function resolveTaskerTab(
  tabParam: string | string[] | undefined,
  statusParam: string | string[] | undefined,
): string {
  const rawTab = Array.isArray(tabParam) ? tabParam[0] : tabParam;
  if (rawTab && typeof rawTab === "string" && rawTab.trim()) {
    return rawTab.trim();
  }

  const rawStatus = Array.isArray(statusParam) ? statusParam[0] : statusParam;
  if (rawStatus && typeof rawStatus === "string") {
    const normalized = rawStatus.toLowerCase().trim();
    if (normalized === "completed") return "completed";
    if (normalized === "awaiting_payment") return "pending_escrow";
    if (normalized === "in_progress" || normalized === "confirmed") {
      return "active_bookings";
    }
  }

  return "active_bookings";
}

export default async function TaskerMyBookingsRedirectPage({
  searchParams,
}: TaskerMyBookingsRedirectPageProps) {
  await connection();
  const resolvedParams = await searchParams;

  const targetTab = resolveTaskerTab(resolvedParams.tab, resolvedParams.status);
  const params = new URLSearchParams();
  params.set("tab", targetTab);

  // Preserve all remaining query parameters (handling both strings and string arrays)
  for (const [key, value] of Object.entries(resolvedParams)) {
    if (key === "tab") continue;

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) {
        params.set(key, trimmed);
      }
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "string") {
          const trimmed = item.trim();
          if (trimmed) {
            params.append(key, trimmed);
          }
        }
      }
    }
  }

  // Use RedirectType.replace to prevent back-button bounce loops
  redirect(`/tasker/dashboard?${params.toString()}`, RedirectType.replace);
}