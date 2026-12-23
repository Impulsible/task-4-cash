'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { resetPasswordAction } from '@/modules/auth/actions';

function ResetForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') ?? '';
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const result = await resetPasswordAction(formData);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push('/login?reset=1');
    } finally {
      setIsLoading(false);
    }
  }

  if (!token) {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold text-[#172B3A]">Invalid link</h1>
        <p className="mb-6 text-sm text-slate-600">
          This password reset link is invalid or has expired.
        </p>
        <Link href="/forgot-password" className="text-sm text-[#087F5B] hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-[#172B3A]">Reset password</h1>
      <p className="mb-6 text-sm text-slate-600">Choose a new password for your account.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-[#263746]">
            New password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]"
          />
        </div>
        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#263746]">
            Confirm password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]"
          />
        </div>
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#066347] disabled:opacity-50"
        >
          {isLoading ? 'Resetting...' : 'Reset password'}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
      <ResetForm />
    </Suspense>
  );
}
