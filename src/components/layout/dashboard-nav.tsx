import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  PlusCircle,
  Settings,
  LogOut,
  ListTodo,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ModeSwitcher } from "@/components/layout/mode-switcher";

interface DashboardNavProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role?: string;
  };
}

export function DashboardNav({ user }: DashboardNavProps) {
  const userInitial = user.name
    ? user.name.charAt(0).toUpperCase()
    : user.email
      ? user.email.charAt(0).toUpperCase()
      : "C";

  return (
    <header
      role="banner"
      className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">
        {/* Left: Brand Logo & Customer Portal Badge */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/dashboard"
            className="min-h-11 inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl"
            aria-label="Task 4 Cash Dashboard Home"
          >
            <BrandLogo size="md" />
          </Link>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-xs font-bold uppercase tracking-wider select-none">
            <span
              className="w-2 h-2 rounded-full bg-blue-500 shrink-0"
              aria-hidden="true"
            />
            Client Portal
          </span>
        </div>

        {/* Center: Dual-Mode Switcher */}
        <div className="hidden md:flex items-center">
          <ModeSwitcher currentMode="customer" />
        </div>

        {/* Center-Right: Customer Nav Links */}
        <nav
          aria-label="Dashboard Navigation"
          className="hidden lg:flex items-center gap-1.5 text-xs font-bold"
        >
          <Link
            href="/dashboard"
            className="min-h-11 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <LayoutDashboard
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/tasks"
            className="min-h-11 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <ListTodo
              className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
              aria-hidden="true"
            />
            <span>Browse Tasks</span>
          </Link>
        </nav>

        {/* Right Actions: Post Task & Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/tasks/create"
            className="min-h-11 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold uppercase tracking-wider shadow-sm shadow-emerald-600/20 transition-all hover:scale-[1.01] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline">Post a Task</span>
            <span className="xs:hidden">Post</span>
          </Link>

          {/* User Profile Pill & Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800">
            <Link
              href="/profile"
              className="min-h-11 inline-flex items-center gap-2.5 p-1 sm:px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-label={`View profile of ${user.name || "Customer"}`}
            >
              {user.image ? (
                <div className="relative w-8 h-8 rounded-lg overflow-hidden ring-2 ring-emerald-500/20 shrink-0">
                  <Image
                    src={user.image}
                    alt={user.name || "Customer avatar"}
                    fill
                    className="object-cover"
                    sizes="32px"
                  />
                </div>
              ) : (
                <div
                  className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0 select-none"
                  aria-hidden="true"
                >
                  {userInitial}
                </div>
              )}
              <span className="hidden xl:inline-block text-xs font-bold text-slate-900 dark:text-slate-100 max-w-28 truncate">
                {user.name?.split(" ")[0] || "Customer"}
              </span>
            </Link>

            <Link
              href="/settings"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              title="Account Settings"
              aria-label="Account Settings"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Link>

            <form action="/api/auth/signout" method="POST" className="inline-flex">
              <button
                type="submit"
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                title="Sign Out"
                aria-label="Sign out of account"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Mobile Mode Switcher Sub-Bar */}
      <div className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 py-2 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/50">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
          Active Mode:
        </span>
        <ModeSwitcher currentMode="customer" />
      </div>
    </header>
  );
}

export default DashboardNav;