/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updateTaskAction } from "@/actions/task.actions";
import {
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  ArrowLeft,
  Camera,
  Video,
  X,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface EditTaskFormProps {
  task: any;
  categories: CategoryOption[];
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

function isVideoUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  return (
    url.startsWith("data:video/") ||
    /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url)
  );
}

export function EditTaskForm({ task, categories }: EditTaskFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Form State
  const [title, setTitle] = React.useState(task.title || "");
  const [description, setDescription] = React.useState(task.description || "");
  const [categoryId, setCategoryId] = React.useState(task.categoryId || "");
  const [locationType, setLocationType] = React.useState<"on_site" | "remote">(
    task.locationType === "remote" ? "remote" : "on_site"
  );
  const [lga, setLga] = React.useState(task.lga || "Ikeja (Mainland Capital)");
  const [address, setAddress] = React.useState(task.address || "");

  // Media State
  const [mediaUrls, setMediaUrls] = React.useState<string[]>(() => {
    if (Array.isArray(task.mediaUrls)) return task.mediaUrls;
    if (typeof task.mediaUrls === "string") {
      try {
        return JSON.parse(task.mediaUrls);
      } catch {
        return [task.mediaUrls];
      }
    }
    return [];
  });

  // Convert stored Kobo back to Naira
  const initialMinNaira = task.budgetMin ? Math.round(task.budgetMin / 100) : 5000;
  const initialMaxNaira = task.budgetMax ? Math.round(task.budgetMax / 100) : 5000;
  const isRange = initialMinNaira !== initialMaxNaira;

  const [budgetType, setBudgetType] = React.useState<"fixed" | "range">(
    isRange ? "range" : "fixed"
  );
  const [budget, setBudget] = React.useState<number>(initialMinNaira);
  const [budgetMin, setBudgetMin] = React.useState<number>(initialMinNaira);
  const [budgetMax, setBudgetMax] = React.useState<number>(initialMaxNaira);

  const handleRemoveMedia = (index: number) => {
    setMediaUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append("taskId", task.id);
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

    formData.append("mediaUrls", JSON.stringify(mediaUrls));

    startTransition(async () => {
      try {
        const result = await updateTaskAction(formData);

        if (!result.success) {
          setError(result.error || "Failed to update task.");
          return;
        }

        setSuccess("Task updated successfully!");
        const dest = result.redirectTo || `/tasks/${task.id}`;
        window.location.href = dest;
      } catch (err: any) {
        setError(err?.message || "An unexpected error occurred.");
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full min-w-0 rounded-3xl border border-slate-200/90 dark:border-navy-800 bg-white dark:bg-navy-900 p-4 sm:p-8 shadow-sm space-y-7"
    >
      {error && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <span className="min-w-0 wrap-break-word">{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span className="min-w-0 wrap-break-word">{success}</span>
        </div>
      )}

      {/* 1. Title & Category */}
      <div className="space-y-4 min-w-0">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
            Task Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            minLength={10}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Service 2 Split AC Units & Gas Top-up in Lekki"
            className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-4 text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
            Category
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-4 text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Description */}
      <div className="min-w-0">
        <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
          Detailed Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          required
          rows={5}
          minLength={25}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe exactly what needs to be done, brand models, floor level, materials provided, etc."
          className="w-full rounded-2xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 p-4 text-sm font-medium text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none leading-relaxed"
        />
      </div>

      {/* 3. Existing Photos and Videos Preview */}
      {mediaUrls.length > 0 && (
        <div className="space-y-3 min-w-0">
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white">
            Attached Photos & Videos ({mediaUrls.length})
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {mediaUrls.map((url, idx) => {
              const isVideo = isVideoUrl(url);
              return (
                <div
                  key={idx}
                  className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-navy-700 aspect-square bg-navy-950 shadow-xs"
                >
                  {isVideo ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center text-white">
                      <Play className="h-6 w-6 text-emerald-400 mb-1" />
                      <span className="text-[10px] font-bold">Video Attached</span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt="Task attachment"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveMedia(idx)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-navy-950/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                    aria-label="Remove item"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Location */}
      <div className="space-y-4 min-w-0">
        <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white">
          Where will this task take place?
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLocationType("on_site")}
            className={cn(
              "min-h-11 flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-bold transition-all",
              locationType === "on_site"
                ? "border-emerald-600 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300"
            )}
          >
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">In-Person (Lagos)</span>
          </button>
          <button
            type="button"
            onClick={() => setLocationType("remote")}
            className={cn(
              "min-h-11 flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-bold transition-all",
              locationType === "remote"
                ? "border-emerald-600 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300"
            )}
          >
            <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">Online / Remote</span>
          </button>
        </div>

        {locationType === "on_site" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Lagos LGA / Area
              </label>
              <select
                value={lga}
                onChange={(e) => setLga(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                {LAGOS_LGAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Street Address / Landmark
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Off Admiralty Way, Lekki Phase 1"
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 5. Budget */}
      <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-navy-800 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white truncate">
            Budget (₦ Naira)
          </label>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-navy-800 p-0.5 text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setBudgetType("fixed")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                budgetType === "fixed"
                  ? "bg-white text-navy-950 shadow-xs dark:bg-navy-700 dark:text-white"
                  : "text-slate-500"
              )}
            >
              Fixed Price
            </button>
            <button
              type="button"
              onClick={() => setBudgetType("range")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                budgetType === "range"
                  ? "bg-white text-navy-950 shadow-xs dark:bg-navy-700 dark:text-white"
                  : "text-slate-500"
              )}
            >
              Budget Range
            </button>
          </div>
        </div>

        {budgetType === "fixed" ? (
          <div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-black text-slate-400">
                ₦
              </span>
              <input
                type="number"
                min={1000}
                step={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 pl-9 pr-4 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Minimum budget is ₦1,000</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-[11px] font-bold text-slate-500 mb-1">Minimum (₦)</span>
              <input
                type="number"
                min={1000}
                step={500}
                value={budgetMin}
                onChange={(e) => setBudgetMin(Number(e.target.value))}
                className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-500 mb-1">Maximum (₦)</span>
              <input
                type="number"
                min={budgetMin + 500}
                step={500}
                value={budgetMax}
                onChange={(e) => setBudgetMax(Number(e.target.value))}
                className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-navy-800">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Cancel & Discard</span>
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 px-8 py-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-white shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Changes...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save & Update Task</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}