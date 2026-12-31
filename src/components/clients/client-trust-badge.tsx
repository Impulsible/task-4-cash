"use client";

import React from "react";
import { ShieldCheck, CreditCard, PhoneCall, Sparkles } from "lucide-react";
import type { ClientTrustTier } from "@/lib/clients/trust";

interface ClientTrustBadgeProps {
  trustTier: ClientTrustTier;
  totalTasksPosted?: number;
  totalSpentNgn?: number;
  size?: "sm" | "md";
  showStats?: boolean;
}

export function ClientTrustBadge({
  trustTier,
  totalTasksPosted = 0,
  totalSpentNgn = 0,
  size = "md",
  showStats = true,
}: ClientTrustBadgeProps) {
  const isSmall = size === "sm";

  // Tier 4: Fully Verified (NIN + Escrow Payment)
  if (trustTier === "fully_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-linear-to-r from-purple-500/10 to-emerald-500/10 text-purple-800 dark:text-purple-300 border-purple-500/30 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="This client has verified their National Identity (NIN) and successfully completed Paystack/Flutterwave escrow deposits."
      >
        <ShieldCheck
          className={
            isSmall
              ? "w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0"
              : "w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0"
          }
        />
        <span className="font-semibold">ID & Payment Verified</span>
        {showStats && (
          <span className="opacity-75 font-normal">
            {totalSpentNgn > 0
              ? `· ₦${totalSpentNgn.toLocaleString()}`
              : totalTasksPosted > 0
              ? `· ${totalTasksPosted} tasks`
              : ""}
          </span>
        )}
      </div>
    );
  }

  // Tier 3: Government ID (NIN) Verified Only
  if (trustTier === "id_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Government ID Verified: This client has submitted and validated their National Identification Number (NIN)."
      >
        <ShieldCheck
          className={
            isSmall
              ? "w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0"
              : "w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0"
          }
        />
        <span className="font-semibold">NIN Verified</span>
        {showStats && totalTasksPosted > 0 && (
          <span className="opacity-75 font-normal">
            · {totalTasksPosted} {totalTasksPosted === 1 ? "task" : "tasks"}
          </span>
        )}
      </div>
    );
  }

  // Tier 2: Payment Escrow Verified
  if (trustTier === "payment_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Payment Verified: This client has successfully funded tasks through Paystack/Flutterwave Escrow."
      >
        <CreditCard
          className={
            isSmall
              ? "w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0"
              : "w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
          }
        />
        <span className="font-semibold">Payment Verified</span>
        {showStats && (
          <span className="opacity-80 font-normal">
            {totalSpentNgn > 0
              ? `· ₦${totalSpentNgn.toLocaleString()} spent`
              : totalTasksPosted > 0
              ? `· ${totalTasksPosted} posted`
              : ""}
          </span>
        )}
      </div>
    );
  }

  // Tier 1: Contact / Phone Verified
  if (trustTier === "contact_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="This client has verified their Nigerian mobile phone number."
      >
        <PhoneCall
          className={
            isSmall
              ? "w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0"
              : "w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0"
          }
        />
        <span className="font-semibold">Phone Verified</span>
      </div>
    );
  }

  // Tier 0: New Client
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 ${
        isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
      title="New customer on Task4Cash."
    >
      <Sparkles
        className={
          isSmall
            ? "w-3 h-3 text-amber-500 shrink-0"
            : "w-3.5 h-3.5 text-amber-500 shrink-0"
        }
      />
      <span className="font-medium">New Client</span>
    </div>
  );
}