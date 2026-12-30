/* eslint-disable @next/next/no-location-assign-relative-destination */
"use client";

import { useState } from "react";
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
} from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const searchParams = useSearchParams();
  const rawReturnTo =
    searchParams?.get("returnTo") ||
    searchParams?.get("redirect") ||
    searchParams?.get("callbackUrl");

  // Guard against redirecting back to login
  const returnTo =
    rawReturnTo && !rawReturnTo.includes("/login") ? rawReturnTo : null;

  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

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
    },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          returnTo: returnTo || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setServerError(
          data.message || data.error || "Invalid email or password",
        );
        return;
      }

      setIsRedirecting(true);

      const userRole = (data.user?.role || data.role || "").toLowerCase();
      const isAdmin =
        userRole === "admin" ||
        values.email.trim().toLowerCase() === "admin@task4cash.com.ng";

      let target = "/dashboard";

      // Super Admin priority
      if (isAdmin) {
        target = returnTo && returnTo.startsWith("/admin") ? returnTo : "/admin";
      } else if (returnTo) {
        target = returnTo;
      } else if (data.redirectUrl || data.redirectTo) {
        target = data.redirectUrl || data.redirectTo;
      } else if (userRole === "tasker") {
        target = "/tasker/dashboard";
      }

      window.location.replace(target);
    } catch {
      setServerError(
        "An unexpected network error occurred. Please check your connection.",
      );
      setIsRedirecting(false);
    }
  };

  return (
    <div className="w-full">
      {/* Welcome Back Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Sign in to your account to manage your tasks and payouts.
        </p>
      </div>

      {serverError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 animate-in fade-in duration-200">
          <p className="font-bold">Login Failed</p>
          <p className="mt-0.5">{serverError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email Address */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              disabled={isSubmitting || isRedirecting}
              {...register("email")}
              onChange={(e) => {
                setValue("email", e.target.value.trim().toLowerCase());
                if (serverError) setServerError(null);
              }}
              className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm text-slate-900 bg-slate-50/70 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                errors.email
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-100"
                  : "border-slate-300 focus:border-emerald-500 focus:ring-emerald-100"
              }`}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-rose-600 font-medium">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={isSubmitting || isRedirecting}
              {...register("password")}
              onChange={(e) => {
                register("password").onChange(e);
                if (serverError) setServerError(null);
              }}
              className={`w-full rounded-xl border pl-10 pr-10 py-2.5 text-sm text-slate-900 bg-slate-50/70 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                errors.password
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-100"
                  : "border-slate-300 focus:border-emerald-500 focus:ring-emerald-100"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none p-1 cursor-pointer"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-rose-600 font-medium">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember Me */}
        <div className="flex items-center justify-between pt-0.5">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
            />
            <span className="text-xs font-medium text-slate-600">
              Keep me signed in
            </span>
          </label>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || isRedirecting}
          className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.99] transition-all disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
        >
          {isRedirecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Redirecting...</span>
            </>
          ) : isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Verifying credentials...</span>
            </>
          ) : (
            <>
              <span>Sign In to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Escrow Guarantee Banner */}
      <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-2.5 text-xs text-slate-600">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          100% Escrow Protected — Payouts release when work is approved
        </span>
      </div>

      {/* Register Link */}
      <p className="mt-5 text-center text-xs text-slate-500 font-medium">
        Don&apos;t have an account yet?{" "}
        <Link
          href="/register"
          className="font-bold text-emerald-600 hover:text-emerald-700 transition-colors underline-offset-4 hover:underline cursor-pointer"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default LoginForm;