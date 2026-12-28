import { redirect } from "next/navigation";

interface RedirectPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CustomerMyBookingsRedirectPage({
  searchParams,
}: RedirectPageProps) {
  const resolvedParams = await searchParams;

  // Forward any existing query parameters (search query, pagination, etc.)
  const params = new URLSearchParams();
  params.set("tab", "in_progress"); // Route Customer to their active bookings tab

  Object.entries(resolvedParams).forEach(([key, value]) => {
    if (key !== "tab" && typeof value === "string" && value.trim()) {
      params.set(key, value);
    }
  });

  redirect(`/dashboard?${params.toString()}`);
}
