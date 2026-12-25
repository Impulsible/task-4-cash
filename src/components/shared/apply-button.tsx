'use client';

import { useState } from 'react';
import { ApplicationForm } from '@/components/forms/application-form';

interface ApplyButtonProps {
  taskId: string;
  taskBudgetMax?: number | null;
  currency: string;
}

export function ApplyButton({ taskId, taskBudgetMax, currency }: ApplyButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066347]"
        >
          Apply to this task
        </button>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-3 text-base font-semibold text-[#172B3A]">Your application</h3>
          <ApplicationForm taskId={taskId} taskBudgetMax={taskBudgetMax} currency={currency} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-3 text-xs text-slate-500 hover:underline"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
