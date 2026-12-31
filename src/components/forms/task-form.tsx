"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createTaskAction, updateTaskAction } from "@/actions/task.actions";
import {
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Save,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryOption {
  id: string;
  name: string;
}

export interface TaskRecord {
  id?: string;
  title?: string;
  description?: string;
  categoryId?: string | null;
  locationType?: string | null;
  lga?: string | null;
  address?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
}

interface TaskFormProps {
  categories: CategoryOption[];
  task?: TaskRecord;
  mode?: "create" | "edit";
}

const LAGOS_LGAS = [
  "Ikeja (Mainland Capital)",
  "Lekki / Victoria Island / Ikoyi (Island)",
  "Surulere",
  "Yaba / Ebute Metta",
  "Alimosho / Egbeda / Iyana Ipaja",
  "Ikorodu",
  "Ajah / Sangotedo / Epe",
  "Oshodi / Isolo",
  "Agege / Ogba",
  "Kosofe / Gbagada / Ogudu",
  "Festac / Amuwo Odofin",
  "Apapa / Orile",
  "Other Lagos Area",
];

function formatNaira(amount: number): string {
  if (isNaN(amount) || amount < 0) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getSafeRedirectUrl(rawUrl: string | null | undefined, fallback: string): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("://")
  ) {
    return trimmed;
  }
  return fallback;
}

