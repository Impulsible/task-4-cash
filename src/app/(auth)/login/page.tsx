import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/forms/login-form';
import { Loader2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Log In | TASK 4 CASH',
  description: 'Sign in to your TASK 4 CASH account to post tasks, manage bookings, or withdraw earnings.',
};

interface LoginPageProps {
  searchParams: Promise<{
    registered?: string;
    verified?: string;
    error?: string;
    redirect?: string;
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
  }>;
}) {
  const params = await searchParams;

  return (
    <div className="space-y-4">
      {params.registered && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium text-center">
          Account created! You can now log in below.
        </div>
      )}

      {params.verified && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium text-center">
          Email verified successfully. Please sign in.
        </div>
      )}

      <LoginForm redirectTo={params.redirect} />
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-navy tracking-tight">
          Hello, Welcome Back!
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
          We&apos;re happy to see you again, let&apos;s stay ahead of the game.
        </p>
      </div>

      {/* Form with Next.js 16 Suspense Boundary */}
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-2">
            <Loader2 className="w-5 h-5 animate-spin text-navy" />
            <p className="text-xs font-medium">Loading form...</p>
          </div>
        }
      >
        <LoginFormContainer searchParams={searchParams} />
      </Suspense>
    </div>
  );
}