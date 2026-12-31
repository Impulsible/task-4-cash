// src/app/(customer)/my-bookings/page.tsx

import { redirect, RedirectType } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Redirecting to Bookings | Solis Escrow",
  description: "Routing to your active bookings workspace.",
  robots: {
    index: false,
    follow: false,
  },
};

interface RedirectPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Sanitizes and normalizes incoming query parameters for safe redirect forwarding.
 * Strips prototype pollution vectors and ensures clean key-value encoding.
 */
function buildForwardedParams(
  rawParams: Record<string, string | string[] | undefined>
): URLSearchParams {
  const params = new URLSearchParams();

  // Explicitly ensure the customer lands on their active bookings workspace
  params.set("tab", "in_progress");

  const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

  for (const [key, rawValue] of Object.entries(rawParams)) {
    // Skip overridden target tab and potentially malicious keys
    if (key === "tab" || DANGEROUS_KEYS.has(key)) {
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

export default async function CustomerMyBookingsRedirectPage({
  searchParams,
}: RedirectPageProps) {
  const resolvedParams = await searchParams;
  const forwardedParams = buildForwardedParams(resolvedParams);

  const destination = `/dashboard?${forwardedParams.toString()}`;

  // RedirectType.replace prevents mobile users from getting trapped in a back-button loop
  redirect(destination, RedirectType.replace);
}