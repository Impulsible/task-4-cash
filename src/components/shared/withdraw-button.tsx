'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { withdrawApplicationAction } from '@/modules/applications/actions';

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm('Withdraw this application?')) return;
    startTransition(async () => {
      const result = await withdrawApplicationAction(applicationId);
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
      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#263746] hover:bg-slate-100 disabled:opacity-50"
    >
      {isPending ? 'Withdrawing...' : 'Withdraw'}
    </button>
  );
}
