/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { verifyEmailAction } from "@/actions/auth.actions";
import {
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const userId = searchParams.get("userId");
  const sent = searchParams.get("sent");

  const [status, setStatus] = useState<
    "idle" | "verifying" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;

    setStatus("verifying");
    const formData = new FormData();
    formData.set("token", token);
    if (userId) formData.set("userId", userId);

    verifyEmailAction(formData).then((result) => {
      if (result.success) {
        setStatus("success");
        setMessage(
          result.message ||
            "Your email address has been verified successfully.",
        );
      } else {
        setStatus("error");
        setMessage(
          result.error ||
            "Unable to verify email address. The link may have expired.",
        );
      }
    });
  }, [token, userId]);

  // State 1: Fresh Registration / Activation Sent
  if (sent === "1" || (!token && status === "idle")) {
    return (
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600 dark:bg-brand-400/20 dark:text-brand-400">
          <Mail className="h-7 w-7" />
        </div>

        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1 text-xs font-bold text-brand-700 dark:text-brand-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Account Activation</span>
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
          Check your inbox
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-400">
          We have sent a verification link to your email address. Please click
          the link to activate your account and start posting or accepting
          tasks.
        </p>

        <div className="mt-8 space-y-3">
          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-brand-500 hover:shadow-md active:scale-[0.98]"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // State 2: Actively Verifying Token
  if (status === "verifying") {
    return (
      <div className="w-full max-w-md animate-fade-in text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-100 text-navy-800 dark:bg-navy-800 dark:text-navy-200">
          <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
          Verifying your email...
        </h1>
        <p className="mt-2 text-sm text-navy-600 dark:text-navy-400">
          Please wait while we validate your activation token with the Task 4
          Cash security vault.
        </p>
      </div>
    );
  }

  // State 3: Verification Success
  if (status === "success") {
    return (
      <div className="w-full max-w-md animate-fade-in text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-500/10 text-brand-600 dark:bg-brand-400/20 dark:text-brand-400">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
          Email Verified!
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-400">
          {message} Your account is fully active and protected by the Task 4
          Cash Escrow Vault.
        </p>

        <div className="mt-8">
          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-brand-500 hover:shadow-md active:scale-[0.98]"
          >
            <span>Sign In to Account</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // State 4: Verification Error / Expired Link
  return (
    <div className="w-full max-w-md animate-fade-in">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:bg-red-400/20 dark:text-red-400">
        <AlertCircle className="h-7 w-7" />
      </div>

      <h1 className="font-heading text-2xl font-extrabold text-navy-950 sm:text-3xl dark:text-white">
        Verification Failed
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-red-600 dark:text-red-400">
        {message}
      </p>

      <div className="mt-8 space-y-3">
        <Link
          href="/login"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 py-3.5 text-sm font-bold text-white shadow-xs transition-all hover:bg-navy-800 dark:bg-brand-600 dark:hover:bg-brand-500"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
}

function VerifyEmailSkeleton() {
  return (
    <div className="w-full max-w-md animate-pulse space-y-4">
      <div className="h-14 w-14 rounded-2xl bg-navy-100 dark:bg-navy-800" />
      <div className="h-6 w-2/3 rounded-lg bg-navy-100 dark:bg-navy-800" />
      <div className="h-4 w-full rounded-lg bg-navy-50 dark:bg-navy-800/60" />
      <div className="h-12 w-full rounded-2xl bg-navy-200 dark:bg-navy-700" />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<VerifyEmailSkeleton />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
