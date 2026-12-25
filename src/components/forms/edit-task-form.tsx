"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { updateTaskAction, cancelTaskAction, deleteTaskAction } from "@/actions/task.actions";
import {
  Upload,
  X,
  FileVideo,
  AlertCircle,
  Loader2,
  Trash2,
  XCircle,
  CheckCircle2,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug?: string;
}

interface Task {
  id: string;
  title: string;
  description: string;
  category_id: string;
  budget: number | null;
  budget_min: number | null;
  budget_max: number | null;
  pricing_type: string;
  location_type: string;
  address?: string | null;
  state?: string | null;
  lga?: string | null;
  due_date?: string | null;
  media_urls?: string[] | null;
  status: string;
}

interface EditTaskFormProps {
  task: Task;
  categories: Category[];
}

export function EditTaskForm({ task, categories }: EditTaskFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isCancelling, startCancelTransition] = useTransition();

  // Form State
  const [title, setTitle] = useState(task.title || "");
  const [categoryId, setCategoryId] = useState(task.category_id || "");
  const [description, setDescription] = useState(task.description || "");
  const [pricingType, setPricingType] = useState<"fixed" | "range">(
    task.pricing_type === "range" ? "range" : "fixed"
  );
  const [budget, setBudget] = useState(task.budget ? String(task.budget) : "");
  const [budgetMin, setBudgetMin] = useState(task.budget_min ? String(task.budget_min) : "");
  const [budgetMax, setBudgetMax] = useState(task.budget_max ? String(task.budget_max) : "");
  const [locationType, setLocationType] = useState<"on_site" | "remote">(
    task.location_type === "remote" ? "remote" : "on_site"
  );
  const [address, setAddress] = useState(task.address || "");
  const [state, setState] = useState(task.state || "");
  const [lga, setLga] = useState(task.lga || "");
  const [dueDate, setDueDate] = useState(
    task.due_date ? new Date(task.due_date).toISOString().split("T")[0] : ""
  );

  // Media
  const [existingMedia, setExistingMedia] = useState<string[]>(task.media_urls || []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);

  // Errors & Modals
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    clearError("media");
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    const totalMediaCount = existingMedia.length + newFiles.length + files.length;

    if (totalMediaCount > 5) {
      setErrors((prev) => ({
        ...prev,
        media: "Maximum 5 photos/videos allowed in total.",
      }));
      return;
    }

    for (const file of files) {
      if (file.type.startsWith("video/") && file.size > 15 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          media: `Video "${file.name}" exceeds the 15MB limit.`,
        }));
        return;
      }
      if (file.type.startsWith("image/") && file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          media: `Image "${file.name}" exceeds the 5MB limit.`,
        }));
        return;
      }
    }

    setNewFiles((prev) => [...prev, ...files]);

    const newPreviews = files.map((file) =>
      file.type.startsWith("image/") ? URL.createObjectURL(file) : "VIDEO"
    );
    setFilePreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeExistingMedia = (index: number) => {
    setExistingMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewFile = (index: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!title.trim()) {
      errs.title = "Task title is required.";
    } else if (title.trim().length < 10) {
      errs.title = "Task title must be at least 10 characters.";
    }

    if (!categoryId) {
      errs.categoryId = "Please select a task category.";
    }

    if (!description.trim()) {
      errs.description = "Task description is required.";
    } else if (description.trim().length < 25) {
      errs.description = "Description must be at least 25 characters.";
    }

    if (pricingType === "fixed") {
      const b = Number(budget);
      if (!budget || isNaN(b) || b < 1000) {
        errs.budget = "Minimum fixed budget is ₦1,000.";
      }
    } else {
      const min = Number(budgetMin);
      const max = Number(budgetMax);

      if (!budgetMin || isNaN(min) || min < 1000) {
        errs.budgetMin = "Minimum range start is ₦1,000.";
      }
      if (!budgetMax || isNaN(max) || max < 1000) {
        errs.budgetMax = "Maximum range budget must be at least ₦1,000.";
      } else if (max <= min) {
        errs.budgetMax = "Maximum budget must be greater than minimum budget.";
      }
    }

    if (locationType === "on_site") {
      if (!address.trim()) {
        errs.address = "Street address or landmark is required for on-site tasks.";
      }
      if (!state.trim()) {
        errs.state = "State is required for on-site tasks.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setServerSuccess(null);

    if (!validate()) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append("taskId", task.id);
      formData.append("title", title.trim());
      formData.append("categoryId", categoryId);
      formData.append("description", description.trim());
      formData.append("pricingType", pricingType);

      if (pricingType === "fixed") {
        formData.append("budget", budget);
      } else {
        formData.append("budgetMin", budgetMin);
        formData.append("budgetMax", budgetMax);
      }

      formData.append("locationType", locationType);
      if (locationType === "on_site") {
        formData.append("address", address.trim());
        formData.append("state", state.trim());
        if (lga.trim()) formData.append("lga", lga.trim());
      }

      if (dueDate) {
        formData.append("dueDate", dueDate);
      }

      formData.append("existingMedia", JSON.stringify(existingMedia));

      newFiles.forEach((file) => {
        formData.append("media", file);
      });

      const res = await updateTaskAction(formData);

      if (res?.error) {
        setServerError(res.error);
      } else {
        setServerSuccess("Task updated successfully!");
        setTimeout(() => {
          router.push(`/tasks/${task.id}`);
          router.refresh();
        }, 1200);
      }
    });
  };

  const handleCancelTask = () => {
    startCancelTransition(async () => {
      const res = await cancelTaskAction({ taskId: task.id });
      if (res?.error) {
        setServerError(res.error);
        setShowCancelModal(false);
      } else {
        setShowCancelModal(false);
        router.push("/dashboard");
        router.refresh();
      }
    });
  };

  const handleDeleteTask = () => {
    startDeleteTransition(async () => {
      const res = await deleteTaskAction({ taskId: task.id });
      if (res?.error) {
        setServerError(res.error);
        setShowDeleteModal(false);
      } else {
        setShowDeleteModal(false);
        router.push("/dashboard");
        router.refresh();
      }
    });
  };

  const canManageStatus = task.status === "open" || task.status === "draft";

  return (
    <div className="space-y-10">
      {serverError && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{serverError}</p>
        </div>
      )}

      {serverSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{serverSuccess}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Title */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Task Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError("title");
            }}
            placeholder="e.g., Mount a 65-inch Smart TV and conceal cables"
            className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
              errors.title
                ? "border-rose-500 focus:ring-rose-500/20"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          />
          {errors.title && <p className="text-xs text-rose-500 mt-1">{errors.title}</p>}
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              clearError("categoryId");
            }}
            className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 transition-all ${
              errors.categoryId
                ? "border-rose-500 focus:ring-rose-500/20"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <p className="text-xs text-rose-500 mt-1">{errors.categoryId}</p>}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Task Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              clearError("description");
            }}
            placeholder="Provide detailed instructions about what needs to be done..."
            className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
              errors.description
                ? "border-rose-500 focus:ring-rose-500/20"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          />
          {errors.description && <p className="text-xs text-rose-500 mt-1">{errors.description}</p>}
        </div>

        {/* Budget Section */}
        <div className="space-y-4 pt-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Budget Structure
          </label>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setPricingType("fixed");
                clearError("budget");
                clearError("budgetMin");
                clearError("budgetMax");
              }}
              className={`flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-all ${
                pricingType === "fixed"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              Fixed Price
            </button>
            <button
              type="button"
              onClick={() => {
                setPricingType("range");
                clearError("budget");
                clearError("budgetMin");
                clearError("budgetMax");
              }}
              className={`flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-all ${
                pricingType === "range"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              Price Range
            </button>
          </div>

          {pricingType === "fixed" ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-500">
                Amount (₦) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  clearError("budget");
                }}
                placeholder="e.g. 10000"
                className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                  errors.budget
                    ? "border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                }`}
              />
              {errors.budget && <p className="text-xs text-rose-500 mt-1">{errors.budget}</p>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">
                  Minimum (₦) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={budgetMin}
                  onChange={(e) => {
                    setBudgetMin(e.target.value);
                    clearError("budgetMin");
                  }}
                  placeholder="e.g. 10000"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    errors.budgetMin
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                  }`}
                />
                {errors.budgetMin && <p className="text-xs text-rose-500 mt-1">{errors.budgetMin}</p>}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">
                  Maximum (₦) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={budgetMax}
                  onChange={(e) => {
                    setBudgetMax(e.target.value);
                    clearError("budgetMax");
                  }}
                  placeholder="e.g. 12000"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    errors.budgetMax
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                  }`}
                />
                {errors.budgetMax && <p className="text-xs text-rose-500 mt-1">{errors.budgetMax}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Location Section */}
        <div className="space-y-4 pt-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Task Location
          </label>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLocationType("on_site")}
              className={`flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-all ${
                locationType === "on_site"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              On-Site (Physical)
            </button>
            <button
              type="button"
              onClick={() => {
                setLocationType("remote");
                clearError("address");
                clearError("state");
              }}
              className={`flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-all ${
                locationType === "remote"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              Remote / Online
            </button>
          </div>

          {locationType === "on_site" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-medium text-slate-500">
                  Street Address or Landmark <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    clearError("address");
                  }}
                  placeholder="e.g. 12 Adeola Odeku Street, Victoria Island"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    errors.address
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                  }`}
                />
                {errors.address && <p className="text-xs text-rose-500 mt-1">{errors.address}</p>}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">
                  State <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    clearError("state");
                  }}
                  placeholder="e.g. Lagos"
                  className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    errors.state
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                  }`}
                />
                {errors.state && <p className="text-xs text-rose-500 mt-1">{errors.state}</p>}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">LGA (Optional)</label>
                <input
                  type="text"
                  value={lga}
                  onChange={(e) => setLga(e.target.value)}
                  placeholder="e.g. Eti-Osa"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:border-emerald-500 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>
          )}
        </div>

        {/* Due Date */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Due Date (Optional)
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:border-emerald-500 focus:ring-emerald-500/20 transition-all"
          />
        </div>

        {/* Media Uploads */}
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Task Photos & Videos (Max 5)
          </label>

          {/* Existing & New Previews */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {existingMedia.map((url, idx) => (
              <div
                key={`existing-${idx}`}
                className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 group"
              >
                <Image src={url} alt="Task Media" fill className="object-cover" />
                <button
                  type="button"
                  onClick={() => removeExistingMedia(idx)}
                  className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-opacity opacity-90 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {filePreviews.map((preview, idx) => (
              <div
                key={`new-${idx}`}
                className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center group"
              >
                {preview === "VIDEO" ? (
                  <FileVideo className="w-8 h-8 text-slate-400" />
                ) : (
                  <Image src={preview} alt="New Preview" fill className="object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => removeNewFile(idx)}
                  className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-opacity opacity-90 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {existingMedia.length + newFiles.length < 5 && (
              <label className="aspect-square border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-emerald-500 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors text-slate-400 hover:text-emerald-500">
                <Upload className="w-5 h-5" />
                <span className="text-xs font-medium">Add media</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
          {errors.media && <p className="text-xs text-rose-500 mt-1">{errors.media}</p>}
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={isPending}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-60"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isPending ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </form>

      {/* Danger Zone: Cancel & Permanent Delete */}
      {canManageStatus && (
        <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-base font-semibold text-rose-900 dark:text-rose-400">
              Task Management & Danger Zone
            </h3>
            <p className="text-xs text-rose-700/80 dark:text-rose-400/80 mt-0.5">
              Before a bid is accepted, you can cancel this task or permanently remove it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              disabled={isCancelling || isDeleting}
              className="px-4 py-2 border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              <span>Cancel Task</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              disabled={isCancelling || isDeleting}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Permanently</span>
            </button>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Cancel this Task?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This will change the task status to <strong>Cancelled</strong> and close it to any further bids.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                No, Keep it
              </button>
              <button
                type="button"
                onClick={handleCancelTask}
                disabled={isCancelling}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
              >
                {isCancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isCancelling ? "Cancelling..." : "Yes, Cancel Task"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <Trash2 className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Permanently Delete Task?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This action cannot be undone. All task details, media attachments, and existing bids will be permanently erased.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTask}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isDeleting ? "Deleting..." : "Permanently Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}