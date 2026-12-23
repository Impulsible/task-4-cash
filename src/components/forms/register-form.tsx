'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, Briefcase, UserCheck } from 'lucide-react';
import { registerAction } from '@/actions/auth.actions';

interface RegisterFormProps {
  initialRole?: 'customer' | 'tasker';
  redirectTo?: string;
}

export function RegisterForm({
  initialRole = 'customer',
  redirectTo,
}: RegisterFormProps) {
  const [role, setRole] = useState<'customer' | 'tasker'>(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setDevVerifyUrl(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.set('role', role);

    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      setLoading(false);
      return;
    }

    try {
      const res = await registerAction(formData);

      if (!res.success) {
        setError(res.error || 'Failed to create account.');
      } else if (res.devVerificationUrl) {
        setDevVerifyUrl(res.devVerificationUrl);
      }
    } catch {
      setError('An unexpected network error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Role Pill Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setRole('customer')}
          className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            role === 'customer'
              ? 'bg-white text-navy shadow-xs'
              : 'text-slate-500 hover:text-navy'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 text-brand" />
          <span>Hire (Customer)</span>
        </button>
        <button
          type="button"
          onClick={() => setRole('tasker')}
          className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            role === 'tasker'
              ? 'bg-white text-navy shadow-xs'
              : 'text-slate-500 hover:text-navy'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-gold" />
          <span>Work (Tasker)</span>
        </button>
      </div>

      {/* Dev Verification Link */}
      {devVerifyUrl && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-1.5">
          <p className="font-bold">Development Mode: Verification Link</p>
          <a
            href={devVerifyUrl}
            className="inline-block px-3 py-1.5 rounded-lg bg-brand text-white font-semibold hover:bg-emerald-700"
          >
            Click to Verify Account →
          </a>
        </div>
      )}

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium text-center">
            {error}
          </div>
        )}

        <input type="hidden" name="redirectTo" value={redirectTo || ''} />

        {/* Full Name */}
        <div className="space-y-1">
          <label
            htmlFor="name"
            className="block text-xs font-semibold text-slate-700"
          >
            Full Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="Adebayo Ogunlesi"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
          />
        </div>

        {/* Email */}
        <div className="space-y-1">
          <label
            htmlFor="email"
            className="block text-xs font-semibold text-slate-700"
          >
            Email Address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="adebayo@example.com"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
          />
        </div>

        {/* Phone */}
        <div className="space-y-1">
          <label
            htmlFor="phone"
            className="block text-xs font-semibold text-slate-700"
          >
            Phone Number
          </label>
          <div className="relative flex rounded-xl border border-slate-200 bg-[#F9FAFB] focus-within:bg-white focus-within:border-navy focus-within:ring-4 focus-within:ring-navy/5 transition-all">
            <span className="inline-flex items-center px-3 text-xs font-bold text-slate-600 border-r border-slate-200 bg-slate-100/60 select-none rounded-l-xl">
              🇳🇬 +234
            </span>
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              placeholder="801 234 5678"
              className="w-full px-3 py-2.5 text-navy placeholder:text-slate-400 text-sm focus:outline-none bg-transparent rounded-r-xl"
            />
          </div>
        </div>

        {/* Password & Confirm */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              placeholder="Min. 8 chars"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-slate-700"
            >
              Confirm
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              placeholder="Repeat password"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
            />
          </div>
        </div>

        {/* Action Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-navy hover:bg-slate-900 active:scale-[0.99] text-white text-xs font-extrabold uppercase tracking-widest shadow-md transition-all disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>CREATING ACCOUNT...</span>
            </>
          ) : (
            <span>CREATE {role.toUpperCase()} ACCOUNT</span>
          )}
        </button>
      </form>

      {/* Switch Link */}
      <p className="text-center text-xs text-slate-500 pt-1">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-bold text-navy hover:text-brand transition-colors"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}