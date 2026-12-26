/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Briefcase,
  Clock,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  CheckCheck,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import {
  markAllNotificationsAsRead,
  getUserNotifications,
  type DBNotification,
} from "@/actions/notifications";

export interface NotificationsPopoverProps {
  role?: "customer" | "tasker" | string;
  unreadCount?: number;
}

export function NotificationsPopover({
  role = "customer",
  unreadCount = 0,
}: NotificationsPopoverProps): React.JSX.Element {
  const [open, setOpen] = React.useState(false);

  // Sync count directly during render if server prop updates (React recommended pattern)
  const [prevUnreadCount, setPrevUnreadCount] = React.useState(unreadCount);
  const [count, setCount] = React.useState(unreadCount);

  if (prevUnreadCount !== unreadCount) {
    setPrevUnreadCount(unreadCount);
    setCount(unreadCount);
  }

  const [items, setItems] = React.useState<DBNotification[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const popoverRef = React.useRef<HTMLDivElement>(null);

  const isTasker = role === "tasker";

  // Function to refresh notifications from database
  const refreshNotifications = React.useCallback(async () => {
    try {
      const data = await getUserNotifications();
      setItems(data.slice(0, 5));
      const unreadTotal = data.filter((n) => !n.isRead).length;
      setCount(unreadTotal);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    }
  }, []);

  // Background polling every 30 seconds for live notification updates
  React.useEffect(() => {
    const interval = setInterval(() => {
      refreshNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshNotifications]);

  // Fetch when opening the popover dropdown
  const togglePopover = () => {
    const nextState = !open;
    setOpen(nextState);

    if (nextState) {
      setLoading(true);
      refreshNotifications().finally(() => {
        setLoading(false);
      });
    }
  };

  // Close when clicking outside or pressing Escape
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleMarkAllRead = () => {
    setCount(0);
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    startTransition(async () => {
      try {
        await markAllNotificationsAsRead();
      } catch (err) {
        console.error("Failed to mark notifications as read:", err);
      }
    });
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      {/* NOTIFICATION TRIGGER BUTTON WITH LIVE BADGE */}
      <button
        type="button"
        onClick={togglePopover}
        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-9 min-w-9 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
        aria-label="View notifications"
        aria-expanded={open}
      >
        <Bell className="w-5 h-5" />

        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-4.5 h-4.5 px-1 bg-emerald-600 text-white text-[10px] font-black rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm z-10 pointer-events-none animate-in fade-in zoom-in duration-200">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {/* MOBILE BACKDROP (< sm screens) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 dark:bg-black/50 backdrop-blur-xs sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* NOTIFICATIONS POPOVER CARD */}
      {open && (
        <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full mt-2 sm:w-80 max-w-sm sm:max-w-80 mx-auto sm:mx-0 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-wider text-slate-800 dark:text-white uppercase">
                {isTasker ? "Artisan Alerts" : "Notifications"}
              </span>
              {count > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {count} new
                </span>
              )}
            </div>

            {count > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={isPending}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Checking notifications...
              </div>
            ) : items.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  All caught up!
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {isTasker
                    ? "You will be alerted here when customers quote or message you."
                    : "You will be notified here when an artisan quotes on your task."}
                </p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 transition-colors ${
                    !item.isRead
                      ? "bg-emerald-50/40 dark:bg-emerald-950/20"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                      {isTasker ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : item.type === "quote" ? (
                        <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ShoppingBag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                      {item.link && (
                        <Link
                          href={item.link}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 mt-1.5 transition-colors"
                        >
                          <span>View Details</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer View All Link */}
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-center">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <span>View All Notifications</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationsPopover;