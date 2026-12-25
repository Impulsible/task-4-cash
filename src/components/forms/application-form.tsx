'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { applyToTaskAction } from '@/modules/applications/actions';

interface ApplicationFormProps {
  taskId: string;
  taskBudgetMax?: number | null;
  currency: string;
}

export function ApplicationForm({ taskId, taskBudgetMax, currency }: ApplicationFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const result = await applyToTaskAction(formData);
      if (!result.success) {
        setError(result.error ?? 'Failed to submit application');
        return;
      }
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  }

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]';
  const labelClass = 'block text-sm font-medium text-ink';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input type="hidden" name="taskId" value={taskId} />

      <div>
        <label htmlFor="proposedPrice" className={labelClass}>
          Your price ({currency})
        </label>
        <input
          id="proposedPrice"
          name="proposedPrice"
          type="number"
          min={100}
          required
          defaultValue={taskBudgetMax ? Math.round(taskBudgetMax / 100) : ''}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="estimatedDuration" className={labelClass}>
          Estimated duration (optional)
        </label>
        <input
          id="estimatedDuration"
          name="estimatedDuration"
          type="text"
          placeholder="e.g. 2 hours, 1 day"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="proposal" className={labelClass}>
          Proposal
        </label>
        <textarea
          id="proposal"
          name="proposal"
          required
          rows={5}
          placeholder="Explain how you will complete this task."
          className={inputClass}
        />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="rounded-lg bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066347] disabled:opacity-50"
      >
        {isLoading ? 'Submitting...' : 'Submit application'}
      </button>
    </form>
  );
}