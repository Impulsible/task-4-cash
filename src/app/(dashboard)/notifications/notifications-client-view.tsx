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
  const [items, setItems] =
    React.useState<DBNotification[]>(initialNotifications);
  const [activeTab, setActiveTab] = React.useState<"all" | "unread">("all");
  const [isPending, startTransition] = React.useTransition();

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
          <Briefcase className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        );
      case "escrow":
        return (
          <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        );
      case "payout":
      case "payment":
        return (
          <Wallet className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        );
      case "task":
      case "completion":
        return (
          <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        );
      default:
        return <Bell className="w-5 h-5 text-slate-600 dark:text-slate-400" />;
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
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Notification Center
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time updates for tasker quotes, task proposals, and escrow
            payouts.
          </p>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}

          {items.some((i) => i.isRead) && (
            <button
              type="button"
              onClick={handleClearAllRead}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear read</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === "all"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
          }`}
        >
          All Activity ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("unread")}
          className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === "unread"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {filteredItems.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              No notifications yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
              When taskers submit bids or clients fund escrow, you will be
              notified immediately.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isQuote = item.type === "quote" || item.type === "offer";

            // Safe string extraction with fallback checks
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
              <div
                key={item.id}
                className={`p-4 sm:p-5 flex items-start justify-between gap-3 transition-colors ${
                  !item.isRead
                    ? "bg-emerald-50/50 dark:bg-emerald-950/20"
                    : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {/* Icon or tasker Image */}
                  <div className="relative shrink-0 mt-0.5">
                    {isQuote && taskerImage ? (
                      <div className="w-10 h-10 rounded-xl overflow-hidden ring-2 ring-emerald-500/20">
                        <Image
                          src={taskerImage}
                          alt={taskerName || "tasker"}
                          width={40}
                          height={40}
                          className="object-cover w-full h-full"
                        />
                      </div>
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          !item.isRead
                            ? "bg-emerald-100/90 dark:bg-emerald-900/50 ring-2 ring-emerald-500/20"
                            : "bg-slate-100 dark:bg-slate-800"
                        }`}
                      >
                        {getNotificationIcon(item.type)}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {taskerName && isQuote && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                          <User className="w-3 h-3" />
                          <span>tasker: {taskerName}</span>
                        </span>
                      )}

                      <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </p>

                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex items-center gap-3 mt-2.5">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        {formatTime(item.createdAt)}
                      </span>

                      {item.link && (
                        <Link
                          href={item.link}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 transition-colors"
                        >
                          <span>
                            {isQuote ? "Review Proposal" : "View Details"}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(item.id)}
                      className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Mark as read"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
