/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bell,
  CheckCheck,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Inbox,
  Wallet,
  Briefcase,
  User,
  X,
  ArrowRight,
} from "lucide-react";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type DBNotification,
} from "@/actions/notifications";

export function NotificationsPopover() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<DBNotification[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"all" | "unread">("all");
  const [isPending, startTransition] = React.useTransition();
  const popoverRef = React.useRef<HTMLDivElement>(null);

  // Fetch notifications on mount and when popover opens
  const fetchNotifications = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getUserNotifications();
      setNotifications(data);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Close popover when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filteredItems = notifications.filter((item) => {
    if (activeTab === "unread") return !item.isRead;
    return true;
  });

  const handleMarkAsRead = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    startTransition(async () => {
      await markNotificationAsRead(id);
    });
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    startTransition(async () => {
      await markAllNotificationsAsRead();
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "quote":
      case "offer":
        return <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case "escrow":
        return <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case "payout":
      case "payment":
        return <Wallet className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case "task":
      case "completion":
        return <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600 dark:text-slate-400" />;
    }
  };

  const formatTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return "Yesterday";
      return d.toLocaleDateString("en-NG", { month: "short", day: "numeric" });
    } catch {
      return "Recently";
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) fetchNotifications();
        }}
        className="relative min-h-11 min-w-11 p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer flex items-center justify-center"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-black text-white shadow-sm ring-2 ring-white dark:ring-slate-900 animate-in zoom-in-50 duration-200">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Mobile Dimming Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs sm:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Popover Card */}
      {isOpen && (
        <div className="fixed inset-x-3 top-16 z-50 mx-auto w-auto max-w-sm sm:absolute sm:inset-x-auto sm:right-0 sm:left-auto sm:top-full sm:mt-2 sm:w-96 sm:max-w-none bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={isPending}
                  className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-2 bg-slate-50/80 dark:bg-slate-900/80 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                activeTab === "all"
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("unread")}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                activeTab === "unread"
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 sm:max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Loading notifications...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                  <Inbox className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  No notifications
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeTab === "unread"
                    ? "You are all caught up!"
                    : "Quotes and alerts will appear here."}
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isQuote = item.type === "quote" || item.type === "offer";

                const taskerName: string | null =
                  typeof item.taskerName === "string" && item.taskerName.trim().length > 0
                    ? item.taskerName
                    : typeof item.metadata?.taskerName === "string" &&
                      item.metadata.taskerName.trim().length > 0
                    ? item.metadata.taskerName
                    : null;

                const taskerImage: string | null =
                  typeof item.taskerImage === "string" && item.taskerImage.trim().length > 0
                    ? item.taskerImage
                    : typeof item.metadata?.taskerImage === "string" &&
                      item.metadata.taskerImage.trim().length > 0
                    ? item.metadata.taskerImage
                    : null;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (!item.isRead) handleMarkAsRead(item.id);
                    }}
                    className={`p-3.5 flex items-start gap-3 transition-colors text-left cursor-pointer ${
                      !item.isRead
                        ? "bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    {/* Icon or Avatar */}
                    <div className="relative shrink-0 mt-0.5">
                      {isQuote && taskerImage ? (
                        <div className="w-9 h-9 rounded-xl overflow-hidden ring-2 ring-emerald-500/20">
                          <Image
                            src={taskerImage}
                            alt={taskerName || "Tasker"}
                            width={36}
                            height={36}
                            className="object-cover w-full h-full"
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            !item.isRead
                              ? "bg-emerald-100/90 dark:bg-emerald-900/50 ring-2 ring-emerald-500/20"
                              : "bg-slate-100 dark:bg-slate-800"
                          }`}
                        >
                          {getNotificationIcon(item.type)}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {taskerName && isQuote && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                            <User className="w-2.5 h-2.5" />
                            <span>Tasker: {taskerName}</span>
                          </span>
                        )}

                        <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                          {item.title}
                        </p>

                        {!item.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        )}
                      </div>

                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          {formatTime(item.createdAt)}
                        </span>

                        {item.link && (
                          <Link
                            href={item.link}
                            onClick={() => {
                              handleMarkAsRead(item.id);
                              setIsOpen(false);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            <span>{isQuote ? "Review" : "View"}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Quick action: mark read button */}
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={(e) => handleMarkAsRead(item.id, e)}
                        className="shrink-0 p-1.5 text-slate-400 hover:text-emerald-600 rounded-md hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                        title="Mark as read"
                        aria-label="Mark notification as read"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-slate-800 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
            >
              <span>View all notifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}