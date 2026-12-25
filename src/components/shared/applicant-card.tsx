'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { acceptApplicationAction } from '@/modules/bookings/actions';
import { formatMoney } from '@/lib/payments/money';

interface ApplicantCardProps {
  application: {
    id: string;
    taskId: string;
    taskerId: string;
    proposedPrice: number;
    currency: string;
    proposal: string;
    estimatedDuration: string | null;
    status: string;
    createdAt: Date;
    taskerName: string | null;
    taskerRating: string | null;
    taskerTotalReviews: number | null;
    taskerCompletedTasks: number | null;
    taskerSkills: string[] | null;
  };
  task: {
    id: string;
    title: string;
    description: string;
    status: string;
    budgetMin: number | null;
    budgetMax: number | null;
    currency: string;
  };
}

export function ApplicantCard({ application: a, task }: ApplicantCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showAcceptForm, setShowAcceptForm] = useState(false);
  const [scope, setScope] = useState(task.description);
  const [scheduledDate, setScheduledDate] = useState('');

  function handleAccept(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await acceptApplicationAction(a.id, scope, scheduledDate || undefined);
      if (!result.success) {
        setError(result.error ?? 'Failed to accept application');
        return;
      }
      const bookingId = result.booking?.id;
      if (bookingId) {
        router.push(`/bookings/${bookingId}`);
      }
      router.refresh();
    });
  }

  const isPendingApp = a.status === 'pending';
  const isAccepted = a.status === 'accepted';
  const isRejected = a.status === 'rejected';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#172B3A] text-sm font-semibold text-white">
            {(a.taskerName ?? '?').charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#172B3A]">
              {a.taskerName ?? 'Tasker'}
            </p>
            <p className="text-xs text-slate-500">
              ⭐ {Number(a.taskerRating ?? 0).toFixed(1)} ({a.taskerTotalReviews ?? 0} reviews) ·{' '}
              {a.taskerCompletedTasks ?? 0} tasks
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${
            isAccepted
              ? 'bg-emerald-100 text-emerald-700'
              : isRejected
              ? 'bg-red-100 text-red-700'
              : 'bg-amber-100 text-amber-700'
          }`}
        >
          {a.status}
        </span>
      </div>

      {a.taskerSkills && a.taskerSkills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {a.taskerSkills.slice(0, 5).map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Proposed price</p>
          <p className="mt-1 text-lg font-semibold text-[#172B3A] tabular-nums">
            {formatMoney(a.proposedPrice, a.currency)}
          </p>
        </div>
        {a.estimatedDuration && (
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Estimated duration</p>
            <p className="mt-1 text-sm text-[#172B3A]">{a.estimatedDuration}</p>
          </div>
        )}
      </div>

      <div className="mt-4">
        <p className="text-xs uppercase tracking-wide text-slate-500">Proposal</p>
        <p className="mt-1 whitespace-pre-line text-sm text-ink">{a.proposal}</p>
      </div>

      {isPendingApp && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          {!showAcceptForm ? (
            <button
              type="button"
              onClick={() => setShowAcceptForm(true)}
              className="rounded-lg bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066347]"
            >
              Accept application
            </button>
          ) : (
            <form onSubmit={handleAccept} className="space-y-3">
              <div>
                <label
                  htmlFor={`scope-${a.id}`}
                  className="block text-xs font-medium text-ink"
                >
                  Agreed scope
                </label>
                <textarea
                  id={`scope-${a.id}`}
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  rows={4}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor={`date-${a.id}`}
                  className="block text-xs font-medium text-ink"
                >
                  Scheduled date (optional)
                </label>
                <input
                  id={`date-${a.id}`}
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066347] disabled:opacity-50"
                >
                  {isPending ? 'Creating booking...' : 'Confirm and create booking'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAcceptForm(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-ink hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {isAccepted && (
        <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Application accepted — a booking was created.
        </div>
      )}
      {isRejected && (
        <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Application rejected.
        </div>
      )}
    </div>
  );
}