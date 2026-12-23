import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { LoginForm } from '@/components/forms/login-form';
import { Loader2, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Sign In | TASK 4 CASH - Lagos Task & Services Marketplace',
  description: 'Access your TASK 4 CASH customer or tasker dashboard to post tasks, submit quotes, or track payments.',
};

export const instant = false;

interface LoginPageProps {
  searchParams: Promise<{
    registered?: string;
    verified?: string;
    error?: string;
    redirect?: string;
    email?: string;
  }>;
}

async function LoginFormContainer({
  searchParams,
}: {
  searchParams: Promise<{
    registered?: string;
    verified?: string;
    error?: string;
    redirect?: string;
    email?: string;
  }>;
}) {
  const params = await searchParams;

  return (
    <div className="space-y-4">
      {params.registered === 'true' && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Account created successfully! Sign in to get started.</span>
        </div>
      )}

      {params.verified === 'true' && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 duration-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Email verified! You can now log in to your account.</span>
        </div>
      )}

      {params.error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 duration-300">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            {params.error === 'OAuthAccountNotLinked'
              ? 'An account with this email already exists with password login.'
              : params.error === 'SessionExpired'
              ? 'Your session has expired. Please sign in again.'
              : 'Authentication error. Please try again.'}
          </span>
        </div>
      )}

      <LoginForm 
        redirectTo={params.redirect || '/dashboard'} 
        initialEmail={params.email || ''} 
      />
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Editorial Header (No duplicate logo text) */}
      <div className="space-y-1.5 text-left">
        <h1 className="text-2xl sm:text-3xl font-black font-heading text-navy-950 dark:text-white tracking-tight">
          Welcome Back
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
          Sign in to manage your tasks, communicate with verified taskers, or release escrow payments.
        </p>
      </div>

      {/* Form Container with Streaming Suspense */}
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-3 bg-white dark:bg-navy-900 rounded-3xl border border-slate-100 dark:border-navy-800 p-8 shadow-sm">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <p className="text-xs font-semibold text-slate-500">Preparing secure login...</p>
          </div>
        }
      >
        <LoginFormContainer searchParams={searchParams} />
      </Suspense>

      {/* Switch to Register */}
      <div className="text-center pt-2">
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Don&apos;t have an account yet?{' '}
          <Link
            href="/register"
            className="font-bold text-emerald-600 hover:text-emerald-500 transition-colors underline-offset-4 hover:underline"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}