"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  updateTaskAction,
  cancelTaskAction,
  deleteTaskAction,
} from "@/actions/task.actions";
import {
  Upload,
  X,
  FileVideo,
  AlertCircle,
  Loader2,
  Trash2,
  XCircle,
  CheckCircle2,
  MapPin,
  Briefcase,
  ShieldCheck,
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
  budget?: number | string | null;
  budget_min?: number | string | null;
  budget_max?: number | string | null;
  budget_type?: string;
  pricing_type?: string;
  location_type: string;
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

const NIGERIA_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Ogun",
  "Kano",
  "Enugu",
  "Delta",
  "Edo",
  "Kaduna",
  "Anambra",
  "Akwa Ibom",
  "Ondo",
  "Kwara",
  "Imo",
  "Abia",
  "Plateau",
  "Other State",
];

const POPULAR_AREAS_BY_STATE: Record<string, string[]> = {
  Lagos: [
    "Ikeja",
    "Lekki / Victoria Island / Ikoyi",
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
  ],
  "Abuja (FCT)": [
    "Garki / Central Business District",
    "Wuse / Wuse 2",
    "Maitama",
    "Asokoro",
    "Gwarinpa",
    "Kubwa",
    "Lugbe / Airport Road",
    "Utako / Jabi",
    "Life Camp / Lokogoma",
    "Other Abuja Area",
  ],
  Rivers: [
    "Port Harcourt City",
    "Obio-Akpor",
    "GRA Phase 1-3",
    "Rumuokoro / Choba",
    "Trans-Amadi",
    "Eleme / Oyigbo",
    "Other Rivers Area",
  ],
  Oyo: [
    "Ibadan North / Bodija",
    "Ibadan South-West / Ring Road",
    "Oluyole",
    "Ibadan North-East / Agodi",
    "Iwo Road",
    "Other Oyo Area",
  ],
  Ogun: [
    "Abeokuta",
    "Ota / Sango",
    "Mowe / Ibafo / Arepo",
    "Sagamu",
    "Ijebu Ode",
    "Other Ogun Area",
  ],
};

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|ogg|mov|m4v)($|\?)/i.test(url) || url.startsWith("data:video/");
}

function cleanBudgetNumber(val: unknown): string {
  if (!val && val !== 0) return "";
  return String(val).replace(/[^0-9]/g, "");
}

