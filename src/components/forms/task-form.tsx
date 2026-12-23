'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createTaskAction, updateTaskAction } from '@/modules/tasks/actions';

export interface TaskFormCategory {
  id: string;
  name: string;
}

export interface TaskFormInitial {
  id?: string;
  title?: string;
  description?: string;
  categoryId?: string;
  type?: 'physical' | 'remote';
  budgetMin?: number | null;
  budgetMax?: number | null;
  city?: string | null;
  state?: string | null;
  location?: string | null;
  scheduledDate?: string | null;
  deadline?: string | null;
}

interface TaskFormProps {
  categories: TaskFormCategory[];
  initial?: TaskFormInitial;
  mode: 'create' | 'edit';
}

export function TaskForm({ categories, initial, mode }: TaskFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function toDateInput(value?: string | null) {
    if (!value) return '';
    try {
      return new Date(value).toISOString().slice(0, 10);
    } catch {
      return '';
    }
  }

  const initialBudgetMin =
    initial?.budgetMin != null ? Math.round(initial.budgetMin / 100) : '';
  const initialBudgetMax =
    initial?.budgetMax != null ? Math.round(initial.budgetMax / 100) : '';

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const result =
        mode === 'create'
          ? await createTaskAction(formData)
          : await updateTaskAction(initial?.id!, formData);

      if (!result.success) {
        setError(result.error);
        return;
      }

      if (mode === 'create' && 'data' in result && result.data) {
        router.push(`/tasks/${result.data.taskId}`);
        router.refresh();
      } else {
        router.push(`/tasks/${initial?.id}`);
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B]';
  const labelClass = 'block text-sm font-medium text-[#263746]';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="title" className={labelClass}>
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          defaultValue={initial?.title ?? ''}
          placeholder="e.g. Fix leaking kitchen sink"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Description
        </label>
        <textarea
          id="description"
          name="description"
          required
          rows={5}
          defaultValue={initial?.description ?? ''}
          placeholder="Describe what you need done, when, and any specific requirements."
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className={labelClass}>
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            required
            defaultValue={initial?.categoryId ?? ''}
            className={inputClass}
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="type" className={labelClass}>
            Type
          </label>
          <select
            id="type"
            name="type"
            required
            defaultValue={initial?.type ?? 'physical'}
            className={inputClass}
          >
            <option value="physical">Physical (in person)</option>
            <option value="remote">Remote (online)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="budgetMin" className={labelClass}>
            Budget from (NGN)
          </label>
          <input
            id="budgetMin"
            name="budgetMin"
            type="number"
            min={100}
            defaultValue={initialBudgetMin}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="budgetMax" className={labelClass}>
            Budget to (NGN)
          </label>
          <input
            id="budgetMax"
            name="budgetMax"
            type="number"
            min={100}
            defaultValue={initialBudgetMax}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className={labelClass}>
            City
          </label>
          <input
            id="city"
            name="city"
            type="text"
            defaultValue={initial?.city ?? 'Lagos'}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="state" className={labelClass}>
            State
          </label>
          <input
            id="state"
            name="state"
            type="text"
            defaultValue={initial?.state ?? 'Lagos'}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="location" className={labelClass}>
          Specific location (optional)
        </label>
        <input
          id="location"
          name="location"
          type="text"
          defaultValue={initial?.location ?? ''}
          placeholder="e.g. Lekki Phase 1"
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="scheduledDate" className={labelClass}>
            Scheduled date
          </label>
          <input
            id="scheduledDate"
            name="scheduledDate"
            type="date"
            defaultValue={toDateInput(initial?.scheduledDate)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="deadline" className={labelClass}>
            Deadline
          </label>
          <input
            id="deadline"
            name="deadline"
            type="date"
            defaultValue={toDateInput(initial?.deadline)}
            className={inputClass}
          />
        </div>
      </div>

      {mode === 'create' && (
        <label className="flex items-start gap-2 text-sm text-[#263746]">
          <input type="checkbox" name="publishNow" className="mt-1 rounded border-slate-300" />
          <span>
            Publish immediately (uncheck to save as draft first)
          </span>
        </label>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-lg bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066347] disabled:opacity-50"
        >
          {isLoading
            ? 'Saving...'
            : mode === 'create'
            ? 'Create task'
            : 'Save changes'}
        </button>
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-[#263746] hover:bg-slate-100"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
