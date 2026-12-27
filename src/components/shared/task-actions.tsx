/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Pencil, XCircle, AlertCircle, Send } from "lucide-react";

// Adjust this import path to wherever your task actions reside:
// e.g. '@/actions/task.actions' or '@/modules/tasks/actions'
import { cancelTaskAction } from "@/actions/task.actions";
import { publishTaskAction } from "@/modules/tasks/actions";

interface TaskActionsProps {
  taskId: string;
  status: string;
  editHref?: string;
  redirectAfterDelete?: string;
}

type ActionType = "publish" | "cancel" | null;

export function TaskActions({
  taskId,
  status,
  editHref = `/tasks/${taskId}/edit`,
}: TaskActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [error, setError] = useState<string | null>(null);

  const isDraft = status === "draft";
  const isEditable = status === "draft" || status === "open";
  const isCancellable = [
    "draft",
    "open",
    "reviewing_applications",
    "assigned",
    "in_progress",
  ].includes(status);

  function executeAction(
    actionType: ActionType,
    fn: () => Promise<{ success?: boolean; error?: string } | void>,
  ) {
    setError(null);
    setActiveAction(actionType);

    startTransition(async () => {
      try {
        const result = await fn();
        if (result && "success" in result && !result.success) {
          setError(result.error ?? "Action failed. Please try again.");
        } else {
          router.refresh();
        }
      } catch (err: any) {
        setError(err?.message || "An unexpected error occurred.");
      } finally {
        setActiveAction(null);
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* 1. PUBLISH DRAFT */}
        {isDraft && (
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              executeAction("publish", () => publishTaskAction(taskId))
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066347] active:scale-[0.98] disabled:opacity-50 transition-all shadow-sm"
          >
            {activeAction === "publish" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Publish Task</span>
              </>
            )}
          </button>
        )}

        {/* 2. EDIT TASK */}
        {isEditable && (
          <Link
            href={editHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 active:scale-[0.98] transition-all shadow-sm"
          >
            <Pencil className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Edit Task</span>
          </Link>
        )}

        {/* 3. CANCEL TASK */}
        {isCancellable && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (
                window.confirm(
                  "Are you sure you want to cancel this task? This action cannot be undone.",
                )
              ) {
                executeAction("cancel", () => cancelTaskAction(taskId));
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-2 text-sm font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-50 transition-all"
          >
            {activeAction === "cancel" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-700" />
                <span>Cancelling...</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Cancel Task</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* ERROR FEEDBACK */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300 animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
