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
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Logo & Customer Portal Badge */}
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-[11px] font-extrabold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Client Portal
          </span>
        </div>

        {/* Center: Dual-Mode Switcher */}
        <div className="hidden md:flex items-center">
          <ModeSwitcher currentMode="customer" />
        </div>

        {/* Customer Nav Links */}
        <nav className="hidden lg:flex items-center gap-1 text-xs font-bold">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800 text-slate-900 dark:text-white transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-emerald-600" />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/tasks"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <ListTodo className="w-4 h-4 text-slate-400" />
            <span>Browse Tasks</span>
          </Link>
        </nav>

        {/* Right Actions: Post Task & Profile */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/tasks/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Post a Task</span>
          </Link>

          {/* User Profile Pill & Dropdown */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
            <Link
              href="/profile"
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {user.image ? (
                <div className="relative w-8 h-8 rounded-lg overflow-hidden ring-2 ring-emerald-500/20">
                  <Image
                    src={user.image}
                    alt={user.name || "Customer"}
                    fill
                    className="object-cover"
                    sizes="32px"
                  />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {userInitial}
                </div>
              )}
              <span className="hidden xl:inline-block text-xs font-bold text-slate-900 dark:text-white max-w-25 truncate">
                {user.name?.split(" ")[0] || "Customer"}
              </span>
            </Link>

            <Link
              href="/settings"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Account Settings"
            >
              <Settings className="w-4 h-4" />
            </Link>

            <form action="/api/auth/signout" method="POST">
              <button
                type="submit"
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Mobile Mode Switcher Bar */}
      <div className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 py-2 flex items-center justify-between bg-slate-50/60 dark:bg-slate-950/40">
        <span className="text-[11px] font-bold text-slate-500">
          Active Mode:
        </span>
        <ModeSwitcher currentMode="customer" />
      </div>
    </header>
  );
}

export default DashboardNav;