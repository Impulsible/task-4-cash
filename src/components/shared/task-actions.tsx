'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  publishTaskAction,
  cancelTaskAction,
  deleteDraftAction,
} from '@/modules/tasks/actions';

interface TaskActionsProps {
  taskId: string;
  status: string;
}

export function TaskActions({ taskId, status }: TaskActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isDraft = status === 'draft';
  const isEditable = status === 'draft' || status === 'open';
  const isCancellable = [
    'draft',
    'open',
    'reviewing_applications',
    'assigned',
    'in_progress',
  ].includes(status);

  function handleAction(fn: () => Promise<{ success: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await fn();
      if (!result.success) {
        setError(result.error ?? 'Action failed');
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {isDraft && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleAction(() => publishTaskAction(taskId))}
            className="rounded-lg bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066347] disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Publishing...' : 'Publish task'}
          </button>
        )}

        {isEditable && (
          <Link
            href={`/my-tasks/${taskId}/edit`}
            className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-navy-700 transition-colors"
          >
            Edit
          </Link>
        )}

        {isCancellable && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (confirm('Cancel this task? This cannot be undone.')) {
                handleAction(() => cancelTaskAction(taskId));
              }
            }}
            className="rounded-lg border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-2 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Cancelling...' : 'Cancel task'}
          </button>
        )}

        {isDraft && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (confirm('Delete this draft permanently?')) {
                handleAction(async () => {
                  const r = await deleteDraftAction(taskId);
                  if (r.success) router.push('/my-tasks');
                  return r;
                });
              }
            }}
            className="rounded-lg border border-slate-300 dark:border-navy-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Deleting...' : 'Delete draft'}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}