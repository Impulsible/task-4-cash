export const instant = false;

import { Suspense, ReactNode } from "react";
import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { disputes, payouts } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import {
  LayoutDashboard,
  ShieldAlert,
  Scale,
  WalletCards,
  BadgeCheck,
  CalendarCheck,
  ListTodo,
  Users,
  CreditCard,
  Percent,
  RotateCcw,
  Star,
  FileText,
  Sliders,
  BarChart3,
  Layers,
  History,
  FileCheck2,
  Receipt,
  ExternalLink,
  ShieldCheck,
  LogOut,
} from "lucide-react";

export const metadata = {
  title: "Admin Console | TASK 4 CASH",
  description: "Enterprise Operations and Financial Reconciliation Dashboard",
};

function AdminSidebarFallback() {
  return (
    <aside className="w-full md:w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shrink-0 animate-pulse">
      <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6" />
      <div className="space-y-3">
        <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
        <div className="h-8 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        <div className="h-8 bg-slate-100 dark:bg-slate-800 rounded-xl" />
        <div className="h-8 bg-slate-100 dark:bg-slate-800 rounded-xl" />
      </div>
    </aside>
  );
}

async function AdminSidebarAsync() {
  const session = await requireAdminSession();

  // Live operational badge counters
  const [openDisputes, pendingPayouts] = await Promise.all([
    db
      .select({ id: disputes.id })
      .from(disputes)
      .where(
        or(
          eq(disputes.status, "open"),
          eq(disputes.status, "opened"),
          eq(disputes.status, "reviewing")
        )
      )
      .then((r) => r.length)
      .catch(() => 0),
    db
      .select({ id: payouts.id })
      .from(payouts)
      .where(eq(payouts.status, "pending"))
      .then((r) => r.length)
      .catch(() => 0),
  ]);

  const navSections = [
    {
      title: "Core Operations",
      items: [
        { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
        {
          href: "/admin/bookings",
          label: "Bookings & Escrow",
          icon: CalendarCheck,
        },
        { href: "/admin/tasks", label: "Tasks Directory", icon: ListTodo },
        {
          href: "/admin/applications",
          label: "Applications",
          icon: FileCheck2,
        },
        { href: "/admin/users", label: "Users & Roles", icon: Users },
      ],
    },
    {
      title: "Finance & Ledger",
      items: [
        { href: "/admin/payments", label: "Inflow Payments", icon: CreditCard },
        {
          href: "/admin/payouts",
          label: "Tasker Payouts",
          icon: WalletCards,
          count: pendingPayouts,
        },
        { href: "/admin/commissions", label: "10% Commissions", icon: Percent },
        { href: "/admin/refunds", label: "Escrow Refunds", icon: RotateCcw },
        {
          href: "/admin/wallet-transactions",
          label: "Wallet Ledger",
          icon: Receipt,
        },
        { href: "/admin/reconciliation", label: "Audit & Recon", icon: Scale },
        {
          href: "/admin/analytics",
          label: "Financial Analytics",
          icon: BarChart3,
        },
        { href: "/admin/reports", label: "Accounting Reports", icon: FileText },
      ],
    },
    {
      title: "Trust & Safety",
      items: [
        {
          href: "/admin/disputes",
          label: "Dispute Tribunal",
          icon: ShieldAlert,
          count: openDisputes,
        },
        {
          href: "/admin/verifications",
          label: "ID Verifications",
          icon: BadgeCheck,
        },
        { href: "/admin/reviews", label: "Reviews Moderation", icon: Star },
        {
          href: "/admin/audit-logs",
          label: "System Audit Logs",
          icon: History,
        },
      ],
    },
    {
      title: "Platform Config",
      items: [
        { href: "/admin/categories", label: "Lagos Categories", icon: Layers },
        { href: "/admin/content", label: "Content & FAQs", icon: FileText },
        { href: "/admin/settings", label: "Platform Settings", icon: Sliders },
      ],
    },
  ];

  return (
    <aside className="w-full md:w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        {/* Admin Header */}
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#087F5B] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider truncate">
              Admin Console
            </h2>
            <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 truncate">
              {session.email}
            </p>
          </div>
        </div>

        {/* Navigation Sections */}
        <div className="space-y-4">
          {navSections.map((sec) => (
            <div key={sec.title} className="space-y-1">
              <span className="px-2 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                {sec.title}
              </span>
              {sec.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-slate-500" />
                      <span>{item.label}</span>
                    </div>
                    {Boolean(item.count) && item.count! > 0 && (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.2 font-mono text-[9px] font-black text-white">
                        {item.count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Switcher & Sign Out Actions */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 px-2 space-y-2">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition py-1"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Client Dashboard</span>
        </Link>

        <form action="/api/auth/signout" method="POST">
          <button
            type="submit"
            className="flex w-full items-center gap-2 text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 transition py-1 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out Admin</span>
          </button>
        </form>
      </div>
    </aside>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row">
      {/* Streaming Suspense Sidebar */}
      <Suspense fallback={<AdminSidebarFallback />}>
        <AdminSidebarAsync />
      </Suspense>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-2xl bg-white p-6 shadow-2xs dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
          }
        >
          {children}
        </Suspense>
      </main>
    </div>
  );
}