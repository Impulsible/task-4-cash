// src/app/(customer)/notifications/notifications-client-view.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bell,
  CheckCheck,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Inbox,
  Wallet,
  Briefcase,
  User,
  Clock,
} from "lucide-react";
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllReadNotifications,
  type DBNotification,
} from "@/actions/notifications";

export function NotificationsClientView({
  initialNotifications,
}: {
  initialNotifications: DBNotification[];
}) {
  const [items, setItems] = React.useState<DBNotification[]>(initialNotifications);
  const [activeTab, setActiveTab] = React.useState<"all" | "unread">("all");
  const [isPending, startTransition] = React.useTransition();

  // Sync state when server components revalidate or stream new notifications
  React.useEffect(() => {
    setItems(initialNotifications);
  }, [initialNotifications]);

  const unreadCount = items.filter((n) => !n.isRead).length;

  const filteredItems = items.filter((item) => {
    if (activeTab === "unread") return !item.isRead;
    return true;
  });

  const handleMarkAsRead = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
    );
    startTransition(async () => {
      await markNotificationAsRead(id);
    });
  };

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    startTransition(async () => {
      await markAllNotificationsAsRead();
    });
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    startTransition(async () => {
      await deleteNotification(id);
    });
  };

  const handleClearAllRead = () => {
    setItems((prev) => prev.filter((item) => !item.isRead));
    startTransition(async () => {
      await clearAllReadNotifications();
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "quote":
      case "offer":
        return (
          <Briefcase className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        );
      case "escrow":
        return (
          <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        );
      case "payout":
      case "payment":
        return (
          <Wallet className="h-5 w-5 text-purple-600 dark:text-purple-400" />
        );
      case "task":
      case "completion":
        return (
          <CheckCircle2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        );
      default:
        return <Bell className="h-5 w-5 text-slate-600 dark:text-slate-400" />;
    }
  };

  const formatTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-NG", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Recently";
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6">
      {/* ── HEADER & GLOBAL BATCH CONTROLS ── */}
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Notification Center
            </h1>
            {unreadCount > 0 && (
              <span
                aria-live="polite"
                className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              >
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            Real-time updates for quotes, task milestones, and escrow releases.
          </p>
        </div>

        {/* Global Batch Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isPending}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-700 shadow-xs transition hover:bg-emerald-50 active:scale-[0.98] disabled:opacity-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          )}

          {items.some((i) => i.isRead) && (
            <button
              type="button"
              onClick={handleClearAllRead}
              disabled={isPending}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-600 shadow-xs transition hover:bg-rose-50 active:scale-[0.98] disabled:opacity-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear read</span>
            </button>
          )}
        </div>
      </header>

      {/* ── ACCESSIBLE TAB SWITCHER ── */}
      <div
        role="tablist"
        aria-label="Notification Filters"
        className="flex items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          id="tab-all"
          aria-controls="panel-notifications"
          aria-selected={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-semibold transition-all active:scale-[0.98] sm:text-sm ${
            activeTab === "all"
              ? "bg-emerald-600 text-white shadow-xs dark:bg-emerald-500"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          All Activity ({items.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-unread"
          aria-controls="panel-notifications"
          aria-selected={activeTab === "unread"}
          onClick={() => setActiveTab("unread")}
          className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-semibold transition-all active:scale-[0.98] sm:text-sm ${
            activeTab === "unread"
              ? "bg-emerald-600 text-white shadow-xs dark:bg-emerald-500"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* ── NOTIFICATIONS FEED LIST ── */}
      <section
        id="panel-notifications"
        role="tabpanel"
        aria-labelledby={activeTab === "all" ? "tab-all" : "tab-unread"}
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center sm:py-20">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Inbox className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
              No notifications to display
            </h2>
            <p className="mt-1.5 max-w-sm text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              When taskers submit bids or milestone payments are secured in
              escrow, you will see alerts here immediately.
            </p>
          </div>
        ) : (
          <ul role="list" className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredItems.map((item) => {
              const isQuote = item.type === "quote" || item.type === "offer";

              const taskerName: string | null =
                typeof item.taskerName === "string" &&
                item.taskerName.trim().length > 0
                  ? item.taskerName
                  : typeof item.metadata?.taskerName === "string" &&
                      item.metadata.taskerName.trim().length > 0
                    ? item.metadata.taskerName
                    : null;

              const taskerImage: string | null =
                typeof item.taskerImage === "string" &&
                item.taskerImage.trim().length > 0
                  ? item.taskerImage
                  : typeof item.metadata?.taskerImage === "string" &&
                      item.metadata.taskerImage.trim().length > 0
                    ? item.metadata.taskerImage
                    : null;

              return (
                <li
                  key={item.id}
                  className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-start sm:justify-between sm:p-5 ${
                    !item.isRead
                      ? "bg-emerald-50/50 dark:bg-emerald-950/20"
                      : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Avatar or Categorized Notification Icon */}
                    <div className="relative shrink-0 mt-0.5">
                      {isQuote && taskerImage ? (
                        <div className="relative h-11 w-11 overflow-hidden rounded-xl ring-2 ring-emerald-500/20">
                          <Image
                            src={taskerImage}
                            alt={taskerName || "Tasker"}
                            width={44}
                            height={44}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                            !item.isRead
                              ? "bg-emerald-100/90 ring-2 ring-emerald-500/20 dark:bg-emerald-900/50"
                              : "bg-slate-100 dark:bg-slate-800"
                          }`}
                        >
                          {getNotificationIcon(item.type)}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {taskerName && isQuote && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                            <User className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Tasker: {taskerName}</span>
                          </span>
                        )}

                        <h3 className="text-sm font-bold leading-snug text-slate-900 dark:text-white sm:text-base">
                          {item.title}
                        </h3>

                        {!item.isRead && (
                          <span
                            title="Unread"
                            className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                        {item.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                        <span className="flex items-center gap-1 text-slate-400 dark:text-slate-500">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatTime(item.createdAt)}</span>
                        </span>

                        {item.link && (
                          <Link
                            href={item.link}
                            className="inline-flex min-h-7 items-center gap-1 font-bold text-emerald-700 transition-colors hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                          >
                            <span>
                              {isQuote ? "Review Proposal" : "View Details"}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Accessible Mobile Touch-Sized Action Buttons */}
                  <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0 shrink-0">
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkAsRead(item.id)}
                        aria-label="Mark notification as read"
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                      >
                        <CheckCheck className="h-5 w-5" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete notification"
                      className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}