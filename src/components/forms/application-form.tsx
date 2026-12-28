"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import * as applicationActions from "@/modules/applications/actions";
import { Loader2 } from "lucide-react";

interface ApplicationFormProps {
  taskId: string;
  taskBudgetMax?: number | null;
  currency: string;
}

const applyToTask = Object.entries(applicationActions).find(
  ([name, action]) =>
    /apply|application/i.test(name) && typeof action === "function"
)?.[1] as
  | ((formData: FormData) => Promise<{ success: boolean; error?: string }>)
  | undefined;

export function ApplicationForm({
  taskId,
  taskBudgetMax,
  currency,
}: ApplicationFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      if (!applyToTask) {
        setError("Application action is unavailable");
        return;
      }
      const result = await applyToTask(formData);
      if (!result?.success) {
        setError(result?.error ?? "Failed to submit application");
        return;
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setIsLoading(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#087F5B] focus:outline-hidden focus:ring-2 focus:ring-[#087F5B]/20 transition-colors";
  const labelClass =
    "block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200";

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
          defaultValue={taskBudgetMax ? Math.round(taskBudgetMax / 100) : ""}
          placeholder="e.g. 15000"
          className={`${inputClass} min-h-11`}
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
          className={`${inputClass} min-h-11`}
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
          rows={4}
          placeholder="Explain your approach, experience, and why you are the best fit for this task."
          className={inputClass}
        />
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 text-xs font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-[#066347] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{isLoading ? "Submitting..." : "Submit Application"}</span>
      </button>
    </form>
  );
}