"use client";

import React, {
  useState,
  useTransition,
  useId,
  useEffect,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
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
  ChevronRight,
  ArrowLeft,
  Home,
  Calendar as CalendarIcon,
  Zap,
  Clock,
  Sparkles,
} from "lucide-react";

export interface Category {
  id: string;
  name: string;
  slug?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category_id?: string;
  categoryId?: string;
  budget?: number | string | null;
  budget_min?: number | string | null;
  budgetMin?: number | string | null;
  budget_max?: number | string | null;
  budgetMax?: number | string | null;
  budget_type?: string;
  budgetType?: string;
  pricing_type?: string;
  pricingType?: string;
  location_type?: string;
  locationType?: string;
  task_type?: string;
  taskType?: string;
  state?: string | null;
  lga?: string | null;
  city?: string | null;
  address?: string | null;
  due_date?: string | Date | null;
  dueDate?: string | Date | null;
  is_urgent?: boolean | null;
  isUrgent?: boolean | null;
  urgency?: string | null;
  media_urls?: string[] | null;
  mediaUrls?: string[] | null;
  status: string;
}

export interface EditTaskFormProps {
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
] as const;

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

/**
 * Validates if an attachment URL represents a video stream
 */
function isVideoUrl(url: string): boolean {
  return (
    /\.(mp4|webm|ogg|mov|m4v)($|\?)/i.test(url) || url.startsWith("data:video/")
  );
}

/**
 * Sanitizes numeric input by stripping non-digit characters
 */
function cleanBudgetNumber(val: unknown): string {
  if (!val && val !== 0) return "";
  return String(val).replace(/[^0-9]/g, "");
}

/**
 * Formats a clean digit string into Nigerian Naira thousand-separated format
 */
function formatNairaDisplay(digits: string): string {
  if (!digits) return "";
  const num = Number(digits);
  if (isNaN(num)) return "";
  return new Intl.NumberFormat("en-NG").format(num);
}

/**
 * Normalizes user-submitted state input into verified Nigerian jurisdiction
 */
function normalizeStateName(rawState?: string | null): string {
  if (!rawState || rawState.toLowerCase() === "remote") return "Lagos";
  const cleaned = rawState.replace(/\bstate\b/gi, "").trim();
  const found = NIGERIA_STATES.find(
    (s) =>
      s.toLowerCase() === cleaned.toLowerCase() ||
      s.toLowerCase() === rawState.toLowerCase(),
  );
  return found || cleaned || "Lagos";
}

/**
 * Safely parses media URLs whether passed as array or serialized string
 */
