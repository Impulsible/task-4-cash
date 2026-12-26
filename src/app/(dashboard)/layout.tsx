import * as React from 'react';
import { CustomerHeader } from '@/components/layout/customer-header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col antialiased text-slate-900 dark:text-slate-100">
      {/* Unified Customer Header with Mode Switcher & Notification Bell */}
      <CustomerHeader user={{
        id: '',
        name: undefined,
        email: undefined,
        image: undefined
      }} />

      {/* Main Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}