import { Suspense } from "react";
import Link from "next/link";
import { TaskerNav } from "@/components/layout/tasker-nav";
import { LayoutDashboard, PlusCircle, Globe } from "lucide-react";

// Required for Next.js cacheComponents to allow dynamic/authenticated routes
export const instant = false;

function NavSkeleton() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 h-14 sm:h-16 animate-pulse">
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
        <div className="w-32 h-8 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="w-40 h-8 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>
    </header>
  );
}

export default function TaskerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      {/* Top Header Navigation */}
      <Suspense fallback={<NavSkeleton />}>
        <TaskerNav />
      </Suspense>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Sticky Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-6 py-2 flex items-center justify-between shadow-lg"
        aria-label="Mobile Navigation"
      >
        {/* 1. Tasker Dashboard */}
        <Link
          href="/tasker/dashboard"
          className="flex flex-col items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 min-h-11 min-w-15 justify-center"
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </Link>

        {/* 2. Floating Post Task Action */}
        <Link
          href="/tasks/create"
          className="flex flex-col items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white -mt-5"
          aria-label="Post a Task"
        >
          <div className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 border-2 border-white dark:border-slate-900 transition-all">
            <PlusCircle className="w-6 h-6" />
          </div>
          <span>Post Task</span>
        </Link>

        {/* 3. Homepage */}
        <Link
          href="/"
          className="flex flex-col items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white min-h-11 min-w-15 justify-center"
        >
          <Globe className="w-5 h-5" />
          <span>Home</span>
        </Link>
      </nav>
    </div>
  );
}