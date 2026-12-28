/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import Link from "next/link";
import { createTaskAction } from "@/actions/task.actions";
import {
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Camera,
  Video,
  X,
  Play,
  ChevronRight,
  LayoutDashboard,
  Calendar,
  Zap,
  Clock,
  Sun,
  Sunset,
  Moon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryItem {
  id: string;
  name: string;
  slug?: string;
}

export interface CreateTaskFormProps {
  categories: CategoryItem[];
  initialTemplate?: string;
}

export interface MediaItem {
  id: string;
  url: string;
  type: "image" | "video";
  file?: File;
  name: string;
}

interface FormFieldErrors {
  title?: string;
  categoryId?: string;
  description?: string;
  state?: string;
  lga?: string;
  budget?: string;
  budgetMin?: string;
  budgetMax?: string;
  dueDate?: string;
  media?: string;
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

function getTemplateDefaults(template?: string) {
  if (template === "ac") {
    return {
      title: "Fix 1.5HP Split AC Not Cooling",
      description:
        "My Panasonic 1.5HP split unit blows warm air. Needs diagnosis, gas top-up, and coil wash.",
    };
  }
  if (template === "generator") {
    return {
      title: "Service 5kVA Mikano/Sumec Firman Generator",
      description:
        "Routine servicing: change engine oil, replace spark plug, and clean carburetor.",
    };
  }
  if (template === "plumbing") {
    return {
      title: "Repair Leaking Kitchen Sink Pipe and Tap",
      description:
        "P-trap pipe under the kitchen sink is leaking water onto the cabinet floor. Needs replacement fittings.",
    };
  }
  return { title: "", description: "" };
}

async function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1280;
        const MAX_HEIGHT = 1280;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.78);
        resolve(compressedDataUrl);
      };
      img.onerror = () =>
        reject(new Error("Failed to load image for processing"));
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
  });
}

async function processVideoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 15 * 1024 * 1024) {
      reject(
        new Error(
          "Video exceeds maximum limit of 15MB. Please upload a shorter clip.",
        ),
      );
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read video file"));
  });
}

