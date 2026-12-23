'use client';

import { useState } from 'react';
import Link from 'next/link';
import { forgotPasswordAction } from '@/modules/auth/actions';

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const result = await forgotPasswordAction(formData);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setDevResetUrl(result.data?.devResetUrl ?? null);
      setSubmitted(true);
    } finally {
      setIsLoading(false);
    }
  }

  if (submitted) {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold text-[#172B3A]">Check your email</h1>
        <p className="mb-6 text-sm text-slate-600">
          If an account with that email exists, we've sent a password reset link.
          The link expires in 1 hour.
        </p>
        {devResetUrl && (
          <div className="mb-4 rounded-lg bg-emerald-50 p-4 text-sm">
            <p className="mb-2 font-semibold text-[#087F5B]">Dev mode reset link:</p>
            <a
              href={devResetUrl}
              className="block break-all rounded bg-white p-2 text-xs text-[#087F5B] underline"
            >
              {devResetUrl}
            </a>
          </div>
        )}
        <Link href="/login" className="text-sm text-[#087F5B] hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-[#172B3A]">Forgot password?</h1>
      <p className="mb-6 text-sm text-slate-600">
        Enter your email and we'll send you a reset link.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-[#263746]">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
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
          {isLoading ? 'Sending...' : 'Send reset link'}
        </button>
        <div className="text-center text-sm">
          <Link href="/login" className="text-[#087F5B] hover:underline">
            Back to sign in
          </Link>
        </div>
      </form>
    </div>
  );
}
