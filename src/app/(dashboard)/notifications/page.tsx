import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserNotifications } from "@/actions/notifications";
import { NotificationsClientView } from "./notifications-client-view";

export const metadata = {
  title: "Notifications | Task4Cash",
  description: "View and manage all real-time task alerts, quotes, and escrow payments.",
};

function NotificationsSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-pulse">
      <div className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
      <div className="flex gap-2">
        <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function NotificationsDataLoader() {
  // Signals dynamic request-time rendering safely within Suspense
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?callbackUrl=/notifications");
  }

  // Fetch real notifications directly from PostgreSQL
  const dbNotifications = await getUserNotifications();

  return (
    <NotificationsClientView
      key={dbNotifications.map((n) => n.id).join(",")}
      initialNotifications={dbNotifications}
    />
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<NotificationsSkeleton />}>
      <NotificationsDataLoader />
    </Suspense>
  );
}