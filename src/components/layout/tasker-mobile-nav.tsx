"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Globe,
  LayoutGrid,
  Search,
  FileText,
  User,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Loader2,
  AlertCircle,
  Calendar,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getMyTaskerQuotesAction, TaskerQuoteItem } from "@/actions/quote.actions";

export function TaskerMobileNav() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<TaskerQuoteItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "pending" | "accepted">("all");

  const handleToggleQuotes = async () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);
    setLoading(true);
    setErrorMsg(null);

    const res = await getMyTaskerQuotesAction();
    if (res.success) {
      setQuotes(res.quotes);
    } else {
      setErrorMsg(res.error || "Failed to load quotes.");
    }
    setLoading(false);
  };

  // Lock background scrolling when drawer is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const filteredQuotes = quotes.filter((q) => {
    if (activeFilter === "all") return true;
    return q.status.toLowerCase() === activeFilter;
  });

  const isItemActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* ========================================================= */}
      {/* 1. Production Grade Slide-up Quotes Drawer                */}
      {/* ========================================================= */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsOpen(false)}
          />

          {/* Drawer Surface */}
          <div className="relative w-full max-h-[82vh] bg-white dark:bg-stone-900 rounded-t-[28px] border-t border-stone-200/80 dark:border-stone-800 shadow-[0_-8px_32px_rgba(0,0,0,0.12)] flex flex-col z-10 animate-in slide-in-from-bottom duration-250">
            {/* Top Drag Handle Bar */}
            <div className="w-full flex justify-center pt-3 pb-1">
              <div className="w-10 h-1.25 rounded-full bg-stone-300 dark:bg-stone-700" />
            </div>

            {/* Header */}
            <div className="px-5 py-3 border-b border-stone-100 dark:border-stone-800/80 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-stone-900 dark:text-white flex items-center gap-2">
                  <span>My Quotes</span>
                  {!loading && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-50 text-[#087F5B] dark:bg-emerald-950/60 dark:text-emerald-400 font-extrabold">
                      {quotes.length}
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Tap any quote to view details or counter-offers
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 bg-stone-100 dark:bg-stone-800 transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Pills */}
            <div className="px-5 py-2.5 flex items-center gap-2 border-b border-stone-100 dark:border-stone-800/80 bg-stone-50/50 dark:bg-stone-950/40">
              {(["all", "pending", "accepted"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveFilter(tab)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-bold transition-all",
                    activeFilter === tab
                      ? "bg-[#087F5B] text-white shadow-xs"
                      : "bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400 border border-stone-200/80 dark:border-stone-700 hover:text-stone-900"
                  )}
                >
                  {tab === "all" ? "All Quotes" : tab === "pending" ? "Pending" : "Accepted"}
                </button>
              ))}
            </div>

            {/* Scrollable Cards Container */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-8">
              {/* Loading State */}
              {loading && (
                <div className="py-14 flex flex-col items-center justify-center gap-2 text-stone-400">
                  <Loader2 className="w-6 h-6 animate-spin text-[#087F5B]" />
                  <span className="text-xs font-medium">Fetching your live proposals...</span>
                </div>
              )}

              {/* Error State */}
              {!loading && errorMsg && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 text-center">
                  <AlertCircle className="w-5 h-5 mx-auto text-rose-600 mb-1" />
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">{errorMsg}</p>
                </div>
              )}

              {/* Empty State */}
              {!loading && !errorMsg && filteredQuotes.length === 0 && (
                <div className="text-center py-12 px-4 rounded-2xl bg-stone-50/60 dark:bg-stone-850/40 border border-dashed border-stone-200 dark:border-stone-800">
                  <FileText className="w-10 h-10 mx-auto text-stone-400 stroke-1" />
                  <p className="text-xs font-bold text-stone-700 dark:text-stone-300 mt-2">
                    No quotes found
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 max-w-xs mx-auto">
                    You haven&apos;t submitted any proposals in this category yet.
                  </p>
                  <Link
                    href="/tasks"
                    onClick={() => setIsOpen(false)}
                    className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-[#087F5B] hover:bg-[#066c4c] text-white shadow-xs transition-all active:scale-95"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Find Available Tasks</span>
                  </Link>
                </div>
              )}

              {/* Production Grade Quotes List */}
              {!loading &&
                !errorMsg &&
                filteredQuotes.map((q) => {
                  const isAccepted = q.status.toLowerCase() === "accepted";
                  const isPending = q.status.toLowerCase() === "pending";
                  const isWithdrawn = q.status.toLowerCase() === "withdrawn";

                  return (
                    <Link
                      key={q.id}
                      href={`/tasks/${q.taskId}`}
                      onClick={() => setIsOpen(false)}
                      className="group block p-3.5 rounded-2xl border border-stone-200/90 dark:border-stone-800 bg-white dark:bg-stone-850/60 shadow-xs hover:border-[#087F5B] dark:hover:border-emerald-500/60 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                      {/* Top Row: Category + Status Pill */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                          {q.category}
                        </span>

                        {isAccepted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            ACCEPTED
                          </span>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                            <Clock className="w-3 h-3" />
                            PENDING
                          </span>
                        ) : isWithdrawn ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-stone-100 text-stone-600 border border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700">
                            WITHDRAWN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800">
                            <XCircle className="w-3 h-3" />
                            DECLINED
                          </span>
                        )}
                      </div>

                      {/* Middle: Task Title */}
                      <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-2 line-clamp-1 group-hover:text-[#087F5B] dark:group-hover:text-emerald-400 transition-colors">
                        {q.taskTitle}
                      </h4>

                      {/* Bottom Row: Date + Your Bid + Arrow */}
                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-stone-100 dark:border-stone-800/80">
                        <span className="text-[11px] text-stone-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {q.createdAt}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black text-[#087F5B] dark:text-emerald-400">
                            ₦{q.quotedAmount.toLocaleString()}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#087F5B] group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. Mobile Bottom Bar with Crisp Ring Center Button        */}
      {/* ========================================================= */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="relative grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
          {/* TAB 1: Home */}
          <Link
            href="/"
            className={cn(
              "group relative flex flex-col items-center justify-center h-full py-1.5 transition-all duration-150 focus:outline-none rounded-lg",
              isItemActive("/")
                ? "text-[#087F5B] dark:text-emerald-400 font-bold"
                : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            )}
          >
            <Globe className="w-5 h-5 transition-transform duration-150 group-hover:scale-105" />
            <span className="text-[10px] tracking-tight mt-1 font-medium">Home</span>
          </Link>

          {/* TAB 2: Dashboard */}
          <Link
            href="/tasker/dashboard"
            className={cn(
              "group relative flex flex-col items-center justify-center h-full py-1.5 transition-all duration-150 focus:outline-none rounded-lg",
              isItemActive("/tasker/dashboard")
                ? "text-[#087F5B] dark:text-emerald-400 font-bold"
                : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            )}
          >
            <LayoutGrid className="w-5 h-5 transition-transform duration-150 group-hover:scale-105" />
            <span className="text-[10px] tracking-tight mt-1 font-medium">Dashboard</span>
          </Link>

          {/* TAB 3: Find Tasks (ELEVATED BUTTON WITH SIGNATURE WHITE RING + INNER BORDER) */}
          <div className="relative flex flex-col items-center justify-center h-full">
            <Link
              href="/tasks"
              className="group relative -top-3.5 flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-full"
              aria-label="Find Tasks"
            >
              {/* Outer circle with signature white ring shadow */}
              <div
                className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
                  "bg-[#087F5B] text-white shadow-md ring-4 ring-white dark:ring-stone-900",
                  "group-hover:scale-105 group-active:scale-95 group-hover:bg-[#066c4c]"
                )}
              >
                {/* Inner crisp border ring */}
                <div className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center">
                  <Search className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              </div>
              <span className="text-[11px] font-bold text-stone-900 dark:text-stone-100 tracking-tight mt-0.5">
                Find Tasks
              </span>
            </Link>
          </div>

          {/* TAB 4: My Quotes (Tapping pops up list) */}
          <button
            type="button"
            onClick={handleToggleQuotes}
            className={cn(
              "group relative flex flex-col items-center justify-center h-full py-1.5 transition-all duration-150 focus:outline-none rounded-lg cursor-pointer",
              isOpen
                ? "text-[#087F5B] dark:text-emerald-400 font-bold"
                : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            )}
          >
            <FileText className="w-5 h-5 transition-transform duration-150 group-hover:scale-105" />
            <span className="text-[10px] tracking-tight mt-1 font-medium">My Quotes</span>
          </button>

          {/* TAB 5: Profile */}
          <Link
            href="/profile"
            className={cn(
              "group relative flex flex-col items-center justify-center h-full py-1.5 transition-all duration-150 focus:outline-none rounded-lg",
              isItemActive("/profile")
                ? "text-[#087F5B] dark:text-emerald-400 font-bold"
                : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            )}
          >
            <User className="w-5 h-5 transition-transform duration-150 group-hover:scale-105" />
            <span className="text-[10px] tracking-tight mt-1 font-medium">Profile</span>
          </Link>
        </div>
      </nav>
    </>
  );
}