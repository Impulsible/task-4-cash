/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/actions/auth.actions";
import {
  Mail,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.set("email", email);

      const result = await forgotPasswordAction(formData);

      if (!result.success) {
        setError(
          result.error || "Unable to process request. Please try again.",
        );
        return;
      }

      setDevResetUrl(result.devResetUrl || result.data?.devResetUrl || null);
      setSubmitted(true);
    } catch {
      setError("An unexpected network error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  // State 1: Link Sent / Check Inbox Screen
  if (submitted) {
    return (
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600 dark:bg-brand-400/20 dark:text-brand-400">
          <Mail className="h-7 w-7" />
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
          Check your inbox
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-400">
          If an account exists for{" "}
          <strong className="text-navy-950 dark:text-white">{email}</strong>, we
          have dispatched a secure password reset link. The link expires in 30
          minutes.
        </p>

        {/* Development Helper Box */}
        {devResetUrl && (
          <div className="mt-6 rounded-2xl border border-brand-500/20 bg-brand-50/70 p-4 dark:border-brand-400/30 dark:bg-brand-950/40">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-800 dark:text-brand-300">
              <KeyRound className="h-4 w-4" />
              <span>Dev Mode Shortcut Link</span>
            </div>
            <p className="mt-1 text-[11px] text-navy-600 dark:text-navy-400">
              Click below to test the password reset flow directly in local
              development:
            </p>
            <Link
              href={devResetUrl}
              className="mt-2 inline-flex items-center gap-1.5 break-all rounded-xl bg-white px-3 py-2 text-xs font-semibold text-brand-700 shadow-xs hover:underline dark:bg-navy-900 dark:text-brand-300"
            >
              <span>Open Reset Password Screen</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        )}

        <div className="mt-8 space-y-3">
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setDevResetUrl(null);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-navy-200 py-3.5 text-xs font-bold text-navy-800 transition-colors hover:bg-navy-50 dark:border-navy-700 dark:text-navy-200 dark:hover:bg-navy-900"
          >
            <span>Try another email address</span>
          </button>

          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 py-3.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-navy-800 dark:bg-brand-600 dark:hover:bg-brand-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  // State 2: Request Reset Link Form
  return (
    <div className="w-full max-w-md animate-fade-in">
      <div className="mb-6">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-bold text-gold-700 dark:text-gold-300">
          <KeyRound className="h-3.5 w-3.5" />
          <span>Account Recovery</span>
        </div>

        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl dark:text-white">
          Forgot password?
        </h1>
        <p className="mt-1 text-xs text-navy-600 sm:text-sm dark:text-navy-400">
          Enter your registered email address and we will send you a secure link
          to reset your account password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-bold uppercase tracking-wider text-navy-700 dark:text-navy-300"
          >
            Email Address
          </label>
          <div className="relative mt-1.5 flex items-center">
            <Mail className="pointer-events-none absolute left-4 h-4 w-4 text-navy-400" />
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              placeholder="e.g. adewale@gmail.com"
              className="w-full rounded-2xl border border-navy-800/10 bg-white py-3.5 pr-4 pl-11 text-sm text-navy-950 placeholder-navy-300 transition-all focus:border-brand-500 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 dark:border-navy-800 dark:bg-navy-900 dark:text-white dark:placeholder-navy-600"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs font-medium text-red-700 dark:border-red-400/20 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading || !email.includes("@")}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-brand-500 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Sending Reset Link...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Send Reset Link</span>
            </>
          )}
        </button>
      </form>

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
