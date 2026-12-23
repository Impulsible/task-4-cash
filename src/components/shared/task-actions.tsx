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
            className="rounded-lg bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066347] disabled:opacity-50"
          >
            Publish task
          </button>
        )}
        {isEditable && (
          <Link
            href={`/tasks/${taskId}/edit`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-[#263746] hover:bg-slate-100"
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
            className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Cancel task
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
                  if (r.success) router.push('/dashboard');
                  return r;
                });
              }
            }}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-[#263746] hover:bg-slate-100 disabled:opacity-50"
          >
            Delete draft
          </button>
        )}
      </div>
      {error && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
