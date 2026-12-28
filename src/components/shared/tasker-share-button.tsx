"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

interface TaskerShareButtonProps {
  name: string;
  headline?: string | null;
}

export function TaskerShareButton({ name, headline }: TaskerShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const title = `${name} | Task 4 Cash Lagos`;
    const text = `Hire ${name} (${headline || "Verified tasker"}) on Task 4 Cash with 100% Escrow Protection.`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Error sharing profile:", err);
        }
      }
    }

    // Fallback: Copy URL to clipboard
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignored
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-700 shadow-2xs transition-colors hover:bg-navy-50 active:scale-95 dark:border-navy-700 dark:bg-navy-800 dark:text-navy-200 dark:hover:bg-navy-700"
      aria-label="Share tasker profile"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5 text-navy-500" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
