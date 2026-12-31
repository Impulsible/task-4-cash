"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import {
  updateClientPhoneAction,
  type ClientVerificationState,
} from "@/actions/client-verification";
import type { ClientTrustProfile } from "@/lib/clients/trust";
import {
  ShieldCheck,
  CreditCard,
  Phone,
  CheckCircle2,
  Lock,
  ArrowRight,
  Loader2,
  Sparkles,
} from "lucide-react";

export interface ClientVerificationCardProps {
  profile?: ClientTrustProfile | null;
  phone?: string | null;
  isPaymentVerified?: boolean;
  isIdVerified?: boolean;
  totalTasksPosted?: number;
}

const initialState: ClientVerificationState = {};

export function ClientVerificationCard({
  profile,
  phone: propPhone,
  isPaymentVerified: propIsPaymentVerified,
  isIdVerified: propIsIdVerified,
  totalTasksPosted: propTotalTasksPosted,
}: ClientVerificationCardProps) {
  const [state, formAction, isPending] = useActionState(
    updateClientPhoneAction,
    initialState
  );
  const [showPhoneInput, setShowPhoneInput] = React.useState(false);

  // Reconcile props from trust profile object or individual fields
  const phone = profile?.phone ?? propPhone ?? null;
  const isPaymentVerified =
    profile?.isPaymentVerified ?? propIsPaymentVerified ?? false;
  const isIdVerified = profile?.isIdVerified ?? propIsIdVerified ?? false;
  const totalTasksPosted =
    profile?.totalTasksPosted ?? propTotalTasksPosted ?? 0;

  const isPhoneVerified = Boolean(
    profile?.isPhoneVerified || (phone && phone.trim().length >= 10)
  );

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#087F5B] shrink-0" />
            <span>Client Trust & Verification</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verified clients receive faster proposals from top-rated Lagos taskers.
          </p>
        </div>

        {totalTasksPosted > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Sparkles className="h-3 w-3 text-amber-500" />
            <span>
              {totalTasksPosted} {totalTasksPosted === 1 ? "task" : "tasks"}
            </span>
          </span>
        )}
      </div>

      {state.success && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      {state.error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs rounded-xl">
          {state.error}
        </div>
      )}

      <div className="space-y-2.5 pt-1">
        {/* Tier 1: Contact / Phone */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center ${
                isPhoneVerified
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}
            >
              <Phone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                Phone & Direct Contact
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isPhoneVerified
                  ? `Connected: ${phone}`
                  : "Required so hired taskers can reach you upon arrival."}
              </p>
            </div>
          </div>

          {isPhoneVerified ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Verified
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setShowPhoneInput(!showPhoneInput)}
              className="text-xs font-bold text-[#087F5B] hover:text-[#066347] dark:text-emerald-400 hover:underline min-h-11 px-2.5 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              {showPhoneInput ? "Cancel" : "Add Phone"}
            </button>
          )}
        </div>

        {/* Inline Phone Form */}
        {!isPhoneVerified && showPhoneInput && (
          <form
            action={formAction}
            className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="tel"
              name="phone"
              required
              placeholder="e.g. 08012345678"
              defaultValue={phone ?? ""}
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white min-h-11 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold text-white bg-[#087F5B] hover:bg-[#066347] rounded-lg transition-colors min-h-11 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Phone</span>
            </button>
          </form>
        )}

        {/* Tier 2: Payment Verified */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center ${
                isPaymentVerified
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}
            >
              <CreditCard className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                Payment Method Verified
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isPaymentVerified
                  ? "Active · Escrow payment history recorded."
                  : "Auto-verified when you fund your first task escrow."}
              </p>
            </div>
          </div>

          {isPaymentVerified ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Verified
            </span>
          ) : (
            <Link
              href="/tasks/create"
              className="text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 min-h-11 px-2.5 shrink-0"
            >
              <span>Post Task</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        {/* Tier 3: Identity / NIN Verification */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center ${
                isIdVerified
                  ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}
            >
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                National Identity (NIN)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isIdVerified
                  ? "Government NIN Verified"
                  : "Recommended for private in-home projects."}
              </p>
            </div>
          </div>

          {isIdVerified ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400">
              <CheckCircle2 className="h-4 w-4" /> Verified
            </span>
          ) : (
            <Link
              href="/profile/verification"
              className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline min-h-11 flex items-center px-2.5 shrink-0"
            >
              Verify NIN
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}