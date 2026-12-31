"use client";

import * as React from "react";
import {
  ShieldCheck,
  CreditCard,
  Phone,
  Award,
  AlertCircle,
  CheckCircle2,
  Lock,
} from "lucide-react";

export interface ClientTrustBadgeProps {
  isPhoneVerified?: boolean | null;
  isPaymentVerified?: boolean | null;
  isIdentityVerified?: boolean | null;
  customerVerificationTier?: string | null;
  completedHiresCount?: number | null;
  totalSpent?: number | null;
  size?: "sm" | "md" | "lg";
  showDetails?: boolean;
}

export function ClientTrustBadge({
  isPhoneVerified,
  isPaymentVerified,
  isIdentityVerified,
  customerVerificationTier,
  completedHiresCount = 0,
  totalSpent = 0,
  size = "md",
  showDetails = false,
}: ClientTrustBadgeProps) {
  const hasPhone = Boolean(isPhoneVerified);
  const hasPayment = Boolean(
    isPaymentVerified || (totalSpent && totalSpent > 0),
  );
  const hasIdentity = Boolean(
    isIdentityVerified || customerVerificationTier === "nin_verified",
  );
  const hires = Number(completedHiresCount) || 0;

  // Determine Primary Badge
  let badgeLabel = "New Customer";
  let badgeColor = "bg-slate-800 text-slate-300 border-slate-700";
  let Icon = AlertCircle;

  if (hasIdentity) {
    badgeLabel = "NIN Verified Customer";
    badgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/30";
    Icon = Award;
  } else if (hasPayment) {
    badgeLabel = "Payment Verified";
    badgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
    Icon = ShieldCheck;
  } else if (hasPhone) {
    badgeLabel = "Phone Verified";
    badgeColor = "bg-blue-500/10 text-blue-400 border-blue-500/30";
    Icon = Phone;
  }

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px] gap-1",
    md: "px-2.5 py-1 text-xs gap-1.5",
    lg: "px-3.5 py-1.5 text-sm gap-2",
  };

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-3.5 h-3.5",
    lg: "w-4 h-4",
  };

  return (
    <div className="space-y-2">
      {/* Main Pill Badge */}
      <div
        className={`inline-flex items-center font-bold rounded-full border ${badgeColor} ${sizeClasses[size]}`}
      >
        <Icon className={`${iconSizes[size]} shrink-0`} />
        <span>{badgeLabel}</span>
      </div>

      {/* Expanded Trust Checklist (For Task Details Sidebar) */}
      {showDetails && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs space-y-2">
          <div className="font-bold text-slate-200 border-b border-slate-800 pb-1.5 flex items-center justify-between">
            <span>Customer Trust Telemetry</span>
            <span className="text-[11px] text-emerald-400 font-normal">
              Escrow Ready
            </span>
          </div>

          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                Phone Number (OTP)
              </span>
              {hasPhone ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </span>
              ) : (
                <span className="text-slate-500">Unverified</span>
              )}
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                Payment Method / Card
              </span>
              {hasPayment ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> 3DS Verified
                </span>
              ) : (
                <span className="text-slate-500">First-time hire</span>
              )}
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Completed Escrow Hires
              </span>
              <span className="font-bold text-white">{hires} tasks</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
