import { Suspense } from "react";
import { CustomerHeader } from "@/components/layout/customer-header";
import { CustomerMobileNav } from "@/components/layout/customer-mobile-nav";
import { CurrentYear } from "@/components/layout/current-year";

export const metadata = {
  title: "Dashboard | TASK 4 CASH Nigeria",
  description:
    "Manage your tasks, view received offers, and fund escrow securely.",
};

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 antialiased">
      {/* Top Header wrapped in Suspense */}
      <Suspense
        fallback={
          <div className="h-16 border-b border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900" />
        }
      >
        <CustomerHeader />
      </Suspense>

      {/* Main Page Content wrapped in Suspense */}
      <main className="flex-1 w-full pb-16 md:pb-8">
        <Suspense fallback={null}>{children}</Suspense>
      </main>

      {/* Strict Footer with Dynamic Year */}
      <footer className="w-full py-4 pb-20 md:pb-6 text-center border-t border-stone-200/60 dark:border-stone-800 bg-white/50 dark:bg-stone-900/50">
        <p className="text-xs sm:text-sm font-semibold text-[#087F5B] dark:text-emerald-400 tracking-tight">
          © <CurrentYear /> TASK 4 CASH Nigeria. Secure Escrow Marketplace.
        </p>
      </footer>

      {/* Mobile Bottom Navigation Bar wrapped in Suspense */}
      <Suspense fallback={null}>
        <CustomerMobileNav />
      </Suspense>
    </div>
  );
}
