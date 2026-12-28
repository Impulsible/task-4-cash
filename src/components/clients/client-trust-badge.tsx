"use client";

import React from "react";
import { ShieldCheck, CreditCard, PhoneCall, Sparkles } from "lucide-react";

interface ClientTrustBadgeProps {
  trustTier: "new" | "contact_verified" | "payment_verified" | "id_verified";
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

  if (trustTier === "id_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="This client has verified both their National Identity (NIN) and Paystack Escrow."
      >
        <ShieldCheck className={isSmall ? "w-3 h-3" : "w-3.5 h-3.5 text-purple-600 dark:text-purple-400"} />
        <span className="font-semibold">ID & Payment Verified</span>
        {showStats && totalTasksPosted > 0 && (
          <span className="opacity-70 font-normal">
            · {totalTasksPosted} {totalTasksPosted === 1 ? "task" : "tasks"}
          </span>
        )}
      </div>
    );
  }

  if (trustTier === "payment_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Payment Verified: This client has successfully funded tasks through Paystack Escrow."
      >
        <CreditCard className={isSmall ? "w-3 h-3" : "w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"} />
        <span className="font-semibold">Payment Verified</span>
        {showStats && (
          <span className="opacity-80 font-normal">
            {totalSpentNgn > 0
              ? `· ₦${totalSpentNgn.toLocaleString()} spent`
              : `· ${totalTasksPosted} posted`}
          </span>
        )}
      </div>
    );
  }

  if (trustTier === "contact_verified") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full font-medium border bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20 ${
          isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
        title="This client has verified their Nigerian phone number."
      >
        <PhoneCall className={isSmall ? "w-3 h-3" : "w-3.5 h-3.5 text-blue-600 dark:text-blue-400"} />
        <span>Phone Verified</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full text-muted-foreground bg-muted/60 border border-border/50 ${
        isSmall ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <Sparkles className={isSmall ? "w-3 h-3 text-amber-500" : "w-3.5 h-3.5 text-amber-500"} />
      <span>New Client</span>
    </div>
  );
}