/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { Suspense, useState, useTransition } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Briefcase, HardHat, ArrowRightLeft, Sparkles } from 'lucide-react';

export interface ModeSwitcherProps {
  currentMode?: 'customer' | 'tasker';
  variant?: 'segmented' | 'button' | 'compact';
  className?: string;
}

function ModeSwitcherInner({
  currentMode = 'customer',
  variant = 'segmented',
  className = '',
}: ModeSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const [activeMode, setActiveMode] = useState<'customer' | 'tasker'>(() => {
    if (pathname?.startsWith('/tasker') || pathname?.startsWith('/my-applications')) {
      return 'tasker';
    }
    return currentMode;
  });

  const handleSwitch = (targetMode: 'customer' | 'tasker') => {
    if (targetMode === activeMode && !isPending) return;

    setActiveMode(targetMode);

    // Persist active role in cookies
    try {
      document.cookie = `task4cash_role=${targetMode}; path=/; max-age=2592000; SameSite=Lax`;
      document.cookie = `session_user_role=${targetMode}; path=/; max-age=2592000; SameSite=Lax`;
    } catch {
      // Ignore cookie errors in restricted environments
    }

    startTransition(() => {
      const destination = targetMode === 'tasker' ? '/tasker/dashboard' : '/dashboard';
      if (typeof window !== 'undefined') {
        window.location.assign(destination);
      } else {
        router.push(destination);
      }
    });
  };

  if (variant === 'button') {
    const isCustomer = activeMode === 'customer';
    return (
      <button
        type="button"
        onClick={() => handleSwitch(isCustomer ? 'tasker' : 'customer')}
        disabled={isPending}
        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all shadow-sm ${
          isCustomer
            ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 hover:border-amber-300'
            : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300'
        } ${isPending ? 'opacity-70 cursor-wait' : ''} ${className}`}
        title={isCustomer ? 'Switch to Artisan Pro Portal' : 'Switch to Customer View'}
      >
        <ArrowRightLeft className={`w-3.5 h-3.5 ${isPending ? 'animate-spin' : ''}`} />
        <span>{isCustomer ? 'Switch to Artisan Pro' : 'Switch to Customer View'}</span>
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center p-1 bg-slate-100 border border-slate-200/80 rounded-full shadow-inner ${className}`}
      role="group"
      aria-label="User Portal Mode Switcher"
    >
      <button
        type="button"
        onClick={() => handleSwitch('customer')}
        disabled={isPending}
        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all duration-200 ${
          activeMode === 'customer'
            ? 'bg-white text-emerald-800 shadow-sm border border-slate-200/60 font-extrabold'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
        }`}
      >
        <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
        <span>Customer</span>
      </button>

      <button
        type="button"
        onClick={() => handleSwitch('tasker')}
        disabled={isPending}
        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all duration-200 ${
          activeMode === 'tasker'
            ? 'bg-emerald-800 text-white shadow-sm font-extrabold'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
        }`}
      >
        <HardHat className="w-3.5 h-3.5 text-amber-400" />
        <span>Artisan Pro</span>
        {activeMode !== 'tasker' && (
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse ml-0.5" />
        )}
      </button>
    </div>
  );
}

function ModeSwitcherFallback({ variant = 'segmented', className = '' }: ModeSwitcherProps) {
  if (variant === 'button') {
    return (
      <div
        className={`inline-flex h-7 w-40 animate-pulse rounded-full bg-slate-100 border border-slate-200 ${className}`}
      />
    );
  }
  return (
    <div
      className={`inline-flex h-7 w-44 animate-pulse rounded-full bg-slate-100 border border-slate-200 ${className}`}
    />
  );
}

export function ModeSwitcher(props: ModeSwitcherProps) {
  return (
    <Suspense fallback={<ModeSwitcherFallback {...props} />}>
      <ModeSwitcherInner {...props} />
    </Suspense>
  );
}