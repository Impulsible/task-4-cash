"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { withdrawApplicationAction } from "@/actions/quote.actions";

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm("Withdraw this application?")) return;
    startTransition(async () => {
      const formData = new FormData();
      formData.set("applicationId", applicationId);
      const result = await withdrawApplicationAction(formData);
      if (result.success) {
        router.refresh();
      } else {
        alert(result.error);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-ink hover:bg-slate-100 disabled:opacity-50"
    >
      {isPending ? "Withdrawing..." : "Withdraw"}
    </button>
  );
}