export function EditTaskForm({ task, categories }: EditTaskFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isCancelling, startCancelTransition] = useTransition();

  const initialPricingType =
    task.pricing_type === "range" || task.budget_type === "range" ? "range" : "fixed";

  // Form State
  const [title, setTitle] = useState(task.title || "");
  const [categoryId, setCategoryId] = useState(task.category_id || "");
  const [description, setDescription] = useState(task.description || "");
  const [pricingType, setPricingType] = useState<"fixed" | "range">(initialPricingType);

  // Exact 1:1 whole Naira amounts
  const [budget, setBudget] = useState(cleanBudgetNumber(task.budget));
  const [budgetMin, setBudgetMin] = useState(cleanBudgetNumber(task.budget_min));
  const [budgetMax, setBudgetMax] = useState(cleanBudgetNumber(task.budget_max));

  // Safe Location: Strictly LGA and State (No Street Address)
  const [locationType, setLocationType] = useState<"on_site" | "remote">(
    task.location_type === "remote" ? "remote" : "on_site"
  );
  const [state, setState] = useState(task.state || "Lagos");
  const [lga, setLga] = useState(task.lga || "Ikeja");
  const [customLga, setCustomLga] = useState("");

  const [dueDate, setDueDate] = useState(
    task.due_date ? new Date(task.due_date).toISOString().split("T")[0] : ""
  );

  // Media
  const [existingMedia, setExistingMedia] = useState<string[]>(task.media_urls || []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);

  // Errors & Alerts
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Modals
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const availableAreas = POPULAR_AREAS_BY_STATE[state] || [];

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleStateChange = (newState: string) => {
    setState(newState);
    clearError("state");
    const newAreas = POPULAR_AREAS_BY_STATE[newState];
    if (newAreas && newAreas.length > 0) {
      setLga(newAreas[0]);
    } else {
      setLga("Other Area");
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
        media: "Maximum 5 photos or videos allowed in total.",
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

    const cleanB = Number(budget.replace(/[^0-9]/g, ""));
    const cleanMin = Number(budgetMin.replace(/[^0-9]/g, ""));
    const cleanMax = Number(budgetMax.replace(/[^0-9]/g, ""));

    if (pricingType === "fixed") {
      if (!budget || isNaN(cleanB) || cleanB < 1000) {
        errs.budget = "Minimum fixed budget is ₦1,000.";
      }
    } else {
      if (!budgetMin || isNaN(cleanMin) || cleanMin < 1000) {
        errs.budgetMin = "Minimum range start is ₦1,000.";
      }
      if (!budgetMax || isNaN(cleanMax) || cleanMax < 1000) {
        errs.budgetMax = "Maximum range budget must be at least ₦1,000.";
      } else if (cleanMax <= cleanMin) {
        errs.budgetMax = "Maximum budget must be greater than minimum budget.";
      }
    }

    if (locationType === "on_site") {
      if (!state.trim()) {
        errs.state = "State is required for on-site tasks.";
      }
      const activeLga = lga === "Other Area" || lga === "Other Lagos Area" ? customLga.trim() : lga.trim();
      if (!activeLga) {
        errs.lga = "Please select or enter an LGA/Area.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setServerSuccess(null);

    const isValid = validate();
    if (!isValid) {
      setServerError("Please resolve the highlighted errors below before saving your changes.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const resolvedLga =
      lga === "Other Lagos Area" || lga === "Other Area"
        ? customLga.trim() || lga
        : lga;

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("taskId", task.id);
        formData.append("title", title.trim());
        formData.append("categoryId", categoryId);
        formData.append("description", description.trim());
        formData.append("pricingType", pricingType);
        formData.append("budgetType", pricingType);

        if (pricingType === "fixed") {
          const cleanB = budget.replace(/[^0-9]/g, "");
          formData.append("budget", cleanB);
          formData.append("budgetMin", cleanB);
          formData.append("budgetMax", cleanB);
        } else {
          const cleanMin = budgetMin.replace(/[^0-9]/g, "");
          const cleanMax = budgetMax.replace(/[^0-9]/g, "");
          formData.append("budgetMin", cleanMin);
          formData.append("budgetMax", cleanMax);
          formData.append("budget", cleanMin);
        }

        formData.append("locationType", locationType);
        if (locationType === "on_site") {
          formData.append("state", state.trim());
          formData.append("city", state.trim());
          formData.append("lga", resolvedLga.trim());
        } else {
          formData.append("state", "Remote");
          formData.append("city", "Remote");
          formData.append("lga", "Remote");
        }

        if (dueDate) {
          formData.append("dueDate", dueDate);
        }

        formData.append("existingMedia", JSON.stringify(existingMedia));

        newFiles.forEach((file) => {
          formData.append("media", file);
          formData.append("files", file);
        });

        const res = await updateTaskAction(task.id, formData);

        if (res?.error || !res?.success) {
          const errMessage = res?.error || "Failed to update task. Please try again.";
          setServerError(errMessage);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setServerSuccess("Task updated successfully! Redirecting...");
          setTimeout(() => {
            router.push(`/tasks/${task.id}`);
            router.refresh();
          }, 1200);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "An unexpected network error occurred.";
        setServerError(msg);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  const handleCancelTask = () => {
    setModalError(null);
    startCancelTransition(async () => {
      try {
        const res = await cancelTaskAction({ taskId: task.id });
        if (res?.error) {
          setModalError(res.error);
        } else {
          setShowCancelModal(false);
          router.push("/dashboard");
          router.refresh();
        }
      } catch (err: unknown) {
        setModalError(err instanceof Error ? err.message : "Failed to cancel task.");
      }
    });
  };

  const handleDeleteTask = () => {
    setModalError(null);
    startDeleteTransition(async () => {
      try {
        const res = await deleteTaskAction({ taskId: task.id });
        if (res?.error) {
          setModalError(res.error);
        } else {
          setShowDeleteModal(false);
          router.push("/dashboard");
          router.refresh();
        }
      } catch (err: unknown) {
        setModalError(err instanceof Error ? err.message : "Failed to delete task.");
      }
    });
  };

  const canManageStatus = task.status === "open" || task.status === "draft";

  return (
    <div className="space-y-10">
      {/* Top Banner Error Notification */}
      {serverError && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200 shadow-sm animate-in fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div className="min-w-0">
            <strong className="font-bold block mb-0.5">Please check your form:</strong>
            <span className="wrap-break-word">{serverError}</span>
          </div>
        </div>
      )}

      {/* Top Banner Success Notification */}
      {serverSuccess && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <p className="font-semibold">{serverSuccess}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-8 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm"
      >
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
                ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          />
          {errors.title && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.title}</span>
            </p>
          )}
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
                ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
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
          {errors.categoryId && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.categoryId}</span>
            </p>
          )}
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
                ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          />
          {errors.description && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.description}</span>
            </p>
          )}
        </div>

        {/* Budget Section */}
        <div className="space-y-4 pt-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Budget Structure (Whole ₦ Naira)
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
              className={`flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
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
              className={`flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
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
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₦</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={budget}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBudget(val);
                    clearError("budget");
                  }}
                  placeholder="50000"
                  className={`w-full pl-8 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    errors.budget
                      ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                      : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                  }`}
                />
              </div>
              {errors.budget && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.budget}</span>
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">
                  Minimum (₦) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₦</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={budgetMin}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "");
                      setBudgetMin(val);
                      clearError("budgetMin");
                    }}
                    placeholder="20000"
                    className={`w-full pl-8 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                      errors.budgetMin
                        ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                        : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                </div>
                {errors.budgetMin && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.budgetMin}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500">
                  Maximum (₦) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₦</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={budgetMax}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "");
                      setBudgetMax(val);
                      clearError("budgetMax");
                    }}
                    placeholder="50000"
                    className={`w-full pl-8 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                      errors.budgetMax
                        ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                        : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                </div>
                {errors.budgetMax && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.budgetMax}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Location Section (Safe: LGA + State Only) */}
        <div className="space-y-4 pt-2">
          <label className="block text-sm font-semibold text-slate-900 dark:text-white">
            Task Location
          </label>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLocationType("on_site")}
              className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                locationType === "on_site"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>In-Person (On-Site)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLocationType("remote");
                clearError("state");
                clearError("lga");
              }}
              className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                locationType === "remote"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              <Briefcase className="w-4 h-4 text-emerald-600" />
              <span>Online / Remote</span>
            </button>
          </div>

          {locationType === "on_site" && (
            <div className="space-y-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    State <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {NIGERIA_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.state}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    City / LGA / Area <span className="text-rose-500">*</span>
                  </label>
                  {availableAreas.length > 0 ? (
                    <select
                      value={lga}
                      onChange={(e) => {
                        setLga(e.target.value);
                        clearError("lga");
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {availableAreas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customLga}
                      onChange={(e) => {
                        setCustomLga(e.target.value);
                        clearError("lga");
                      }}
                      placeholder="e.g. Area, Town or LGA"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  )}
                  {errors.lga && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.lga}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Privacy Notice Banner */}
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Privacy Protected:</strong> Taskers only see your general LGA & State (<strong>{lga}, {state}</strong>). Physical street addresses are completely disabled.
                </span>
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {existingMedia.map((url, idx) => (
              <div
                key={`existing-${idx}`}
                className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center group"
              >
                {isVideoUrl(url) ? (
                  <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                    <FileVideo className="w-8 h-8 text-emerald-500 mb-1" />
                    <span className="text-[10px] font-bold uppercase">Video</span>
                  </div>
                ) : (
                  <Image
                    src={url}
                    alt="Task Media"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeExistingMedia(idx)}
                  className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-opacity opacity-90 hover:opacity-100 cursor-pointer"
                  aria-label="Remove photo"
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
                  <Image
                    src={preview}
                    alt="New Preview"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeNewFile(idx)}
                  className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-opacity opacity-90 hover:opacity-100 cursor-pointer"
                  aria-label="Remove photo"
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
          {errors.media && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.media}</span>
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={isPending}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isPending ? "Saving Changes..." : "Save Changes"}</span>
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      {canManageStatus && (
        <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 p-6 rounded-3xl space-y-4">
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
              onClick={() => {
                setModalError(null);
                setShowCancelModal(true);
              }}
              disabled={isCancelling || isDeleting}
              className="px-4 py-2 border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>Cancel Task</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setShowDeleteModal(true);
              }}
              disabled={isCancelling || isDeleting}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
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
            {modalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                No, Keep it
              </button>
              <button
                type="button"
                onClick={handleCancelTask}
                disabled={isCancelling}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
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
            {modalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTask}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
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

export default EditTaskForm;