"use client";

import * as React from "react";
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

export function TaskForm({ categories, task, mode = "create" }: TaskFormProps) {
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Safe initial values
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
    initialMaxNaira || 15000,
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    if (mode === "edit" && task?.id) {
      formData.append("taskId", task.id);
    }

    formData.append("title", title);
    formData.append("description", description);
    formData.append("categoryId", categoryId);
    formData.append("locationType", locationType);
    formData.append("city", "Lagos");
    formData.append("lga", lga);
    formData.append("address", address);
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
          setError(result.error || `Failed to ${mode} task.`);
          return;
        }

        setSuccess(
          `Task ${mode === "edit" ? "updated" : "posted"} successfully!`,
        );
        const dest =
          result.redirectTo ||
          (result.taskId ? `/tasks/${result.taskId}` : "/dashboard");
        window.location.href = dest;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "An unexpected error occurred.";
        setError(message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs sm:text-sm text-rose-800">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs sm:text-sm text-emerald-800">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Task Title */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
          Task Title <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          required
          minLength={10}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Clean 3-bedroom apartment in Ikeja GRA"
          className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-ink focus:border-emerald-600 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
        />
      </div>

      {/* Category */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
          Category <span className="text-rose-500">*</span>
        </label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm text-ink focus:border-emerald-600 focus:outline-hidden"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
          Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          required
          rows={4}
          minLength={25}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide clear details about what needs to be done..."
          className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-ink focus:border-emerald-600 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
        />
      </div>

      {/* Location Type */}
      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-ink">
          Location Type
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLocationType("on_site")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg border py-2.5 px-3 text-xs sm:text-sm font-bold transition-all",
              locationType === "on_site"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-black shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
            )}
          >
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>In-Person</span>
          </button>
          <button
            type="button"
            onClick={() => setLocationType("remote")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg border py-2.5 px-3 text-xs sm:text-sm font-bold transition-all",
              locationType === "remote"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-black shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
            )}
          >
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <span>Online / Remote</span>
          </button>
        </div>

        {locationType === "on_site" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Lagos Area
              </label>
              <select
                value={lga}
                onChange={(e) => setLga(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs sm:text-sm text-ink"
              >
                {LAGOS_LGAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Landmark / Street
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Near Ikeja City Mall"
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs sm:text-sm text-ink"
              />
            </div>
          </div>
        )}
      </div>

      {/* Budget */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold uppercase tracking-wider text-ink">
            Estimated Budget (₦)
          </label>
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setBudgetType("fixed")}
              className={cn(
                "rounded px-2.5 py-1 text-xs transition-colors",
                budgetType === "fixed"
                  ? "bg-white text-ink font-bold shadow-xs"
                  : "text-slate-500",
              )}
            >
              Fixed
            </button>
            <button
              type="button"
              onClick={() => setBudgetType("range")}
              className={cn(
                "rounded px-2.5 py-1 text-xs transition-colors",
                budgetType === "range"
                  ? "bg-white text-ink font-bold shadow-xs"
                  : "text-slate-500",
              )}
            >
              Range
            </button>
          </div>
        </div>

        {budgetType === "fixed" ? (
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              ₦
            </span>
            <input
              type="number"
              min={1000}
              step={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full h-11 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-sm font-bold text-ink"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-[11px] font-bold text-slate-500 mb-1">
                Min (₦)
              </span>
              <input
                type="number"
                min={1000}
                step={500}
                value={budgetMin}
                onChange={(e) => setBudgetMin(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold text-ink"
              />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-500 mb-1">
                Max (₦)
              </span>
              <input
                type="number"
                min={budgetMin + 500}
                step={500}
                value={budgetMax}
                onChange={(e) => setBudgetMax(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold text-ink"
              />
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-center gap-2.5 text-xs text-emerald-900 font-medium">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          Payment is held in escrow until you verify the work is done.
        </span>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 py-3 text-xs sm:text-sm font-bold text-white shadow-xs transition-all cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Processing...</span>
          </>
        ) : mode === "edit" ? (
          <>
            <Save className="w-4 h-4" />
            <span>Update Task</span>
          </>
        ) : (
          <>
            <span>Post Task</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