export function TaskForm({ categories, task, mode = "create" }: TaskFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Form linkage IDs for WCAG accessibility
  const titleId = React.useId();
  const categoryId_ = React.useId();
  const descriptionId = React.useId();
  const locationGroupLabelId = React.useId();
  const lgaId = React.useId();
  const addressId = React.useId();
  const budgetGroupLabelId = React.useId();
  const fixedBudgetId = React.useId();
  const budgetMinId = React.useId();
  const budgetMaxId = React.useId();
  const errorAlertId = React.useId();
  const successAlertId = React.useId();

  // Safe initial values (Database budget stored in Kobo)
  const initialMinNaira = task?.budgetMin
    ? Math.round(task.budgetMin / 100)
    : 10000;
  const initialMaxNaira = task?.budgetMax
    ? Math.round(task.budgetMax / 100)
    : 10000;
  const isRange = initialMinNaira !== initialMaxNaira;

  const [title, setTitle] = React.useState(task?.title ?? "");
  const [description, setDescription] = React.useState(task?.description ?? "");
  const [categoryId, setCategoryId] = React.useState(
    task?.categoryId ?? categories[0]?.id ?? "",
  );
  const [locationType, setLocationType] = React.useState<"on_site" | "remote">(
    task?.locationType === "remote" ? "remote" : "on_site",
  );
  const [lga, setLga] = React.useState(task?.lga ?? "Ikeja (Mainland Capital)");
  const [address, setAddress] = React.useState(task?.address ?? "");
  const [budgetType, setBudgetType] = React.useState<"fixed" | "range">(
    isRange ? "range" : "fixed",
  );
  const [budget, setBudget] = React.useState<number>(initialMinNaira);
  const [budgetMin, setBudgetMin] = React.useState<number>(initialMinNaira);
  const [budgetMax, setBudgetMax] = React.useState<number>(
    initialMaxNaira > initialMinNaira ? initialMaxNaira : initialMinNaira + 5000,
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Client-side validations
    if (title.trim().length < 10) {
      setError("Task title must be at least 10 characters long.");
      return;
    }

    if (description.trim().length < 25) {
      setError("Please provide a more descriptive summary (at least 25 characters).");
      return;
    }

    if (budgetType === "range") {
      if (budgetMin <= 0 || budgetMax <= 0) {
        setError("Budget amounts must be greater than zero.");
        return;
      }
      if (budgetMin > budgetMax) {
        setError("Minimum budget cannot exceed maximum budget.");
        return;
      }
    } else if (budget <= 0) {
      setError("Please enter a valid budget amount.");
      return;
    }

    const formData = new FormData();
    if (mode === "edit" && task?.id) {
      formData.append("taskId", task.id);
    }

    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("categoryId", categoryId);
    formData.append("locationType", locationType);
    formData.append("city", "Lagos");
    formData.append("lga", locationType === "on_site" ? lga : "");
    formData.append("address", locationType === "on_site" ? address.trim() : "");
    formData.append("budgetType", budgetType);

    if (budgetType === "fixed") {
      formData.append("budget", String(budget));
    } else {
      formData.append("budgetMin", String(budgetMin));
      formData.append("budgetMax", String(budgetMax));
    }

    startTransition(async () => {
      try {
        const action = mode === "edit" ? updateTaskAction : createTaskAction;
        const result = await action(formData);

        if (!result.success) {
          setError(result.error || `Failed to ${mode} task. Please try again.`);
          return;
        }

        setSuccess(`Task ${mode === "edit" ? "updated" : "posted"} successfully!`);

        const rawDest =
          result.redirectTo ||
          (result.taskId ? `/tasks/${result.taskId}` : "/dashboard");
        const safeDestination = getSafeRedirectUrl(rawDest, "/dashboard");

        router.push(safeDestination);
        router.refresh();
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "An unexpected network error occurred.";
        setError(message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full" noValidate>
      {/* Error Alert */}
      {error && (
        <div
          id={errorAlertId}
          role="alert"
          aria-live="polite"
          className="flex items-start gap-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/80 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200 animate-in fade-in duration-200"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" aria-hidden="true" />
          <span className="font-medium leading-relaxed">{error}</span>
        </div>
      )}

      {/* Success Alert */}
      {success && (
        <div
          id={successAlertId}
          role="alert"
          aria-live="polite"
          className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/80 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 animate-in fade-in duration-200"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span className="font-semibold leading-relaxed">{success}</span>
        </div>
      )}

      {/* Task Title */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor={titleId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200"
          >
            Task Title <span className="text-rose-500">*</span>
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {title.length}/100 <span className="hidden sm:inline">(min. 10)</span>
          </span>
        </div>
        <input
          id={titleId}
          type="text"
          required
          minLength={10}
          maxLength={100}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Clean 3-bedroom apartment in Ikeja GRA"
          className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
        />
      </div>

      {/* Category */}
      <div className="space-y-1.5">
        <label
          htmlFor={categoryId_}
          className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200"
        >
          Category <span className="text-rose-500">*</span>
        </label>
        <select
          id={categoryId_}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id} className="dark:bg-slate-900 text-slate-900 dark:text-slate-100">
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor={descriptionId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200"
          >
            Description <span className="text-rose-500">*</span>
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {description.length} chars <span className="hidden sm:inline">(min. 25)</span>
          </span>
        </div>
        <textarea
          id={descriptionId}
          required
          rows={4}
          minLength={25}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide clear details about what needs to be done, specific requirements, tools needed, and timeline..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all leading-relaxed"
        />
      </div>

      {/* Location Type Selector */}
      <div className="space-y-2.5">
        <label
          id={locationGroupLabelId}
          className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200"
        >
          Location Type
        </label>
        <div
          role="radiogroup"
          aria-labelledby={locationGroupLabelId}
          className="grid grid-cols-2 gap-3"
        >
          <button
            type="button"
            role="radio"
            aria-checked={locationType === "on_site"}
            onClick={() => setLocationType("on_site")}
            className={cn(
              "min-h-11 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
              locationType === "on_site"
                ? "border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 shadow-xs"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60"
            )}
          >
            <MapPin
              className={cn(
                "w-4 h-4 shrink-0 transition-colors",
                locationType === "on_site"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-400"
              )}
              aria-hidden="true"
            />
            <span>In-Person</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={locationType === "remote"}
            onClick={() => setLocationType("remote")}
            className={cn(
              "min-h-11 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
              locationType === "remote"
                ? "border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 shadow-xs"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60"
            )}
          >
            <Briefcase
              className={cn(
                "w-4 h-4 shrink-0 transition-colors",
                locationType === "remote"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-400"
              )}
              aria-hidden="true"
            />
            <span>Online / Remote</span>
          </button>
        </div>

        {/* Dynamic Location Inputs */}
        {locationType === "on_site" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="space-y-1">
              <label
                htmlFor={lgaId}
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Lagos Area <span className="text-rose-500">*</span>
              </label>
              <select
                id={lgaId}
                value={lga}
                onChange={(e) => setLga(e.target.value)}
                className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer"
              >
                {LAGOS_LGAS.map((area) => (
                  <option key={area} value={area} className="dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor={addressId}
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Landmark / Street Address
              </label>
              <input
                id={addressId}
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Near Ikeja City Mall, Alausa"
                className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>
          </div>
        )}
      </div>

      {/* Budget Configuration */}
      <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <label
            id={budgetGroupLabelId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200"
          >
            Estimated Budget (₦)
          </label>
          <div
            role="radiogroup"
            aria-labelledby={budgetGroupLabelId}
            className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-medium border border-slate-200/80 dark:border-slate-700"
          >
            <button
              type="button"
              role="radio"
              aria-checked={budgetType === "fixed"}
              onClick={() => setBudgetType("fixed")}
              className={cn(
                "min-h-8 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                budgetType === "fixed"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              )}
            >
              Fixed
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={budgetType === "range"}
              onClick={() => setBudgetType("range")}
              className={cn(
                "min-h-8 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                budgetType === "range"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              )}
            >
              Range
            </button>
          </div>
        </div>

        {budgetType === "fixed" ? (
          <div className="space-y-1.5">
            <div className="relative">
              <span
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400 dark:text-slate-500 select-none"
                aria-hidden="true"
              >
                ₦
              </span>
              <input
                id={fixedBudgetId}
                type="number"
                min={1000}
                step={500}
                required
                value={budget || ""}
                onChange={(e) => setBudget(Number(e.target.value))}
                placeholder="10000"
                className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-4 text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Target: <strong>{formatNaira(budget)}</strong></span>
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor={budgetMinId}
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Min (₦)
                </label>
                <input
                  id={budgetMinId}
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={budgetMin || ""}
                  onChange={(e) => setBudgetMin(Number(e.target.value))}
                  placeholder="5000"
                  className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor={budgetMaxId}
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Max (₦)
                </label>
                <input
                  id={budgetMaxId}
                  type="number"
                  min={budgetMin > 0 ? budgetMin : 1500}
                  step={500}
                  required
                  value={budgetMax || ""}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  placeholder="15000"
                  className="w-full min-h-11 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Range: <strong>{formatNaira(budgetMin)} – {formatNaira(budgetMax)}</strong></span>
            </p>
          </div>
        )}
      </div>

      {/* Trust & Escrow Guarantee Card */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200 font-medium">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          Task 4 Cash Escrow Protection: Your funds are held securely until you confirm the work is satisfactorily completed.
        </p>
      </div>

      {/* Form Submit Button */}
      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="w-full min-h-12 h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-md shadow-emerald-600/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            <span>Processing Task...</span>
          </>
        ) : mode === "edit" ? (
          <>
            <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Update Task</span>
          </>
        ) : (
          <>
            <span>Post Task for Bids</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

export default TaskForm;