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

type TimeOfDay = "anytime" | "morning" | "afternoon" | "evening";
type DateType = "today" | "tomorrow" | "within_week" | "specific" | "flexible";
type BudgetType = "fixed" | "range";
type LocationType = "on_site" | "remote";

const NIGERIA_STATES: readonly string[] = [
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
      img.onerror = () => reject(new Error("Failed to load image for processing"));
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
  });
}

async function processVideoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 15 * 1024 * 1024) {
      reject(
        new Error(
          "Video exceeds maximum limit of 15MB. Please upload a shorter clip."
        )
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

  // Field ID generators for WCAG label matching
  const titleId = React.useId();
  const categoryIdField = React.useId();
  const descriptionId = React.useId();
  const stateId = React.useId();
  const lgaId = React.useId();
  const customLgaId = React.useId();
  const specificDateId = React.useId();
  const budgetFixedId = React.useId();
  const budgetMinId = React.useId();
  const budgetMaxId = React.useId();

  // Form State
  const [title, setTitle] = React.useState(
    () => getTemplateDefaults(initialTemplate).title
  );
  const [description, setDescription] = React.useState(
    () => getTemplateDefaults(initialTemplate).description
  );
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id || "");
  const [locationType, setLocationType] = React.useState<LocationType>("on_site");

  // Location States: Safe LGA + State Only
  const [stateName, setStateName] = React.useState("Lagos");
  const [lga, setLga] = React.useState("Ikeja");
  const [customLga, setCustomLga] = React.useState("");

  // Timeline / Date States
  const todayStr = React.useMemo(() => new Date().toISOString().split("T")[0], []);
  const [dateType, setDateType] = React.useState<DateType>("today");
  const [specificDate, setSpecificDate] = React.useState<string>(todayStr);
  const [timeOfDay, setTimeOfDay] = React.useState<TimeOfDay>("anytime");

  // Budget States (1:1 Whole Naira)
  const [budgetType, setBudgetType] = React.useState<BudgetType>("fixed");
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
        })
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
        errors.state = "Please select the state where this task will take place.";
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
            result.error || "Failed to post task. Please review your entries."
          );
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        setSuccess("Task published successfully! Redirecting...");
        const resultData = result as {
          redirectTo?: string;
          data?: { taskId?: string };
        };
        const dest =
          resultData.redirectTo ||
          (resultData.data?.taskId ? `/tasks/${resultData.data.taskId}` : "/tasks");
        window.location.assign(dest);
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
      className="w-full max-w-full min-w-0 rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-7"
    >
      {/* ── BREADCRUMB NAVIGATION & BACK LINK ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800"
      >
        <ol className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <li>
            <Link
              href="/dashboard"
              className="flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          </li>
          <li aria-hidden="true">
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
          <li aria-hidden="true">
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
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Back to Dashboard</span>
          <span className="sm:hidden">Back</span>
        </Link>
      </nav>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200 animate-in fade-in"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <strong className="font-bold block mb-0.5">
              Please review your entries:
            </strong>
            <span className="wrap-break-word">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 animate-in fade-in"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span className="min-w-0 wrap-break-word font-semibold">
            {success}
          </span>
        </div>
      )}

      {/* 1. Title & Category */}
      <div className="space-y-4 min-w-0">
        <div>
          <label
            htmlFor={titleId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1.5"
          >
            What do you need done? <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <input
            id={titleId}
            type="text"
            required
            minLength={10}
            value={title}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? `${titleId}-error` : `${titleId}-hint`}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            placeholder="e.g. Repair split AC blowing warm air or Fix leaking kitchen pipe"
            className={cn(
              "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
              fieldErrors.title
                ? "border-rose-500 focus-visible:border-rose-500 focus-visible:ring-rose-500/20 bg-rose-50/20"
                : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
            )}
          />
          {fieldErrors.title ? (
            <p
              id={`${titleId}-error`}
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldErrors.title}</span>
            </p>
          ) : (
            <p id={`${titleId}-hint`} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Be clear and specific (at least 10 characters)
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={categoryIdField}
            className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1.5"
          >
            Service Category <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <select
            id={categoryIdField}
            value={categoryId}
            aria-invalid={Boolean(fieldErrors.categoryId)}
            aria-describedby={fieldErrors.categoryId ? `${categoryIdField}-error` : undefined}
            onChange={(e) => {
              setCategoryId(e.target.value);
              clearFieldError("categoryId");
            }}
            className={cn(
              "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer",
              fieldErrors.categoryId
                ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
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
            <p
              id={`${categoryIdField}-error`}
              className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{fieldErrors.categoryId}</span>
            </p>
          )}
        </div>
      </div>

      {/* 2. Detailed Description */}
      <div className="min-w-0">
        <label
          htmlFor={descriptionId}
          className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1.5"
        >
          Provide Details <span className="text-rose-500" aria-hidden="true">*</span>
        </label>
        <textarea
          id={descriptionId}
          required
          rows={4}
          minLength={25}
          value={description}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={
            fieldErrors.description ? `${descriptionId}-error` : `${descriptionId}-counter`
          }
          onChange={(e) => {
            setDescription(e.target.value);
            clearFieldError("description");
          }}
          placeholder="Describe the issue, dimensions, floor level, materials you have, or any specific requirements..."
          className={cn(
            "w-full rounded-2xl border bg-slate-50/70 dark:bg-slate-800 p-4 text-xs sm:text-sm font-medium text-slate-900 dark:text-white leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2",
            fieldErrors.description
              ? "border-rose-500 focus-visible:border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
              : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
          )}
        />
        {fieldErrors.description ? (
          <p
            id={`${descriptionId}-error`}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{fieldErrors.description}</span>
          </p>
        ) : (
          <div
            id={`${descriptionId}-counter`}
            className="flex justify-between items-center mt-1 text-xs text-slate-500 dark:text-slate-400"
            aria-live="polite"
          >
            <span>Detailed descriptions receive faster and more accurate quotes.</span>
            <span>{description.length} / min 25 chars</span>
          </div>
        )}
      </div>

      {/* 3. Photo & Video Upload */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Add Photos or Short Video of Fault{" "}
              <span className="text-slate-500 dark:text-slate-400 font-normal lowercase">
                (recommended)
              </span>
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tasks with photos receive 3x more quotes from verified taskers.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
            {mediaItems.length} / 5 uploaded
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
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" aria-hidden="true" />
            ) : (
              <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            )}
            <span>
              {isProcessingMedia ? "Processing..." : "Take Photo / Add Image"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={mediaItems.length >= 5 || isProcessingMedia}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Video className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Record Video Clip (max 15MB)</span>
          </button>
        </div>

        {fieldErrors.media && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{fieldErrors.media}</span>
          </p>
        )}

        {mediaItems.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
            {mediaItems.map((media, idx) => (
              <div
                key={media.id}
                className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-square bg-slate-100 dark:bg-slate-800 shadow-xs"
              >
                {media.type === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={media.url}
                    alt="Task preview"
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-white p-2 text-center">
                    <div className="h-8 w-8 rounded-full bg-emerald-600 flex items-center justify-center mb-1">
                      <Play className="w-4 h-4 fill-white text-white ml-0.5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Video Clip
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleRemoveMedia(idx)}
                  className="min-h-11 min-w-11 absolute top-1 right-1 rounded-full bg-slate-950/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                  aria-label={`Remove media attachment ${idx + 1}`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Safe Location (LGA + State Only) */}
      <fieldset className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-w-0">
        <legend className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          Where will this task take place? <span className="text-rose-500" aria-hidden="true">*</span>
        </legend>

        <div
          role="radiogroup"
          aria-label="Location format"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <button
            type="button"
            role="radio"
            aria-checked={locationType === "on_site"}
            onClick={() => {
              setLocationType("on_site");
              clearFieldError("state");
              clearFieldError("lga");
            }}
            className={cn(
              "min-h-11 flex items-center justify-center gap-2 rounded-xl border py-2.5 px-4 text-xs sm:text-sm font-bold transition-all cursor-pointer",
              locationType === "on_site"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>In-Person (On-Site)</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={locationType === "remote"}
            onClick={() => {
              setLocationType("remote");
              clearFieldError("state");
              clearFieldError("lga");
            }}
            className={cn(
              "min-h-11 flex items-center justify-center gap-2 rounded-xl border py-2.5 px-4 text-xs sm:text-sm font-bold transition-all cursor-pointer",
              locationType === "remote"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Online / Remote</span>
          </button>
        </div>

        {locationType === "on_site" && (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={stateId}
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5"
                >
                  State <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                <select
                  id={stateId}
                  value={stateName}
                  aria-invalid={Boolean(fieldErrors.state)}
                  aria-describedby={fieldErrors.state ? `${stateId}-error` : undefined}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className={cn(
                    "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer",
                    fieldErrors.state
                      ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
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
                  <p
                    id={`${stateId}-error`}
                    className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.state}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={lgaId}
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5"
                >
                  City / LGA / Area <span className="text-rose-500" aria-hidden="true">*</span>
                </label>
                {availableAreas.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      id={lgaId}
                      value={lga}
                      aria-invalid={Boolean(fieldErrors.lga)}
                      aria-describedby={fieldErrors.lga ? `${lgaId}-error` : undefined}
                      onChange={(e) => {
                        setLga(e.target.value);
                        clearFieldError("lga");
                      }}
                      className={cn(
                        "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer",
                        fieldErrors.lga
                          ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                          : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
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
                        id={customLgaId}
                        type="text"
                        value={customLga}
                        onChange={(e) => {
                          setCustomLga(e.target.value);
                          clearFieldError("lga");
                        }}
                        placeholder="Type your specific town, neighborhood or LGA"
                        className={cn(
                          "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                          fieldErrors.lga
                            ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                            : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                        )}
                      />
                    )}
                  </div>
                ) : (
                  <input
                    id={customLgaId}
                    type="text"
                    value={customLga}
                    onChange={(e) => {
                      setCustomLga(e.target.value);
                      clearFieldError("lga");
                    }}
                    placeholder="e.g. Area, Town, or LGA"
                    className={cn(
                      "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                      fieldErrors.lga
                        ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                        : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                    )}
                  />
                )}
                {fieldErrors.lga && (
                  <p
                    id={`${lgaId}-error`}
                    className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.lga}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>
                <strong>Privacy Guaranteed:</strong> Only your general area (
                <strong>
                  {lga.startsWith("Other") && customLga ? customLga : lga},{" "}
                  {stateName}
                </strong>
                ) is displayed to taskers. Street addresses are never made public.
              </span>
            </div>
          </div>
        )}
      </fieldset>

      {/* 5. ── TIMELINE & SCHEDULE ── */}
      <fieldset className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-w-0">
        <div>
          <legend className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1">
            When do you need this done? <span className="text-rose-500" aria-hidden="true">*</span>
          </legend>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Helps taskers know if this is an urgent emergency or routine work.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Due date timeline"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
        >
          {/* Today (Urgent) */}
          <button
            type="button"
            role="radio"
            aria-checked={dateType === "today"}
            onClick={() => {
              setDateType("today");
              clearFieldError("dueDate");
            }}
            className={cn(
              "min-h-11 flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all text-center cursor-pointer gap-0.5",
              dateType === "today"
                ? "border-rose-500 bg-rose-50/90 text-rose-950 dark:bg-rose-950/40 dark:text-rose-200 dark:border-rose-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <div className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <Zap className="w-4 h-4 fill-rose-500 text-rose-500" aria-hidden="true" />
              <span>Today (Urgent)</span>
            </div>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ASAP / Emergency
            </span>
          </button>

          {/* Tomorrow */}
          <button
            type="button"
            role="radio"
            aria-checked={dateType === "tomorrow"}
            onClick={() => {
              setDateType("tomorrow");
              clearFieldError("dueDate");
            }}
            className={cn(
              "min-h-11 flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all text-center cursor-pointer gap-0.5",
              dateType === "tomorrow"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>Tomorrow</span>
            </div>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              Next 24-48 hrs
            </span>
          </button>

          {/* Within a Week */}
          <button
            type="button"
            role="radio"
            aria-checked={dateType === "within_week"}
            onClick={() => {
              setDateType("within_week");
              clearFieldError("dueDate");
            }}
            className={cn(
              "min-h-11 flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all text-center cursor-pointer gap-0.5",
              dateType === "within_week"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>In 7 Days</span>
            </div>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              Within a week
            </span>
          </button>

          {/* Specific Date */}
          <button
            type="button"
            role="radio"
            aria-checked={dateType === "specific"}
            onClick={() => {
              setDateType("specific");
              clearFieldError("dueDate");
            }}
            className={cn(
              "min-h-11 flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all text-center cursor-pointer gap-0.5",
              dateType === "specific"
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Pick Date</span>
            </div>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              Calendar choice
            </span>
          </button>
        </div>

        {dateType === "specific" && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 animate-in fade-in space-y-2">
            <label
              htmlFor={specificDateId}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
            >
              Select Deadline Date <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              id={specificDateId}
              type="date"
              min={todayStr}
              value={specificDate}
              aria-invalid={Boolean(fieldErrors.dueDate)}
              aria-describedby={fieldErrors.dueDate ? `${specificDateId}-error` : undefined}
              onChange={(e) => {
                setSpecificDate(e.target.value);
                clearFieldError("dueDate");
              }}
              className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            />
            {fieldErrors.dueDate && (
              <p
                id={`${specificDateId}-error`}
                className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.dueDate}</span>
              </p>
            )}
          </div>
        )}

        {/* Optional Time-of-Day Preference */}
        <div className="space-y-2 pt-1">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
            Preferred Time of Arrival
          </label>
          <div
            role="radiogroup"
            aria-label="Time of arrival preference"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {[
              { id: "anytime" as const, label: "Anytime", icon: Clock },
              { id: "morning" as const, label: "Morning (8am - 12pm)", icon: Sun },
              {
                id: "afternoon" as const,
                label: "Afternoon (12pm - 5pm)",
                icon: Sunset,
              },
              { id: "evening" as const, label: "Evening (5pm - 8pm)", icon: Moon },
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = timeOfDay === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setTimeOfDay(t.id)}
                  className={cn(
                    "min-h-11 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                    isSelected
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </fieldset>

      {/* 6. Budget */}
      <fieldset className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <legend className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white truncate">
            Estimated Budget (₦ Naira) <span className="text-rose-500" aria-hidden="true">*</span>
          </legend>
          <div
            role="group"
            aria-label="Budget specification format"
            className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold shrink-0"
          >
            <button
              type="button"
              aria-pressed={budgetType === "fixed"}
              onClick={() => {
                setBudgetType("fixed");
                clearFieldError("budget");
                clearFieldError("budgetMin");
                clearFieldError("budgetMax");
              }}
              className={cn(
                "min-h-9 rounded-lg px-3 py-1.5 transition-colors cursor-pointer",
                budgetType === "fixed"
                  ? "bg-white text-slate-950 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
              )}
            >
              Fixed Price
            </button>
            <button
              type="button"
              aria-pressed={budgetType === "range"}
              onClick={() => {
                setBudgetType("range");
                clearFieldError("budget");
                clearFieldError("budgetMin");
                clearFieldError("budgetMax");
              }}
              className={cn(
                "min-h-9 rounded-lg px-3 py-1.5 transition-colors cursor-pointer",
                budgetType === "range"
                  ? "bg-white text-slate-950 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
              )}
            >
              Budget Range
            </button>
          </div>
        </div>

        {budgetType === "fixed" ? (
          <div>
            <div className="relative">
              <span
                className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400"
                aria-hidden="true"
              >
                ₦
              </span>
              <input
                id={budgetFixedId}
                type="text"
                inputMode="numeric"
                value={budget}
                aria-invalid={Boolean(fieldErrors.budget)}
                aria-describedby={fieldErrors.budget ? `${budgetFixedId}-error` : `${budgetFixedId}-hint`}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "");
                  setBudget(val);
                  clearFieldError("budget");
                }}
                placeholder="50,000"
                className={cn(
                  "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 pl-9 pr-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                  fieldErrors.budget
                    ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                    : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                )}
              />
            </div>
            {fieldErrors.budget ? (
              <p
                id={`${budgetFixedId}-error`}
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.budget}</span>
              </p>
            ) : (
              <p id={`${budgetFixedId}-hint`} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Taskers can submit quote proposals around or below this amount
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={budgetMinId}
                  className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1"
                >
                  Minimum (₦)
                </label>
                <input
                  id={budgetMinId}
                  type="text"
                  inputMode="numeric"
                  value={budgetMin}
                  aria-invalid={Boolean(fieldErrors.budgetMin)}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBudgetMin(val);
                    clearFieldError("budgetMin");
                    clearFieldError("budgetMax");
                  }}
                  placeholder="20,000"
                  className={cn(
                    "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                    fieldErrors.budgetMin
                      ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                  )}
                />
              </div>
              <div>
                <label
                  htmlFor={budgetMaxId}
                  className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1"
                >
                  Maximum (₦)
                </label>
                <input
                  id={budgetMaxId}
                  type="text"
                  inputMode="numeric"
                  value={budgetMax}
                  aria-invalid={Boolean(fieldErrors.budgetMax)}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBudgetMax(val);
                    clearFieldError("budgetMin");
                    clearFieldError("budgetMax");
                  }}
                  placeholder="50,000"
                  className={cn(
                    "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                    fieldErrors.budgetMax
                      ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                  )}
                />
              </div>
            </div>
            {(fieldErrors.budgetMin || fieldErrors.budgetMax) && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.budgetMin || fieldErrors.budgetMax}</span>
              </p>
            )}
          </div>
        )}
      </fieldset>

      {/* Escrow Guarantee Banner */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 p-4 flex items-center gap-3 min-w-0">
        <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        <p className="text-xs text-emerald-950 dark:text-emerald-200 font-medium min-w-0 leading-relaxed">
          <strong className="font-bold">100% Escrow Protected:</strong> Money
          remains locked in escrow until you inspect and approve the completed job.
        </p>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isPending || isProcessingMedia}
        aria-busy={isPending}
        className="w-full min-h-12 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 py-3.5 px-6 text-xs sm:text-sm font-bold uppercase tracking-wider text-white shadow-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Publishing Task...</span>
          </>
        ) : (
          <>
            <span>Post Task for Free</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

export default CreateTaskForm;