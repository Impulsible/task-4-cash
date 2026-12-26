import * as React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserNotifications } from "@/actions/notifications";
import { NotificationsClientView } from "./notifications-client-view";

export const metadata = {
  title: "Notifications | Task4Cash",
  description: "View and manage all real-time task alerts, quotes, and escrow payments.",
};

export default async function NotificationsPage() {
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