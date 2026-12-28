/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { resetPasswordAction } from "@/actions/auth.actions";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

function ResetPasswordFormContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Password validation checks
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!hasMinLength) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.set("token", token);
      formData.set("password", password);
      formData.set("confirmPassword", confirmPassword);

      const result = await resetPasswordAction(formData);

      if (!result.success) {
        setError(
          result.error ||
            "Unable to reset password. The link may have expired.",
        );
        return;
      }

      setIsSuccess(true);
      setTimeout(() => {
        router.push("/login?reset=1");
      }, 2000);
    } catch {
      setError("An unexpected network error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  // State 1: Invalid or Missing Token
  if (!token) {
    return (
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-400/20 dark:text-amber-400">
          <AlertCircle className="h-7 w-7" />
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
          Invalid or Expired Link
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-400">
          This password reset link is invalid or has already been used. For your
          security, reset links expire after 30 minutes.
        </p>

        <div className="mt-8 space-y-3">
          <Link
            href="/forgot-password"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-brand-500 hover:shadow-md active:scale-[0.98]"
          >
            <KeyRound className="h-4 w-4" />
            <span>Request a New Reset Link</span>
          </Link>

          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-navy-200 py-3.5 text-xs font-bold text-navy-800 transition-colors hover:bg-navy-50 dark:border-navy-700 dark:text-navy-200 dark:hover:bg-navy-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  // State 2: Reset Successful
  if (isSuccess) {
    return (
      <div className="w-full max-w-md animate-fade-in text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-600 dark:bg-brand-400/20 dark:text-brand-400">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
          Password Updated!
        </h1>
        <p className="mt-2 text-sm text-navy-600 dark:text-navy-400">
          Your new password has been saved securely. Redirecting you to sign
          in...
        </p>

        <div className="mt-6 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      </div>
    );
  }

  // State 3: Active Reset Form
  return (
    <div className="w-full max-w-md animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1 text-xs font-bold text-brand-700 dark:text-brand-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Secure Password Update</span>
        </div>

        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl dark:text-white">
          Create new password
        </h1>
        <p className="mt-1 text-xs text-navy-600 sm:text-sm dark:text-navy-400">
          Choose a strong password with at least 8 characters.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* New Password */}
        <div>
          <label
            htmlFor="password"
            className="block text-xs font-bold uppercase tracking-wider text-navy-700 dark:text-navy-300"
          >
            New Password
          </label>
          <div className="relative mt-1.5 flex items-center">
            <Lock className="pointer-events-none absolute left-4 h-4 w-4 text-navy-400" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              placeholder="••••••••••••"
              className="w-full rounded-2xl border border-navy-800/10 bg-white py-3.5 pr-11 pl-11 text-sm text-navy-950 placeholder-navy-300 transition-all focus:border-brand-500 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 dark:border-navy-800 dark:bg-navy-900 dark:text-white dark:placeholder-navy-600"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3.5 rounded-lg p-1 text-navy-400 hover:text-navy-700 dark:hover:text-white"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-bold uppercase tracking-wider text-navy-700 dark:text-navy-300"
          >
            Confirm New Password
          </label>
          <div className="relative mt-1.5 flex items-center">
            <Lock className="pointer-events-none absolute left-4 h-4 w-4 text-navy-400" />
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
              placeholder="••••••••••••"
              className="w-full rounded-2xl border border-navy-800/10 bg-white py-3.5 pr-11 pl-11 text-sm text-navy-950 placeholder-navy-300 transition-all focus:border-brand-500 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 dark:border-navy-800 dark:bg-navy-900 dark:text-white dark:placeholder-navy-600"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute right-3.5 rounded-lg p-1 text-navy-400 hover:text-navy-700 dark:hover:text-white"
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
              }
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Password Strength Checklist */}
        <div className="rounded-xl bg-cream/70 p-3.5 text-xs text-navy-700 dark:bg-navy-950/60 dark:text-navy-300">
          <p className="text-[11px] font-bold text-navy-800 dark:text-navy-200">
            Password Requirements:
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={cn(
                  "h-3.5 w-3.5 transition-colors",
                  hasMinLength
                    ? "text-brand-600"
                    : "text-navy-300 dark:text-navy-600",
                )}
              />
              <span
                className={cn(
                  hasMinLength && "font-semibold text-navy-950 dark:text-white",
                )}
              >
                At least 8 characters
              </span>
            </div>

            <div className="flex items-center gap-2">
              <CheckCircle2
                className={cn(
                  "h-3.5 w-3.5 transition-colors",
                  hasNumber && hasLetter
                    ? "text-brand-600"
                    : "text-navy-300 dark:text-navy-600",
                )}
              />
              <span
                className={cn(
                  hasNumber &&
                    hasLetter &&
                    "font-semibold text-navy-950 dark:text-white",
                )}
              >
                Includes letters and numbers
              </span>
            </div>

            <div className="flex items-center gap-2">
              <CheckCircle2
                className={cn(
                  "h-3.5 w-3.5 transition-colors",
                  passwordsMatch
                    ? "text-brand-600"
                    : "text-navy-300 dark:text-navy-600",
                )}
              />
              <span
                className={cn(
                  passwordsMatch &&
                    "font-semibold text-navy-950 dark:text-white",
                )}
              >
                Passwords match
              </span>
            </div>
          </div>
        </div>

        {/* Error Alert Box */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs font-medium text-red-700 dark:border-red-400/20 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !hasMinLength || !passwordsMatch}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-brand-600 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand-600 dark:hover:bg-brand-500"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving New Password...</span>
            </>
          ) : (
            <>
              <KeyRound className="h-4 w-4" />
              <span>Update Password</span>
            </>
          )}
        </button>
      </form>

      {/* Footer Navigation */}
      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-700 hover:text-brand-600 dark:text-navy-300 dark:hover:text-brand-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Remember your password? Sign in</span>
        </Link>
      </div>
    </div>
  );
}

function ResetPasswordSkeleton() {
  return (
    <div className="w-full max-w-md animate-pulse space-y-4">
      <div className="h-6 w-1/3 rounded-lg bg-navy-100 dark:bg-navy-800" />
      <div className="h-4 w-2/3 rounded-lg bg-navy-50 dark:bg-navy-800/60" />
      <div className="h-12 w-full rounded-2xl bg-navy-100 dark:bg-navy-800" />
      <div className="h-12 w-full rounded-2xl bg-navy-100 dark:bg-navy-800" />
      <div className="h-12 w-full rounded-2xl bg-navy-200 dark:bg-navy-700" />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordSkeleton />}>
      <ResetPasswordFormContent />
    </Suspense>
  );
}
