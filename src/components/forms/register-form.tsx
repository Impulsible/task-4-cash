'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { registerAction } from '@/modules/auth/actions';

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await registerAction(formData);

      if (!result.success) {
        setError(result.error);
        return;
      }

      // If dev mode returned a verify URL, show it inline
      if (result.data?.devVerifyUrl) {
        setDevVerifyUrl(result.data.devVerifyUrl);
        return;
      }

      router.push('/verify-email?sent=1');
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  if (devVerifyUrl) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg bg-emerald-50 p-4 text-sm">
          <p className="mb-2 font-semibold text-[#087F5B]">Account created!</p>
          <p className="mb-3 text-slate-700">
            In dev mode, verification emails aren't sent — open this link to verify:
          </p>
          <a
            href={devVerifyUrl}
            className="block break-all rounded bg-white p-2 text-xs text-[#087F5B] underline"
          >
            {devVerifyUrl}
          </a>
        </div>
        <Link
          href="/login"
          className="block text-center text-sm text-[#087F5B] hover:underline"
        >
          Skip for now — go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-[#263746]">
          Full name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-[#263746]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-[#263746]">
          Phone (optional)
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+2348012345678"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-[#263746]">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]"
        />
        <p className="mt-1 text-xs text-slate-500">
          At least 8 characters with uppercase, lowercase, and a number
        </p>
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

      <label className="flex items-start gap-2 text-sm text-[#263746]">
        <input
          type="checkbox"
          name="termsAccepted"
          required
          className="mt-1 rounded border-slate-300"
        />
        <span>
          I agree to the{' '}
          <Link href="/terms" className="text-[#087F5B] hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-[#087F5B] hover:underline">
            Privacy Policy
          </Link>
        </span>
      </label>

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
        {isLoading ? 'Creating account...' : 'Create account'}
      </button>

      <div className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link href="/login" className="text-[#087F5B] hover:underline">
          Sign in
        </Link>
      </div>
    </form>
  );
}