function parseInitialMedia(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch {
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

/**
 * In-browser canvas image compression to bypass Next.js Server Action 1MB limits
 */
async function compressImage(
  file: File,
  maxWidth = 1600,
  quality = 0.82,
): Promise<File> {
  if (
    !file.type.startsWith("image/") ||
    file.type.includes("svg") ||
    file.type.includes("gif")
  ) {
    return file;
  }
  return new Promise((resolve) => {
    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const compressedFile = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, ".webp"),
            {
              type: "image/webp",
              lastModified: Date.now(),
            },
          );
          resolve(compressedFile);
        },
        "image/webp",
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function EditTaskForm({ task, categories }: EditTaskFormProps) {
  const router = useRouter();

  // Unique Accessible IDs
  const titleInputId = useId();
  const categorySelectId = useId();
  const descriptionTextareaId = useId();
  const budgetInputId = useId();
  const budgetMinInputId = useId();
  const budgetMaxInputId = useId();
  const stateSelectId = useId();
  const lgaSelectId = useId();
  const customLgaInputId = useId();
  const specificDateInputId = useId();
  const fileInputId = useId();

  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isCancelling, startCancelTransition] = useTransition();
  const [isCompressingMedia, setIsCompressingMedia] = useState(false);

  // 1. Dual-Compatibility Field Extraction (snake_case / camelCase)
  const resolvedCategoryId = task.categoryId || task.category_id || "";
  const resolvedPricingType =
    task.pricingType === "range" ||
    task.pricing_type === "range" ||
    task.budgetType === "range" ||
    task.budget_type === "range"
      ? "range"
      : "fixed";

  const rawBudget = task.budget ?? "";
  const rawBudgetMin = task.budgetMin ?? task.budget_min ?? "";
  const rawBudgetMax = task.budgetMax ?? task.budget_max ?? "";
  const resolvedLocType = (task.locationType || task.location_type || "")
    .toLowerCase()
    .includes("remote")
    ? "remote"
    : "on_site";
  const rawState = normalizeStateName(task.state);
  const rawLgaOrCity = (task.lga || task.city || "Ikeja").trim();

  // Detect whether LGA exists in preset list or is custom
  const stateAreas = POPULAR_AREAS_BY_STATE[rawState] || [];
  const isPresetArea = stateAreas.includes(rawLgaOrCity);

  // 2. Form States
  const [title, setTitle] = useState(task.title || "");
  const [categoryId, setCategoryId] = useState(resolvedCategoryId);
  const [description, setDescription] = useState(task.description || "");
  const [pricingType, setPricingType] = useState<"fixed" | "range">(
    resolvedPricingType,
  );
  const [budget, setBudget] = useState(cleanBudgetNumber(rawBudget));
  const [budgetMin, setBudgetMin] = useState(cleanBudgetNumber(rawBudgetMin));
  const [budgetMax, setBudgetMax] = useState(cleanBudgetNumber(rawBudgetMax));
  const [locationType, setLocationType] = useState<"on_site" | "remote">(
    resolvedLocType,
  );
  const [state, setState] = useState(rawState);
  const [lga, setLga] = useState(
    isPresetArea
      ? rawLgaOrCity
      : rawState === "Lagos"
        ? "Other Lagos Area"
        : "Other Area",
  );
  const [customLga, setCustomLga] = useState(isPresetArea ? "" : rawLgaOrCity);

  // 3. Date & Urgency Setup
  const initialIsUrgent = Boolean(
    task.isUrgent ?? task.is_urgent ?? task.urgency === "urgent",
  );
  const rawInitialDate = task.dueDate || task.due_date;
  const initialDateStr = rawInitialDate
    ? new Date(rawInitialDate).toISOString().split("T")[0]
    : "";

  const computeInitialPreset = useCallback(():
    | "today"
    | "tomorrow"
    | "within_week"
    | "specific"
    | "flexible" => {
    if (initialIsUrgent) return "today";
    if (!initialDateStr) return "flexible";
    const todayStr = new Date().toISOString().split("T")[0];
    const tmrw = new Date();
    tmrw.setDate(tmrw.getDate() + 1);
    const tmrwStr = tmrw.toISOString().split("T")[0];
    if (initialDateStr === todayStr) return "today";
    if (initialDateStr === tmrwStr) return "tomorrow";
    return "specific";
  }, [initialIsUrgent, initialDateStr]);

  const [datePreset, setDatePreset] = useState<
    "today" | "tomorrow" | "within_week" | "specific" | "flexible"
  >(computeInitialPreset());
  const [customDate, setCustomDate] = useState<string>(initialDateStr);

  // 4. Media Setup
  const initialMedia = parseInitialMedia(task.mediaUrls || task.media_urls);
  const [existingMedia, setExistingMedia] = useState<string[]>(initialMedia);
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
  const isOtherAreaSelected =
    availableAreas.length === 0 ||
    lga === "Other Lagos Area" ||
    lga === "Other Abuja Area" ||
    lga === "Other Rivers Area" ||
    lga === "Other Oyo Area" ||
    lga === "Other Ogun Area" ||
    lga === "Other Area";
  const todayDateString = new Date().toISOString().split("T")[0];

  // Revoke object URLs on component unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      filePreviews.forEach((preview) => {
        if (preview && preview !== "VIDEO") {
          URL.revokeObjectURL(preview);
        }
      });
    };
  }, [filePreviews]);

  // Lock body scroll when modals are active & listen for Escape
  useEffect(() => {
    if (showCancelModal || showDeleteModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setShowCancelModal(false);
          setShowDeleteModal(false);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [showCancelModal, showDeleteModal]);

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
    clearError("lga");
    const newAreas = POPULAR_AREAS_BY_STATE[newState];
    if (newAreas && newAreas.length > 0) {
      setLga(newAreas[0]);
      setCustomLga("");
    } else {
      setLga("Other Area");
      setCustomLga("");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    clearError("media");
    if (!e.target.files || e.target.files.length === 0) return;
    const incomingFiles = Array.from(e.target.files);
    const totalMediaCount =
      existingMedia.length + newFiles.length + incomingFiles.length;

    if (totalMediaCount > 5) {
      setErrors((prev) => ({
        ...prev,
        media: "Maximum 5 photos or videos allowed in total.",
      }));
      e.target.value = "";
      return;
    }

    for (const file of incomingFiles) {
      if (file.type.startsWith("video/") && file.size > 15 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          media: `Video "${file.name}" exceeds the 15MB limit.`,
        }));
        e.target.value = "";
        return;
      }
      if (file.type.startsWith("image/") && file.size > 12 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          media: `Image "${file.name}" exceeds the 12MB limit.`,
        }));
        e.target.value = "";
        return;
      }
    }

    setIsCompressingMedia(true);
    try {
      const processedFiles: File[] = [];
      const previews: string[] = [];
      for (const file of incomingFiles) {
        if (file.type.startsWith("image/")) {
          const compressed = await compressImage(file);
          processedFiles.push(compressed);
          previews.push(URL.createObjectURL(compressed));
        } else {
          processedFiles.push(file);
          previews.push("VIDEO");
        }
      }
      setNewFiles((prev) => [...prev, ...processedFiles]);
      setFilePreviews((prev) => [...prev, ...previews]);
    } finally {
      setIsCompressingMedia(false);
      e.target.value = "";
    }
  };

  const removeExistingMedia = (index: number) => {
    setExistingMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewFile = (index: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => {
      const target = prev[index];
      if (target && target !== "VIDEO") {
        URL.revokeObjectURL(target);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!title.trim()) {
      errs.title = "Task title is required.";
    } else if (title.trim().length < 5) {
      errs.title = "Task title must be at least 5 characters.";
    } else if (title.trim().length > 100) {
      errs.title = "Task title cannot exceed 100 characters.";
    }

    if (!categoryId) {
      errs.categoryId = "Please select a task category.";
    }

    if (!description.trim()) {
      errs.description = "Task description is required.";
    } else if (description.trim().length < 10) {
      errs.description = "Description must be at least 10 characters.";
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
        errs.state = "State is required for in-person tasks.";
      }
      const activeLga = isOtherAreaSelected ? customLga.trim() : lga.trim();
      if (!activeLga) {
        errs.lga = "Please select or specify an Area / LGA.";
      }
    }

    if (datePreset === "specific" && !customDate) {
      errs.dueDate = "Please select a valid date from the calendar.";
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
      setServerError(
        "Please resolve the highlighted errors below before saving your changes.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const resolvedLga = isOtherAreaSelected
      ? customLga.trim() || "City Center"
      : lga.trim();

    let calculatedDueDate: string | null = null;
    let isUrgent = false;
    const now = new Date();
    if (datePreset === "today") {
      calculatedDueDate = now.toISOString().split("T")[0];
      isUrgent = true;
    } else if (datePreset === "tomorrow") {
      const tmrw = new Date(now);
      tmrw.setDate(tmrw.getDate() + 1);
      calculatedDueDate = tmrw.toISOString().split("T")[0];
    } else if (datePreset === "within_week") {
      const week = new Date(now);
      week.setDate(week.getDate() + 7);
      calculatedDueDate = week.toISOString().split("T")[0];
    } else if (datePreset === "specific") {
      calculatedDueDate = customDate;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("taskId", task.id);
        formData.append("id", task.id);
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

        // Standardized Postgres Enum Alignment ('physical' | 'remote')
        formData.append(
          "locationType",
          locationType === "on_site" ? "physical" : "remote",
        );
        formData.append(
          "taskType",
          locationType === "on_site" ? "physical" : "remote",
        );

        if (locationType === "on_site") {
          const cleanState = state.replace(/\bstate\b/gi, "").trim();
          let cleanLga = resolvedLga.trim();
          if (cleanLga.toLowerCase() === cleanState.toLowerCase()) {
            cleanLga = "City Center";
          }
          formData.append("state", cleanState);
          formData.append("city", cleanLga);
          formData.append("lga", cleanLga);
        } else {
          formData.append("state", "Remote");
          formData.append("city", "Remote");
          formData.append("lga", "Remote");
        }

        if (calculatedDueDate) {
          formData.append("dueDate", calculatedDueDate);
        }
        formData.append("isUrgent", isUrgent ? "true" : "false");
        formData.append("existingMedia", JSON.stringify(existingMedia));

        newFiles.forEach((file) => {
          formData.append("media", file);
        });

        const res = await updateTaskAction(task.id, formData);
        if (res?.error || !res?.success) {
          const errMessage =
            res?.error || "Failed to update task. Please try again.";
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
        const msg =
          err instanceof Error
            ? err.message
            : "An unexpected network error occurred.";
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
        setModalError(
          err instanceof Error ? err.message : "Failed to cancel task.",
        );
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
        setModalError(
          err instanceof Error ? err.message : "Failed to delete task.",
        );
      }
    });
  };

  const canManageStatus = task.status === "open" || task.status === "draft";

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Breadcrumb Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex-wrap"
        >
          <Link
            href="/dashboard"
            className="min-h-11 inline-flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Dashboard</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link
            href={`/tasks/${task.id}`}
            className="min-h-11 inline-flex items-center hover:text-emerald-600 dark:hover:text-emerald-400 font-medium max-w-40 sm:max-w-64 truncate transition-colors"
          >
            {task.title || "Task"}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span
            className="font-semibold text-slate-900 dark:text-white"
            aria-current="page"
          >
            Edit Task
          </span>
        </nav>
        <Link
          href={`/tasks/${task.id}`}
          className="min-h-11 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-fit shrink-0 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Task</span>
        </Link>
      </div>

      {/* Top Banner Error Notification */}
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200 shadow-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div className="min-w-0">
            <strong className="font-bold block mb-0.5">
              Please check your form:
            </strong>
            <span className="wrap-break-word">{serverError}</span>
          </div>
        </div>
      )}

      {/* Top Banner Success Notification */}
      {serverSuccess && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 shadow-sm"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p className="font-semibold">{serverSuccess}</p>
        </div>
      )}

      {/* Main Edit Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-8 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm"
      >
        {/* Task Title */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={titleInputId}
              className="block text-sm font-semibold text-slate-900 dark:text-white"
            >
              Task Title <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400 font-medium tabular-nums">
              {title.length}/100
            </span>
          </div>
          <input
            id={titleInputId}
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError("title");
            }}
            placeholder="e.g., Mount a 65-inch Smart TV and conceal cables"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${titleInputId}-error` : undefined}
            className={`w-full min-h-11 px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
              errors.title
                ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          />
          {errors.title && (
            <p
              id={`${titleInputId}-error`}
              className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.title}</span>
            </p>
          )}
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label
            htmlFor={categorySelectId}
            className="block text-sm font-semibold text-slate-900 dark:text-white"
          >
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            id={categorySelectId}
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              clearError("categoryId");
            }}
            aria-invalid={Boolean(errors.categoryId)}
            aria-describedby={
              errors.categoryId ? `${categorySelectId}-error` : undefined
            }
            className={`w-full min-h-11 px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 transition-all ${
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
            <p
              id={`${categorySelectId}-error`}
              className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.categoryId}</span>
            </p>
          )}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={descriptionTextareaId}
              className="block text-sm font-semibold text-slate-900 dark:text-white"
            >
              Task Description <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400 font-medium tabular-nums">
              {description.length} characters
            </span>
          </div>
          <textarea
            id={descriptionTextareaId}
            rows={5}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              clearError("description");
            }}
            placeholder="Provide detailed instructions about what needs to be done, equipment needed, and special instructions..."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? `${descriptionTextareaId}-error` : undefined
            }
            className={`w-full p-4 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all leading-relaxed ${
              errors.description
                ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
            }`}
          />
          {errors.description && (
            <p
              id={`${descriptionTextareaId}-error`}
              className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.description}</span>
            </p>
          )}
        </div>

        {/* Budget Section */}
        <fieldset className="space-y-4 pt-2 border-none p-0 m-0">
          <legend className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
            Budget Structure (Nigerian Naira ₦)
          </legend>
          <div
            role="radiogroup"
            aria-label="Budget Pricing Model"
            className="grid grid-cols-2 gap-3"
          >
            <button
              type="button"
              role="radio"
              aria-checked={pricingType === "fixed"}
              onClick={() => {
                setPricingType("fixed");
                clearError("budget");
                clearError("budgetMin");
                clearError("budgetMax");
              }}
              className={`min-h-11 py-2.5 px-4 rounded-xl border text-sm font-medium transition-all cursor-pointer flex items-center justify-center text-center ${
                pricingType === "fixed"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-semibold ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              Fixed Price
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={pricingType === "range"}
              onClick={() => {
                setPricingType("range");
                clearError("budget");
                clearError("budgetMin");
                clearError("budgetMax");
              }}
              className={`min-h-11 py-2.5 px-4 rounded-xl border text-sm font-medium transition-all cursor-pointer flex items-center justify-center text-center ${
                pricingType === "range"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-semibold ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              Price Range
            </button>
          </div>

          {pricingType === "fixed" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={budgetInputId}
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Amount (₦) <span className="text-rose-500">*</span>
                </label>
                {budget && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Preview: ₦{formatNairaDisplay(budget)}
                  </span>
                )}
              </div>
              <div className="relative">
                <span
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold select-none"
                  aria-hidden="true"
                >
                  ₦
                </span>
                <input
                  id={budgetInputId}
                  type="text"
                  inputMode="numeric"
                  value={budget}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBudget(val);
                    clearError("budget");
                  }}
                  placeholder="50000"
                  aria-invalid={Boolean(errors.budget)}
                  aria-describedby={
                    errors.budget ? `${budgetInputId}-error` : undefined
                  }
                  className={`w-full min-h-11 pl-9 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                    errors.budget
                      ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                      : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                  }`}
                />
              </div>
              {errors.budget && (
                <p
                  id={`${budgetInputId}-error`}
                  className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.budget}</span>
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={budgetMinInputId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Minimum (₦) <span className="text-rose-500">*</span>
                  </label>
                  {budgetMin && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      ₦{formatNairaDisplay(budgetMin)}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold select-none"
                    aria-hidden="true"
                  >
                    ₦
                  </span>
                  <input
                    id={budgetMinInputId}
                    type="text"
                    inputMode="numeric"
                    value={budgetMin}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "");
                      setBudgetMin(val);
                      clearError("budgetMin");
                    }}
                    placeholder="20000"
                    aria-invalid={Boolean(errors.budgetMin)}
                    aria-describedby={
                      errors.budgetMin ? `${budgetMinInputId}-error` : undefined
                    }
                    className={`w-full min-h-11 pl-9 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                      errors.budgetMin
                        ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                        : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                </div>
                {errors.budgetMin && (
                  <p
                    id={`${budgetMinInputId}-error`}
                    className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.budgetMin}</span>
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={budgetMaxInputId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Maximum (₦) <span className="text-rose-500">*</span>
                  </label>
                  {budgetMax && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      ₦{formatNairaDisplay(budgetMax)}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold select-none"
                    aria-hidden="true"
                  >
                    ₦
                  </span>
                  <input
                    id={budgetMaxInputId}
                    type="text"
                    inputMode="numeric"
                    value={budgetMax}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, "");
                      setBudgetMax(val);
                      clearError("budgetMax");
                    }}
                    placeholder="50000"
                    aria-invalid={Boolean(errors.budgetMax)}
                    aria-describedby={
                      errors.budgetMax ? `${budgetMaxInputId}-error` : undefined
                    }
                    className={`w-full min-h-11 pl-9 pr-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 transition-all ${
                      errors.budgetMax
                        ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                        : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                </div>
                {errors.budgetMax && (
                  <p
                    id={`${budgetMaxInputId}-error`}
                    className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.budgetMax}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </fieldset>

        {/* Location Section */}
        <fieldset className="space-y-4 pt-2 border-none p-0 m-0">
          <legend className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
            Task Location
          </legend>
          <div
            role="radiogroup"
            aria-label="Location Execution Type"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <button
              type="button"
              role="radio"
              aria-checked={locationType === "on_site"}
              onClick={() => {
                setLocationType("on_site");
                if (state === "Remote") setState("Lagos");
              }}
              className={`min-h-11 py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                locationType === "on_site"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>In-Person (On-Site)</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={locationType === "remote"}
              onClick={() => {
                setLocationType("remote");
                clearError("state");
                clearError("lga");
              }}
              className={`min-h-11 py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                locationType === "remote"
                  ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Online / Remote</span>
            </button>
          </div>

          {locationType === "on_site" && (
            <div className="space-y-4 p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor={stateSelectId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                  >
                    State <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id={stateSelectId}
                    value={state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full min-h-11 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                  <label
                    htmlFor={
                      availableAreas.length > 0 ? lgaSelectId : customLgaInputId
                    }
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                  >
                    City / LGA / Area <span className="text-rose-500">*</span>
                  </label>
                  {availableAreas.length > 0 ? (
                    <div className="space-y-2">
                      <select
                        id={lgaSelectId}
                        value={lga}
                        onChange={(e) => {
                          setLga(e.target.value);
                          clearError("lga");
                        }}
                        className="w-full min-h-11 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {availableAreas.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                      {isOtherAreaSelected && (
                        <input
                          id={customLgaInputId}
                          type="text"
                          value={customLga}
                          onChange={(e) => {
                            setCustomLga(e.target.value);
                            clearError("lga");
                          }}
                          placeholder="Specify Area / Town / Neighborhood"
                          className="w-full min-h-11 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      )}
                    </div>
                  ) : (
                    <input
                      id={customLgaInputId}
                      type="text"
                      value={customLga}
                      onChange={(e) => {
                        setCustomLga(e.target.value);
                        clearError("lga");
                      }}
                      placeholder="e.g., Area, Town or LGA"
                      className="w-full min-h-11 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  <strong>Privacy Protected:</strong> Taskers only see your
                  general area (
                  <strong>
                    {isOtherAreaSelected ? customLga || lga : lga}, {state}
                  </strong>
                  ). Exact house addresses remain private until escrow is
                  funded.
                </span>
              </div>
            </div>
          )}
        </fieldset>

        {/* Date & Urgency Workflow */}
        <fieldset className="space-y-4 pt-2 border-none p-0 m-0">
          <div className="flex items-center justify-between">
            <legend className="block text-sm font-semibold text-slate-900 dark:text-white">
              When do you need this done?{" "}
              <span className="text-rose-500">*</span>
            </legend>
            <span className="text-xs text-slate-400 font-medium">
              Timeline & Urgency
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Due Date Timeline"
            className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={datePreset === "today"}
              onClick={() => {
                setDatePreset("today");
                clearError("dueDate");
              }}
              className={`min-h-11 p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                datePreset === "today"
                  ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 ring-2 ring-rose-500/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <Zap
                className={`w-4 h-4 ${
                  datePreset === "today" ? "text-rose-600" : "text-amber-500"
                }`}
              />
              <span>⚡ Today (Urgent)</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={datePreset === "tomorrow"}
              onClick={() => {
                setDatePreset("tomorrow");
                clearError("dueDate");
              }}
              className={`min-h-11 p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                datePreset === "tomorrow"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>Tomorrow</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={datePreset === "within_week"}
              onClick={() => {
                setDatePreset("within_week");
                clearError("dueDate");
              }}
              className={`min-h-11 p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                datePreset === "within_week"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <Sparkles className="w-4 h-4 text-blue-500" />
              <span>Within a Week</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={datePreset === "specific"}
              onClick={() => {
                setDatePreset("specific");
                clearError("dueDate");
              }}
              className={`min-h-11 p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                datePreset === "specific"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <CalendarIcon className="w-4 h-4 text-purple-500" />
              <span>Specific Date</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={datePreset === "flexible"}
              onClick={() => {
                setDatePreset("flexible");
                clearError("dueDate");
              }}
              className={`min-h-11 p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all col-span-2 sm:col-span-1 cursor-pointer ${
                datePreset === "flexible"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <Clock className="w-4 h-4 text-slate-400" />
              <span>Flexible</span>
            </button>
          </div>

          {/* Conditional Date Picker for Specific Date */}
          {datePreset === "specific" && (
            <div className="pt-2">
              <label
                htmlFor={specificDateInputId}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Select Calendar Date <span className="text-rose-500">*</span>
              </label>
              <input
                id={specificDateInputId}
                type="date"
                value={customDate}
                min={todayDateString}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  clearError("dueDate");
                }}
                className={`w-full min-h-11 px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 transition-all ${
                  errors.dueDate
                    ? "border-rose-500 focus:ring-rose-500/20 bg-rose-50/10"
                    : "border-slate-200 dark:border-slate-800 focus:border-emerald-500 focus:ring-emerald-500/20"
                }`}
              />
            </div>
          )}
          {errors.dueDate && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.dueDate}</span>
            </p>
          )}
        </fieldset>

        {/* Media Uploads - Accessible & Bug-Free */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
              Task Photos & Videos (Max 5)
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {existingMedia.length + newFiles.length}/5 uploaded
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Existing Media Items */}
            {existingMedia.map((url, idx) => (
              <div
                key={`existing-${idx}`}
                className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center group"
              >
                {isVideoUrl(url) ? (
                  <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                    <FileVideo className="w-8 h-8 text-emerald-500 mb-1" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Video
                    </span>
                  </div>
                ) : (
                  <Image
                    src={url}
                    alt={`Task attachment ${idx + 1}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeExistingMedia(idx)}
                  className="absolute top-2 right-2 h-8 w-8 inline-flex items-center justify-center rounded-full bg-slate-900/80 hover:bg-rose-600 text-white backdrop-blur-sm transition-colors shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500"
                  aria-label={`Remove attachment ${idx + 1}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {/* New Upload Previews */}
            {filePreviews.map((preview, idx) => (
              <div
                key={`new-${idx}`}
                className="relative aspect-square rounded-2xl overflow-hidden border border-emerald-200 dark:border-emerald-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center group"
              >
                {preview === "VIDEO" ? (
                  <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                    <FileVideo className="w-8 h-8 text-emerald-500 mb-1" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      New Video
                    </span>
                  </div>
                ) : (
                  <Image
                    src={preview}
                    alt={`New upload preview ${idx + 1}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeNewFile(idx)}
                  className="absolute top-2 right-2 h-8 w-8 inline-flex items-center justify-center rounded-full bg-slate-900/80 hover:bg-rose-600 text-white backdrop-blur-sm transition-colors shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500"
                  aria-label={`Remove newly uploaded item ${idx + 1}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}

            {/* Add Media Button - Separated input to avoid double-firing file dialog */}
            {existingMedia.length + newFiles.length < 5 && (
              <div className="aspect-square relative">
                <label
                  htmlFor={fileInputId}
                  className="w-full h-full border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 focus-within:ring-2 focus-within:ring-emerald-500"
                >
                  {isCompressingMedia ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                      <span className="text-xs font-medium">Optimizing...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
                      <span className="text-xs font-semibold">Add Media</span>
                      <span className="text-xs text-slate-400">Photo / Video</span>
                    </>
                  )}
                </label>
                <input
                  id={fileInputId}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  disabled={isCompressingMedia || isPending}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add clear photos or a short video. Images are automatically optimized. Videos must be under 15MB.
          </p>

          {errors.media && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-500 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.media}</span>
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={isPending}
            className="w-full sm:w-auto min-h-11 px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || isCompressingMedia}
            className="w-full sm:w-auto min-h-11 px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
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
            <h3 className="text-base font-semibold text-rose-900 dark:text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>Task Management & Danger Zone</span>
            </h3>
            <p className="text-xs text-rose-700/90 dark:text-rose-400/90 mt-1">
              Before an offer is funded in escrow, you can cancel this task or
              permanently remove it from the marketplace.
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
              className="min-h-11 px-4 py-2 border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <XCircle className="w-4 h-4 shrink-0" />
              <span>Cancel Task</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setShowDeleteModal(true);
              }}
              disabled={isCancelling || isDeleting}
              className="min-h-11 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Delete Permanently</span>
            </button>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isCancelling) {
              setShowCancelModal(false);
            }
          }}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3
                id="cancel-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Cancel this Task?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This will update the task status to <strong>Cancelled</strong> and
              close it to any further applications or bids from Taskers.
            </p>
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
                className="min-h-11 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                No, Keep it
              </button>
              <button
                type="button"
                onClick={handleCancelTask}
                disabled={isCancelling}
                className="min-h-11 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {isCancelling && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>
                  {isCancelling ? "Cancelling..." : "Yes, Cancel Task"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) {
              setShowDeleteModal(false);
            }
          }}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <Trash2 className="w-6 h-6 shrink-0" />
              <h3
                id="delete-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Permanently Delete Task?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This action cannot be undone. All task details, media
              attachments, and existing proposals will be permanently removed
              from the system.
            </p>
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="min-h-11 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTask}
                disabled={isDeleting}
                className="min-h-11 px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isDeleting ? "Deleting..." : "Permanently Delete"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EditTaskForm;