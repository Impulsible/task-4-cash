import { Suspense } from "react";
import { TaskerNav } from "@/components/layout/tasker-nav";
import { TaskerMobileNav } from "@/components/layout/tasker-mobile-nav";
import { CurrentYear } from "@/components/layout/current-year";

export const metadata = {
  title: "Tasker Dashboard | TASK 4 CASH Nigeria",
  description: "Browse available tasks, submit proposals, and track your active earnings.",
};

export const instant = false;

function NavSkeleton() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 h-14 sm:h-16 animate-pulse">
      <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
        <div className="w-32 h-8 bg-stone-200 dark:bg-stone-800 rounded-lg" />
        <div className="w-40 h-8 bg-stone-200 dark:bg-stone-800 rounded-lg" />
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
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 antialiased">
      {/* Top Header Navigation */}
      <Suspense fallback={<NavSkeleton />}>
        <TaskerNav />
      </Suspense>

      {/* Main Page Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-16 md:pb-8">
        <Suspense fallback={null}>
          {children}
        </Suspense>
      </main>

      {/* Strict Footer with Dynamic Year */}
      <footer className="w-full py-4 pb-20 md:pb-6 text-center border-t border-stone-200/60 dark:border-stone-800 bg-white/50 dark:bg-stone-900/50">
        <p className="text-xs sm:text-sm font-semibold text-[#087F5B] dark:text-emerald-400 tracking-tight">
          © <CurrentYear /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
        </p>
      </footer>

      {/* Tasker Mobile Bottom Navigation */}
      <Suspense fallback={null}>
        <TaskerMobileNav />
      </Suspense>
    </div>
  );
}