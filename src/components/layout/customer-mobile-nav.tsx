"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Globe,
  LayoutGrid,
  Plus,
  ClipboardList,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isCenterAction?: boolean;
  matchPrefix?: string[];
}

const navItems: NavItem[] = [
  {
    label: "Home",
    href: "/",
    icon: Globe,
    matchPrefix: ["/"],
  },
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutGrid,
    matchPrefix: ["/dashboard"],
  },
  {
    label: "Post Task",
    href: "/tasks/create",
    icon: Plus,
    isCenterAction: true,
    matchPrefix: ["/tasks/create", "/tasks/new"],
  },
  {
    label: "My Tasks",
    href: "/my-tasks",
    icon: ClipboardList,
    matchPrefix: ["/my-tasks", "/tasks/manage"],
  },
  {
    label: "Profile",
    href: "/profile",
    icon: User,
    matchPrefix: ["/profile", "/account", "/settings"],
  },
];

export function CustomerMobileNav() {
  const pathname = usePathname();

  const isItemActive = (item: NavItem) => {
    if (item.href === "/") {
      return pathname === "/";
    }
    if (item.matchPrefix) {
      return item.matchPrefix.some((prefix) =>
        prefix === "/" ? pathname === "/" : pathname.startsWith(prefix)
      );
    }
    return pathname.startsWith(item.href);
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="relative grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);

          if (item.isCenterAction) {
            return (
              <div
                key={item.href}
                className="relative flex flex-col items-center justify-center h-full"
              >
                <Link
                  href={item.href}
                  className="group relative -top-3.5 flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-full"
                  aria-label={item.label}
                >
                  {/* Elevated Floating Button */}
                  <div
                    className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
                      "bg-[#087F5B] text-white shadow-md ring-4 ring-white dark:ring-stone-900",
                      "group-hover:scale-105 group-active:scale-95 group-hover:bg-[#066c4c]"
                    )}
                  >
                    <div className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-stone-900 dark:text-stone-100 tracking-tight mt-0.5">
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex flex-col items-center justify-center h-full py-1.5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg",
                active
                  ? "text-[#087F5B] dark:text-emerald-400 font-bold"
                  : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5 transition-transform duration-150 group-hover:scale-105",
                  active
                    ? "stroke-[2.25] text-[#087F5B] dark:text-emerald-400"
                    : "text-stone-500 dark:text-stone-400"
                )}
              />
              <span
                className={cn(
                  "text-[10px] tracking-tight mt-1 line-clamp-1",
                  active
                    ? "font-bold text-[#087F5B] dark:text-emerald-400"
                    : "font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}