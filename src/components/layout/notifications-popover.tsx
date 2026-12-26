"use client";

import * as React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

export interface NotificationsPopoverProps {
  role?: "customer" | "tasker" | string;
  unreadCount?: number;
}

export function NotificationsPopover({
  role = "customer",
  unreadCount = 0,
}: NotificationsPopoverProps) {
  const notificationHref = role === "tasker" ? "/tasker/notifications" : "/notifications";

  return (
    <Link
      href={notificationHref}
      className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-9 min-w-9 sm:min-h-10 sm:min-w-10 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
      aria-label="View notifications"
    >
      <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
      {unreadCount > 0 && (
        <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
        </span>
      )}
    </Link>
  );
}

export default NotificationsPopover;