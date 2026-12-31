"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Loader2,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

type LoginValues = z.infer<typeof loginSchema>;

/**
 * Validates and sanitizes in-app return paths to prevent Open Redirect attacks.
 * Rejects external domains, protocol-relative URLs, and authentication route loops.
 */
function getSafeRedirectUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  // Must begin with a single slash (blocks https://, //evil.com, and /\evil.com)
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return null;
  }

  // Prevent back-to-auth redirect loops
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("/login") ||
    lower.startsWith("/register") ||
    lower.startsWith("/forgot-password")
  ) {
    return null;
  }

  return trimmed;
}

export function LoginForm() {
  const searchParams = useSearchParams();
  const rawReturnTo =
    searchParams?.get("returnTo") ||
    searchParams?.get("redirect") ||
    searchParams?.get("callbackUrl");

  const returnTo = React.useMemo(
    () => getSafeRedirectUrl(rawReturnTo),
    [rawReturnTo],
  );

  const [serverError, setServerError] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  // Generate unique accessible element IDs for WCAG 2.1 AA compliance
  const formId = React.useId();
  const emailId = `${formId}-email`;
  const emailErrorId = `${formId}-email-error`;
  const passwordId = `${formId}-password`;
  const passwordErrorId = `${formId}-password-error`;
  const rememberMeId = `${formId}-remember-me`;
  const serverErrorId = `${formId}-server-error`;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email.trim().toLowerCase(),
          password: values.password,
          rememberMe: values.rememberMe,
          returnTo: returnTo || undefined,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        setServerError(
          data?.message ||
            data?.error ||
            "Invalid email or password. Please verify your credentials and try again.",
        );
        return;
      }

      setIsRedirecting(true);

      const userRole = (data.user?.role || data.role || "").toLowerCase();
      const isAdmin =
        userRole === "admin" ||
        values.email.trim().toLowerCase() === "admin@task4cash.com.ng";

      let target = "/dashboard";

      // Role-based target determination with safe boundary gating
      if (isAdmin) {
        target =
          returnTo && returnTo.startsWith("/admin") ? returnTo : "/admin";
      } else if (returnTo) {
        target = returnTo;
      } else if (data.redirectUrl || data.redirectTo) {
        target = getSafeRedirectUrl(data.redirectUrl || data.redirectTo) || "/dashboard";
      } else if (userRole === "tasker") {
        target = "/tasker/dashboard";
      }

      // Hard redirect replaces browser history to load server session cookies cleanly
      window.location.replace(target);
    } catch {
      setServerError(
        "A network error occurred while connecting to the Lagos authentication server. Please check your internet connection and try again.",
      );
      setIsRedirecting(false);
    }
  };

  const registerHref = returnTo
    ? `/register?callbackUrl=${encodeURIComponent(returnTo)}`
    : "/register";

  const forgotPasswordHref = returnTo
    ? `/forgot-password?callbackUrl=${encodeURIComponent(returnTo)}`
    : "/forgot-password";

  return (
    <div className="w-full">
      {/* Welcome Back Header */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          Welcome back
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Sign in to your account to manage your tasks, evaluate bids, and track
          escrow payouts.
        </p>
      </div>

      {/* Server Error Alert */}
      {serverError && (
        <div
          id={serverErrorId}
          role="alert"
          aria-live="assertive"
          className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 shadow-xs dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle
            className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-bold">Sign-in failed</p>
            <p className="leading-relaxed text-rose-800 dark:text-rose-300">
              {serverError}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {/* Email Address */}
        <div>
          <label
            htmlFor={emailId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              id={emailId}
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              disabled={isSubmitting || isRedirecting}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? emailErrorId : undefined}
              {...register("email")}
              onChange={(e) => {
                setValue("email", e.target.value.trim().toLowerCase());
                if (serverError) setServerError(null);
              }}
              className={`w-full min-h-11 rounded-xl border pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 bg-slate-50/80 placeholder:text-slate-400 transition-all focus:bg-white focus:outline-hidden focus:ring-2 dark:bg-slate-800/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                errors.email
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-800 dark:focus:border-rose-500"
                  : "border-slate-300 focus:border-[#087F5B] focus:ring-[#087F5B]/20 dark:border-slate-700 dark:focus:border-emerald-500"
              }`}
            />
          </div>
          {errors.email && (
            <p
              id={emailErrorId}
              role="alert"
              className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <label
              htmlFor={passwordId}
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <Link
              href={forgotPasswordHref}
              className="inline-flex items-center min-h-11 text-xs font-semibold text-[#087F5B] hover:text-[#066347] transition-colors dark:text-emerald-400 dark:hover:text-emerald-300 underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              id={passwordId}
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={isSubmitting || isRedirecting}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? passwordErrorId : undefined}
              {...register("password")}
              onChange={(e) => {
                register("password").onChange(e);
                if (serverError) setServerError(null);
              }}
              className={`w-full min-h-11 rounded-xl border pl-10 pr-12 py-2.5 text-xs sm:text-sm text-slate-900 bg-slate-50/80 placeholder:text-slate-400 transition-all focus:bg-white focus:outline-hidden focus:ring-2 dark:bg-slate-800/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                errors.password
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-800 dark:focus:border-rose-500"
                  : "border-slate-300 focus:border-[#087F5B] focus:ring-[#087F5B]/20 dark:border-slate-700 dark:focus:border-emerald-500"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              disabled={isSubmitting || isRedirecting}
              className="absolute right-1 top-1/2 -translate-y-1/2 flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer dark:text-slate-500 dark:hover:text-slate-300"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p
              id={passwordErrorId}
              role="alert"
              className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember Me Checkbox */}
        <div className="flex items-center justify-between pt-0.5">
          <label
            htmlFor={rememberMeId}
            className="flex min-h-11 items-center gap-2.5 cursor-pointer select-none"
          >
            <input
              id={rememberMeId}
              type="checkbox"
              {...register("rememberMe")}
              disabled={isSubmitting || isRedirecting}
              className="h-4 w-4 rounded border-slate-300 text-[#087F5B] focus:ring-[#087F5B] accent-[#087F5B] cursor-pointer dark:border-slate-700 dark:bg-slate-800"
            />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Keep me signed in on this device
            </span>
          </label>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || isRedirecting}
          className="w-full mt-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-[#066347] active:scale-[0.99] transition-all disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
        >
          {isRedirecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Redirecting to workspace…</span>
            </>
          ) : isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Verifying credentials…</span>
            </>
          ) : (
            <>
              <span>Sign In to Dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {/* Escrow Guarantee Banner */}
      <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs font-medium text-slate-600 dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-300">
        <ShieldCheck
          className="h-4 w-4 text-[#087F5B] dark:text-emerald-400 shrink-0"
          aria-hidden="true"
        />
        <span>
          100% Escrow Protected — Payouts release when work is approved
        </span>
      </div>

      {/* Register Link */}
      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
        Don&apos;t have an account yet?{" "}
        <Link
          href={registerHref}
          className="inline-flex min-h-11 items-center font-bold text-[#087F5B] hover:text-[#066347] transition-colors underline-offset-4 hover:underline cursor-pointer dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default LoginForm;