export function CreateTaskForm({
  categories,
  initialTemplate,
}: CreateTaskFormProps) {
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<FormFieldErrors>({});
  const [success, setSuccess] = React.useState<string | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = React.useState(false);

  // Form State
  const [title, setTitle] = React.useState(
    () => getTemplateDefaults(initialTemplate).title,
  );
  const [description, setDescription] = React.useState(
    () => getTemplateDefaults(initialTemplate).description,
  );
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id || "");
  const [locationType, setLocationType] = React.useState<"on_site" | "remote">(
    "on_site",
  );

  // Location States: Safe LGA + State Only
  const [stateName, setStateName] = React.useState("Lagos");
  const [lga, setLga] = React.useState("Ikeja");
  const [customLga, setCustomLga] = React.useState("");

  // Timeline / Date States
  const todayStr = React.useMemo(
    () => new Date().toISOString().split("T")[0],
    [],
  );
  const [dateType, setDateType] = React.useState<
    "today" | "tomorrow" | "within_week" | "specific" | "flexible"
  >("today");
  const [specificDate, setSpecificDate] = React.useState<string>(todayStr);
  const [timeOfDay, setTimeOfDay] = React.useState<
    "anytime" | "morning" | "afternoon" | "evening"
  >("anytime");

  // Budget States (1:1 Whole Naira)
  const [budgetType, setBudgetType] = React.useState<"fixed" | "range">(
    "fixed",
  );
  const [budget, setBudget] = React.useState<string>("10000");
  const [budgetMin, setBudgetMin] = React.useState<string>("8000");
  const [budgetMax, setBudgetMax] = React.useState<string>("15000");

  // Media
  const [mediaItems, setMediaItems] = React.useState<MediaItem[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const availableAreas = POPULAR_AREAS_BY_STATE[stateName] || [];

  const clearFieldError = (fieldName: keyof FormFieldErrors) => {
    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  const handleStateChange = (newState: string) => {
    setStateName(newState);
    clearFieldError("state");
    const newAreas = POPULAR_AREAS_BY_STATE[newState];
    if (newAreas && newAreas.length > 0) {
      setLga(newAreas[0]);
    } else {
      setLga("Other Area");
    }
    setCustomLga("");
    clearFieldError("lga");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    clearFieldError("media");
    setIsProcessingMedia(true);

    try {
      if (mediaItems.length + files.length > 5) {
        throw new Error("You can attach a maximum of 5 photos or videos.");
      }

      const remainingSlots = 5 - mediaItems.length;
      const selectedFiles = Array.from(files).slice(0, remainingSlots);

      const processed = await Promise.all(
        selectedFiles.map(async (file, index) => {
          const isVideo = file.type.startsWith("video/");
          const url = isVideo
            ? await processVideoFile(file)
            : await processImageFile(file);

          return {
            id: `${Date.now()}-${index}`,
            url,
            type: (isVideo ? "video" : "image") as "image" | "video",
            file,
            name: file.name,
          };
        }),
      );

      setMediaItems((prev) => [...prev, ...processed].slice(0, 5));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to process media file.";
      setFieldErrors((prev) => ({ ...prev, media: msg }));
      setError(msg);
    } finally {
      setIsProcessingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveMedia = (index: number) => {
    setMediaItems((prev) => prev.filter((_, i) => i !== index));
    clearFieldError("media");
  };

  // Computes the actual ISO date string depending on user selection
  const resolveComputedDueDate = (): {
    date: string | null;
    isUrgent: boolean;
  } => {
    const now = new Date();
    if (dateType === "today") {
      return { date: now.toISOString().split("T")[0], isUrgent: true };
    }
    if (dateType === "tomorrow") {
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      return { date: tomorrow.toISOString().split("T")[0], isUrgent: false };
    }
    if (dateType === "within_week") {
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      return { date: nextWeek.toISOString().split("T")[0], isUrgent: false };
    }
    if (dateType === "specific") {
      return {
        date: specificDate || null,
        isUrgent: specificDate === todayStr,
      };
    }
    return { date: null, isUrgent: false };
  };

  // Compulsory Form Validation
  const validateForm = (): boolean => {
    const errors: FormFieldErrors = {};

    if (!title || title.trim().length < 10) {
      errors.title = "Task title must be at least 10 characters long.";
    }

    if (!categoryId) {
      errors.categoryId = "Please select a service category.";
    }

    if (!description || description.trim().length < 25) {
      errors.description =
        "Please provide more details (at least 25 characters) to help taskers quote accurately.";
    }

    if (locationType === "on_site") {
      if (!stateName || stateName.trim() === "") {
        errors.state =
          "Please select the state where this task will take place.";
      }

      const isCustomRequired =
        lga.startsWith("Other") || availableAreas.length === 0;

      if (isCustomRequired && !customLga.trim()) {
        errors.lga = "Please type your specific town, neighborhood, or LGA.";
      } else if (!lga || lga.trim() === "") {
        errors.lga = "Please select or enter the City / LGA / Area.";
      }
    }

    if (dateType === "specific" && !specificDate) {
      errors.dueDate = "Please select a valid date for this task.";
    }

    const numBudget = Number(budget.replace(/[^0-9]/g, ""));
    const numMin = Number(budgetMin.replace(/[^0-9]/g, ""));
    const numMax = Number(budgetMax.replace(/[^0-9]/g, ""));

    if (budgetType === "fixed") {
      if (!numBudget || numBudget < 1000) {
        errors.budget = "Minimum budget for any task is ₦1,000.";
      }
    } else {
      if (!numMin || numMin < 1000) {
        errors.budgetMin = "Minimum budget cannot be less than ₦1,000.";
      }
      if (!numMax || numMax <= numMin) {
        errors.budgetMax =
          "Maximum budget must be greater than the minimum budget.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const isValid = validateForm();
    if (!isValid) {
      setError("Please complete all compulsory fields highlighted in red.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const isCustomLga = lga.startsWith("Other") || availableAreas.length === 0;
    const resolvedLga = isCustomLga ? customLga.trim() : lga.trim();

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("categoryId", categoryId);
    formData.append("locationType", locationType);

    if (locationType === "on_site") {
      formData.append("city", resolvedLga);
      formData.append("lga", resolvedLga);
      formData.append("state", stateName.trim());
    } else {
      formData.append("city", "Remote");
      formData.append("state", "Remote");
      formData.append("lga", "Remote");
    }

    // ── DATE & URGENCY RESOLUTION ──
    const { date, isUrgent } = resolveComputedDueDate();
    if (date) {
      formData.append("dueDate", date);
    }
    formData.append("isUrgent", isUrgent ? "true" : "false");
    formData.append("timeOfDay", timeOfDay);

    formData.append("budgetType", budgetType);

    if (budgetType === "fixed") {
      const cleanBudget = budget.replace(/[^0-9]/g, "");
      formData.append("budget", cleanBudget);
      formData.append("budgetMin", cleanBudget);
      formData.append("budgetMax", cleanBudget);
    } else {
      const cleanMin = budgetMin.replace(/[^0-9]/g, "");
      const cleanMax = budgetMax.replace(/[^0-9]/g, "");
      formData.append("budgetMin", cleanMin);
      formData.append("budgetMax", cleanMax);
      formData.append("budget", cleanMin);
    }

    mediaItems.forEach((m) => {
      if (m.file) {
        formData.append("media", m.file);
      } else if (m.url && !m.url.startsWith("data:")) {
        formData.append("media", m.url);
      }
    });

    startTransition(async () => {
      try {
        const result = await createTaskAction(formData);

        if (!result.success) {
          setError(
            result.error || "Failed to post task. Please review your entries.",
          );
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        setSuccess("Task published successfully! Redirecting...");
        const dest =
          (result as any).redirectTo ||
          (result.data?.taskId ? `/tasks/${result.data.taskId}` : "/tasks");
        window.location.href = dest;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected network error occurred.";
        setError(message);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="w-full max-w-full min-w-0 rounded-3xl border border-slate-200/90 dark:border-navy-800 bg-white dark:bg-navy-900 p-4 sm:p-8 shadow-xs space-y-7"
    >
      {/* ── BREADCRUMB NAVIGATION & BACK LINK ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-800"
      >
        <ol className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <li>
            <Link
              href="/dashboard"
              className="flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
          </li>
          <li>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </li>
          <li>
            <Link
              href="/tasks"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              Tasks
            </Link>
          </li>
          <li>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </li>
          <li
            className="text-emerald-600 dark:text-emerald-400 font-bold"
            aria-current="page"
          >
            Create Task
          </li>
        </ol>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Back to Dashboard</span>
          <span className="sm:hidden">Back</span>
        </Link>
      </nav>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200 animate-in fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div className="min-w-0">
            <strong className="font-bold block mb-0.5">
              Please check your form:
            </strong>
            <span className="wrap-break-word">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span className="min-w-0 wrap-break-word font-semibold">
            {success}
          </span>
        </div>
      )}

      {/* 1. Title & Category */}
      <div className="space-y-4 min-w-0">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
            What do you need done? <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            minLength={10}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            placeholder="e.g. Repair split AC blowing warm air or Fix leaking kitchen pipe"
            className={cn(
              "w-full h-12 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-4 text-sm font-semibold text-navy-950 dark:text-white transition-colors focus:outline-hidden focus:ring-2",
              fieldErrors.title
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20 bg-rose-50/20"
                : "border-slate-200 dark:border-navy-700 focus:border-emerald-500 focus:ring-emerald-500/20",
            )}
          />
          {fieldErrors.title ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{fieldErrors.title}</span>
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-slate-400">
              Be clear and specific (at least 10 characters)
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
            Service Category <span className="text-rose-500">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              clearFieldError("categoryId");
            }}
            className={cn(
              "w-full h-12 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-4 text-sm font-semibold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
              fieldErrors.categoryId
                ? "border-rose-500 bg-rose-50/20"
                : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
            )}
          >
            <option value="">-- Choose Category --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {fieldErrors.categoryId && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{fieldErrors.categoryId}</span>
            </p>
          )}
        </div>
      </div>

      {/* 2. Detailed Description */}
      <div className="min-w-0">
        <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
          Provide Details <span className="text-rose-500">*</span>
        </label>
        <textarea
          required
          rows={4}
          minLength={25}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            clearFieldError("description");
          }}
          placeholder="Describe the issue, dimensions, floor level, materials you have, or any specific requirements..."
          className={cn(
            "w-full rounded-2xl border bg-slate-50/50 dark:bg-navy-800 p-4 text-sm font-medium text-navy-950 dark:text-white leading-relaxed transition-colors focus:outline-hidden",
            fieldErrors.description
              ? "border-rose-500 focus:border-rose-500 bg-rose-50/20"
              : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
          )}
        />
        {fieldErrors.description ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{fieldErrors.description}</span>
          </p>
        ) : (
          <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
            <span>
              Detailed descriptions receive faster and more accurate quotes.
            </span>
            <span>{description.length}/25 min characters</span>
          </div>
        )}
      </div>

      {/* 3. Photo & Video Upload */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white">
              Add Photos or Short Video of Fault{" "}
              <span className="text-slate-400 font-normal normal-case">
                (Recommended)
              </span>
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tasks with photos receive 3x more quotes from verified taskers.
            </p>
          </div>
          <span className="text-[11px] font-bold text-slate-400 shrink-0">
            {mediaItems.length}/5 uploaded
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={mediaItems.length >= 5 || isProcessingMedia}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-emerald-500/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60 transition-colors active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isProcessingMedia ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <Camera className="w-4 h-4 text-emerald-600" />
            )}
            <span>
              {isProcessingMedia ? "Processing..." : "Take Photo / Add Image"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={mediaItems.length >= 5 || isProcessingMedia}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-colors active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Video className="w-4 h-4 text-slate-500" />
            <span>Record Video Clip (max 15MB)</span>
          </button>
        </div>

        {fieldErrors.media && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{fieldErrors.media}</span>
          </p>
        )}

        {mediaItems.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
            {mediaItems.map((media, idx) => (
              <div
                key={media.id}
                className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-navy-700 aspect-square bg-slate-100 dark:bg-navy-800 shadow-xs"
              >
                {media.type === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={media.url}
                    alt="Task preview"
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-navy-950 text-white p-2 text-center">
                    <div className="h-8 w-8 rounded-full bg-emerald-600 flex items-center justify-center mb-1">
                      <Play className="w-4 h-4 fill-white text-white ml-0.5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Video Attached
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleRemoveMedia(idx)}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-navy-950/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                  aria-label="Remove item"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Compulsory Safe Location (LGA + State Only) */}
      <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-navy-800 min-w-0">
        <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white">
          Where will this task take place?{" "}
          <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setLocationType("on_site");
              clearFieldError("state");
              clearFieldError("lga");
            }}
            className={cn(
              "min-h-11 flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-bold transition-all cursor-pointer",
              locationType === "on_site"
                ? "border-emerald-600 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300",
            )}
          >
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">In-Person (On-Site)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLocationType("remote");
              clearFieldError("state");
              clearFieldError("lga");
            }}
            className={cn(
              "min-h-11 flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-bold transition-all cursor-pointer",
              locationType === "remote"
                ? "border-emerald-600 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300",
            )}
          >
            <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">Online / Remote</span>
          </button>
        </div>

        {locationType === "on_site" && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  State <span className="text-rose-500">*</span>
                </label>
                <select
                  value={stateName}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className={cn(
                    "w-full h-11 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                    fieldErrors.state
                      ? "border-rose-500 bg-rose-50/20"
                      : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                  )}
                >
                  <option value="">-- Select State --</option>
                  {NIGERIA_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {fieldErrors.state && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{fieldErrors.state}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  City / LGA / Area <span className="text-rose-500">*</span>
                </label>
                {availableAreas.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      value={lga}
                      onChange={(e) => {
                        setLga(e.target.value);
                        clearFieldError("lga");
                      }}
                      className={cn(
                        "w-full h-11 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                        fieldErrors.lga
                          ? "border-rose-500 bg-rose-50/20"
                          : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                      )}
                    >
                      {availableAreas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>

                    {lga.startsWith("Other") && (
                      <input
                        type="text"
                        value={customLga}
                        onChange={(e) => {
                          setCustomLga(e.target.value);
                          clearFieldError("lga");
                        }}
                        placeholder="Type your specific town, neighborhood or LGA"
                        className={cn(
                          "w-full h-11 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                          fieldErrors.lga
                            ? "border-rose-500 bg-rose-50/20"
                            : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                        )}
                      />
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={customLga}
                    onChange={(e) => {
                      setCustomLga(e.target.value);
                      clearFieldError("lga");
                    }}
                    placeholder="e.g. Area, Town, or LGA"
                    className={cn(
                      "w-full h-11 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                      fieldErrors.lga
                        ? "border-rose-500 bg-rose-50/20"
                        : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                    )}
                  />
                )}
                {fieldErrors.lga && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{fieldErrors.lga}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Privacy Guaranteed:</strong> For user safety, only your
                general area (
                <strong>
                  {lga.startsWith("Other") && customLga ? customLga : lga},{" "}
                  {stateName}
                </strong>
                ) is displayed to taskers. Street addresses are never made
                public.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 5. ── TIMELINE & WHEN DO YOU NEED THIS DONE? ── */}
      <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-navy-800 min-w-0">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1">
            When do you need this done? <span className="text-rose-500">*</span>
          </label>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Helps taskers know if this is an urgent emergency or routine work.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Today (Urgent) */}
          <button
            type="button"
            onClick={() => {
              setDateType("today");
              clearFieldError("dueDate");
            }}
            className={cn(
              "flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer gap-1",
              dateType === "today"
                ? "border-rose-500 bg-rose-50/90 text-rose-950 dark:bg-rose-950/40 dark:text-rose-200 dark:border-rose-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300",
            )}
          >
            <div className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <Zap className="w-4 h-4 fill-rose-500 text-rose-500" />
              <span>Today (Urgent)</span>
            </div>
            <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
              ASAP / Emergency
            </span>
          </button>

          {/* Tomorrow */}
          <button
            type="button"
            onClick={() => {
              setDateType("tomorrow");
              clearFieldError("dueDate");
            }}
            className={cn(
              "flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer gap-1",
              dateType === "tomorrow"
                ? "border-emerald-600 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300",
            )}
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Clock className="w-4 h-4" />
              <span>Tomorrow</span>
            </div>
            <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
              Next 24-48 hrs
            </span>
          </button>

          {/* Within a Week */}
          <button
            type="button"
            onClick={() => {
              setDateType("within_week");
              clearFieldError("dueDate");
            }}
            className={cn(
              "flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer gap-1",
              dateType === "within_week"
                ? "border-emerald-600 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300",
            )}
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Calendar className="w-4 h-4" />
              <span>In Next 7 Days</span>
            </div>
            <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
              Within a week
            </span>
          </button>

          {/* Specific Date */}
          <button
            type="button"
            onClick={() => {
              setDateType("specific");
              clearFieldError("dueDate");
            }}
            className={cn(
              "flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer gap-1",
              dateType === "specific"
                ? "border-emerald-600 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300",
            )}
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Calendar className="w-4 h-4" />
              <span>Choose Date</span>
            </div>
            <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
              Pick calendar date
            </span>
          </button>
        </div>

        {/* Specific Date Picker View */}
        {dateType === "specific" && (
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-navy-700 animate-in fade-in space-y-2">
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Select Deadline Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              min={todayStr}
              value={specificDate}
              onChange={(e) => {
                setSpecificDate(e.target.value);
                clearFieldError("dueDate");
              }}
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
            />
            {fieldErrors.dueDate && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.dueDate}</span>
              </p>
            )}
          </div>
        )}

        {/* Optional Time-of-Day Preference */}
        <div className="space-y-1.5 pt-1">
          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
            Preferred Time of Arrival
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "anytime", label: "Anytime", icon: Clock },
              { id: "morning", label: "Morning (8am - 12pm)", icon: Sun },
              {
                id: "afternoon",
                label: "Afternoon (12pm - 5pm)",
                icon: Sunset,
              },
              { id: "evening", label: "Evening (5pm - 8pm)", icon: Moon },
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = timeOfDay === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeOfDay(t.id as any)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer",
                    isSelected
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-2xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-400",
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6. Budget */}
      <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-navy-800 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white truncate">
            Estimated Budget (₦ Naira) <span className="text-rose-500">*</span>
          </label>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-navy-800 p-0.5 text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => {
                setBudgetType("fixed");
                clearFieldError("budget");
                clearFieldError("budgetMin");
                clearFieldError("budgetMax");
              }}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors cursor-pointer",
                budgetType === "fixed"
                  ? "bg-white text-navy-950 shadow-xs dark:bg-navy-700 dark:text-white"
                  : "text-slate-500",
              )}
            >
              Fixed Price
            </button>
            <button
              type="button"
              onClick={() => {
                setBudgetType("range");
                clearFieldError("budget");
                clearFieldError("budgetMin");
                clearFieldError("budgetMax");
              }}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors cursor-pointer",
                budgetType === "range"
                  ? "bg-white text-navy-950 shadow-xs dark:bg-navy-700 dark:text-white"
                  : "text-slate-500",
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
                type="text"
                inputMode="numeric"
                value={budget}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "");
                  setBudget(val);
                  clearFieldError("budget");
                }}
                placeholder="50,000"
                className={cn(
                  "w-full h-12 rounded-xl border bg-slate-50/50 dark:bg-navy-800 pl-9 pr-4 text-sm font-bold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                  fieldErrors.budget
                    ? "border-rose-500 bg-rose-50/20"
                    : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                )}
              />
            </div>
            {fieldErrors.budget ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldErrors.budget}</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400">
                taskers can counter-offer with their quotes
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-bold text-slate-500 mb-1">
                  Minimum (₦)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={budgetMin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBudgetMin(val);
                    clearFieldError("budgetMin");
                    clearFieldError("budgetMax");
                  }}
                  placeholder="20,000"
                  className={cn(
                    "w-full h-12 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-3 text-sm font-bold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                    fieldErrors.budgetMin
                      ? "border-rose-500 bg-rose-50/20"
                      : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                  )}
                />
              </div>
              <div>
                <span className="block text-[11px] font-bold text-slate-500 mb-1">
                  Maximum (₦)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={budgetMax}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBudgetMax(val);
                    clearFieldError("budgetMin");
                    clearFieldError("budgetMax");
                  }}
                  placeholder="50,000"
                  className={cn(
                    "w-full h-12 rounded-xl border bg-slate-50/50 dark:bg-navy-800 px-3 text-sm font-bold text-navy-950 dark:text-white transition-colors focus:outline-hidden",
                    fieldErrors.budgetMax
                      ? "border-rose-500 bg-rose-50/20"
                      : "border-slate-200 dark:border-navy-700 focus:border-emerald-500",
                  )}
                />
              </div>
            </div>
            {(fieldErrors.budgetMin || fieldErrors.budgetMax) && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldErrors.budgetMin || fieldErrors.budgetMax}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Escrow Guarantee Banner */}
      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 flex items-center gap-3 min-w-0">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
        <p className="text-xs text-emerald-950 dark:text-emerald-200 font-medium min-w-0">
          <strong className="font-bold">100% Platform Protected:</strong> Money
          is held in Escrow. Your payment is released only after you inspect and
          sign off on the work.
        </p>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isPending || isProcessingMedia}
        className="w-full min-h-12 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400/80 py-3.5 px-4 text-sm font-black uppercase tracking-wider text-white shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Publishing Task...</span>
          </>
        ) : (
          <>
            <span>Post Task for Free</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}

export default CreateTaskForm;
