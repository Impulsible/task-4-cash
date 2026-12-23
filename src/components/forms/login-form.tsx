'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { loginAction } from '@/actions/auth.actions';

interface LoginFormProps {
  redirectTo?: string;
}

export function LoginForm({ redirectTo }: LoginFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);

    try {
      const res = await loginAction(formData);
      if (res && !res.success) {
        setError(res.error || 'Invalid email or password.');
        setLoading(false);
      }
    } catch {
      setError('An unexpected network error occurred.');
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Social Buttons (Google & Apple) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setError('Google sign-in will be enabled with OAuth setup.')}
          className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.99] text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 transition-all shadow-2xs cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Google</span>
        </button>

        <button
          type="button"
          onClick={() => setError('Apple sign-in will be enabled with OAuth setup.')}
          className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.99] text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 transition-all shadow-2xs cursor-pointer"
        >
          <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 170 170">
            <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.08-7.7-7.97-12.04-14.68-6.19-9.52-11.02-20.48-14.48-32.88-3.46-12.4-5.2-23.72-5.2-33.97 0-14.35 3.58-26.24 10.74-35.67 7.16-9.43 16.32-14.24 27.48-14.44 4.35 0 9.28 1.15 14.8 3.44 5.51 2.29 9.38 3.51 11.61 3.66 1.8.12 5.8-1.22 12-4.01 6.2-2.8 11.64-4.04 16.33-3.73 12.2.82 21.84 5.48 28.92 13.98-10.66 6.42-15.89 15.22-15.69 26.4.2 8.7 3.48 15.98 9.84 21.84 6.36 5.86 13.9 9.17 22.62 9.93-1.97 5.87-4.3 11.72-6.99 17.55zm-28.75-103.58c0 4.12-1.09 8.28-3.27 12.48-2.18 4.2-5.23 7.85-9.15 10.95-3.48 2.72-7.25 4.54-11.3 5.46-1.12.23-2.18.35-3.18.35-.12-1.1-.18-2.12-.18-3.06 0-4.36 1.18-8.79 3.53-13.29 2.35-4.5 5.53-8.13 9.53-10.89 3.76-2.6 7.64-4.33 11.64-5.2 1.13-.23 2.1-.35 2.9-.35.12 1.22.18 2.41.18 3.55z" />
          </svg>
          <span>Apple</span>
        </button>
      </div>

      {/* Styled Horizontal Divider */}
      <div className="relative flex items-center justify-center my-1">
        <div className="w-full border-t border-slate-200" />
        <span className="absolute bg-white px-3 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
          Or Continue With
        </span>
      </div>

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium text-center">
            {error}
          </div>
        )}

        <input type="hidden" name="redirectTo" value={redirectTo || ''} />

        {/* Email Field */}
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-semibold text-slate-700"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="sadeghsadegi1999@gmail.com"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
          />
        </div>

        {/* Password Field */}
        <div className="space-y-1.5">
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
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className="w-full pl-4 pr-11 py-3 rounded-xl border border-slate-200 bg-[#F9FAFB] text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-navy focus:ring-4 focus:ring-navy/5 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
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

        {/* Forgot Password Link */}
        <div className="text-right pt-0.5">
          <Link
            href="/forgot-password"
            className="text-xs font-bold text-navy hover:text-brand transition-colors"
          >
            Forgot Password?
          </Link>
        </div>

        {/* Solid Navy Action Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-navy hover:bg-slate-900 active:scale-[0.99] text-white text-xs font-extrabold uppercase tracking-widest shadow-md transition-all disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>LOGGING IN...</span>
            </>
          ) : (
            <span>LOGIN</span>
          )}
        </button>
      </form>

      {/* Switch Link */}
      <p className="text-center text-xs text-slate-500 pt-1">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="font-bold text-navy hover:text-brand transition-colors"
        >
          Sign up for free
        </Link>
      </p>
    </div>
  );
}