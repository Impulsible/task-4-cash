import { redirect } from "next/navigation";

interface RedirectPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TaskerMyBookingsRedirectPage({
  searchParams,
}: RedirectPageProps) {
  const resolvedParams = await searchParams;

  const params = new URLSearchParams();
  params.set("tab", "active_bookings"); // Default active tab for tasker

  Object.entries(resolvedParams).forEach(([key, value]) => {
    if (key !== "tab" && typeof value === "string" && value.trim()) {
      params.set(key, value);
    }
  });

  redirect(`/tasker/dashboard?${params.toString()}`);
}