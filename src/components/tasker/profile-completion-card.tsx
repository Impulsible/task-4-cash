// src/components/tasker/profile-completion-card.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import type { ProfileCompletionReport } from "@/lib/profile-completion";

export function ProfileCompletionCard({
  report,
  taskerName,
}: {
  report: ProfileCompletionReport;
  taskerName: string;
}) {
  if (report.isFullyComplete) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-emerald-200 bg-linear-to-r from-emerald-50 via-teal-50 to-emerald-100 p-6 shadow-xs dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-emerald-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Profile 100% Complete &amp; Verified!
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-3 w-3" />
                  Top Match
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Your profile is fully optimized for Customer recommendations and
                direct quotes.
              </p>
            </div>
          </div>

          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <span>Manage Profile</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-amber-200/90 bg-linear-to-b from-amber-50/60 to-white p-6 shadow-xs dark:border-amber-900/40 dark:from-slate-900 dark:to-slate-900">
      {/* Header & Percentage */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
              Account Setup
            </span>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Complete Your Tasker Profile
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Welcome, {taskerName}! Customers only hire taskers with completed
            profiles and verified skills.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="text-right">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {report.score}%
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Completed
            </span>
          </div>

          <div className="h-12 w-12 rounded-full border-4 border-slate-100 dark:border-slate-800 relative flex items-center justify-center">
            <svg
              className="h-full w-full -rotate-90 transform"
              viewBox="0 0 36 36"
            >
              <path
                className="text-slate-100 dark:text-slate-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-emerald-600 transition-all duration-500"
                strokeDasharray={`${report.score}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-600 transition-all duration-500"
          style={{ width: `${report.score}%` }}
        />
      </div>

      {/* Checklist items */}
      <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {report.steps.map((step) => (
          <Link
            key={step.id}
            href={step.href}
            className={`group flex items-start justify-between rounded-2xl border p-3.5 transition-all ${
              step.isComplete
                ? "border-emerald-200/80 bg-emerald-50/40 text-slate-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-slate-200"
                : "border-slate-200 bg-white hover:border-emerald-500 hover:shadow-xs dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-emerald-500"
            }`}
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-xs font-bold ${
                    step.isComplete
                      ? "text-emerald-900 line-through opacity-70 dark:text-emerald-300"
                      : "text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400"
                  }`}
                >
                  {step.title}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {step.description}
              </p>
            </div>

            <div className="ml-2 shrink-0">
              {step.isComplete ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-emerald-600 dark:text-slate-600" />
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
