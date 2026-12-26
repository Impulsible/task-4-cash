import { Suspense } from "react";
import Link from "next/link";
import { TaskerNav } from "@/components/layout/tasker-nav";
import { LayoutDashboard, PlusCircle, Globe, Search } from "lucide-react";

function NavSkeleton() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-navy-900/95 backdrop-blur-md border-b border-slate-200 dark:border-navy-800 h-16 animate-pulse">
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
        <div className="w-32 h-8 bg-slate-200 dark:bg-navy-800 rounded-lg" />
        <div className="w-40 h-8 bg-slate-200 dark:bg-navy-800 rounded-lg" />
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
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex flex-col antialiased text-navy-900 dark:text-slate-100">
      {/* Top Header Navigation */}
      <Suspense fallback={<NavSkeleton />}>
        <TaskerNav user={{
          id: "",
          name: undefined,
          email: undefined,
          image: undefined
        }} />
      </Suspense>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Mobile Sticky Bottom Navigation Bar */}
      <div className="md:hidden sticky bottom-0 z-40 bg-white/95 dark:bg-navy-900/95 backdrop-blur-md border-t border-slate-200 dark:border-navy-800 px-4 py-2 flex items-center justify-around">
        <Link
          href="/tasker/dashboard"
          className="flex flex-col items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400"
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </Link>

        <Link
          href="/tasks"
          className="flex flex-col items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
        >
          <Search className="w-5 h-5" />
          <span>Tasks</span>
        </Link>

        <Link
          href="/tasks/create"
          className="flex flex-col items-center gap-1 text-[11px] font-semibold text-navy-900 dark:text-white"
        >
          <div className="w-10 h-10 -mt-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg border-2 border-white dark:border-navy-900">
            <PlusCircle className="w-5 h-5" />
          </div>
          <span>Post Task</span>
        </Link>

        <Link
          href="/"
          className="flex flex-col items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
        >
          <Globe className="w-5 h-5" />
          <span>Home</span>
        </Link>
      </div>
    </div>
  );
}
