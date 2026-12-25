'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Loader2,
  Briefcase,
  UserCheck,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { registerAction } from '@/actions/auth.actions';

interface RegisterFormProps {
  initialRole?: 'customer' | 'tasker';
  redirectTo?: string;
}

export function RegisterForm({
  initialRole = 'customer',
  redirectTo,
}: RegisterFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<'customer' | 'tasker'>(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.set('role', role);

    // Sanitize phone number (remove leading 0 if typed with +234)
    const rawPhone = (formData.get('phone') as string || '').trim();
    const cleanPhone = rawPhone.startsWith('0') ? rawPhone.slice(1) : rawPhone;
    formData.set('phone', cleanPhone);

    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    try {
      const res = await registerAction(formData);

      if (!res.success) {
        setError(res.error || 'Failed to create account.');
        setLoading(false);
      } else {
        const destination =
          res.redirectTo ||
          redirectTo ||
          (role === 'tasker' ? '/tasker/dashboard' : '/dashboard');
        router.push(destination);
        router.refresh();
      }
    } catch {
      setError('An unexpected network error occurred. Please try again.');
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
              ? 'bg-white text-navy shadow-xs border border-slate-200/60'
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
              ? 'bg-white text-navy shadow-xs border border-slate-200/60'
              : 'text-slate-500 hover:text-navy'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-gold" />
          <span>Work (Tasker / Artisan)</span>
        </button>
      </div>

      {/* Role Context Hint */}
      <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs text-slate-600 flex items-start gap-2">
        {role === 'customer' ? (
          <>
            <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
            <span>
              Post tasks for free and hire verified Lagos artisans with <strong>100% Escrow Protection</strong>.
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Find artisan tasks across Lagos, quote your price, and receive <strong>guaranteed bank payouts</strong>.
            </span>
          </>
        )}
      </div>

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
            autoComplete="name"
            placeholder={role === 'tasker' ? 'Emeka Obi (Pro Electrician)' : 'Adebayo Ogunlesi'}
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
            autoComplete="email"
            placeholder="yourname@example.com"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
          />
        </div>

        {/* Phone */}
        <div className="space-y-1">
          <label
            htmlFor="phone"
            className="block text-xs font-semibold text-slate-700"
          >
            Phone Number (WhatsApp Enabled)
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
              autoComplete="tel"
              placeholder="801 234 5678"
              className="w-full px-3 py-2.5 text-navy placeholder:text-slate-400 text-sm focus:outline-none bg-transparent rounded-r-xl"
            />
          </div>
        </div>

        {/* Password & Confirm with Eye Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Password */}
          <div className="space-y-1">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Min. 8 chars"
                className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-slate-700"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Repeat password"
                className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Terms Agreement Note */}
        <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
          By signing up, you agree to Task 4 Cash&apos;s{' '}
          <Link href="/terms" className="text-navy font-semibold hover:underline">
            Terms of Service
          </Link>
          ,{' '}
          <Link href="/privacy" className="text-navy font-semibold hover:underline">
            Privacy Policy
          </Link>
          , and Escrow Rules.
        </p>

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