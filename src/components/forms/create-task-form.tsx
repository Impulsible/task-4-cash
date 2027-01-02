"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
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
  UserCheck,
  Star,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryItem {
  id: string;
  name: string;
  slug?: string;
}

export interface DirectTaskerItem {
  id: string;
  name: string;
  image?: string | null;
  headline?: string | null;
  rating?: number | null;
  reviewsCount?: number;
  completedTasksCount?: number;
  isVerified?: boolean;
}

export interface CreateTaskFormProps {
  categories: CategoryItem[];
  initialTemplate?: string;
  initialCategory?: string;
  directTasker?: DirectTaskerItem | null;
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
type DateType = "today" | "tomorrow" | "within_week" | "specific";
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
  if (template === "ac" || template?.toLowerCase().includes("ac")) {
    return {
      title: "Fix 1.5HP Split AC Not Cooling",
      description:
        "My Panasonic 1.5HP split unit blows warm air. Needs diagnosis, gas top-up, and coil wash.",
    };
  }
  if (template === "generator" || template?.toLowerCase().includes("gen")) {
    return {
      title: "Service 5kVA Generator & Change Oil",
      description:
        "Routine servicing: change engine oil, replace spark plug, and clean carburetor.",
    };
  }
  if (template === "plumbing" || template?.toLowerCase().includes("plumb")) {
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
        const MAX_DIM = 1280;
        let width = img.width;
        let height = img.height;

        if (width > height && width > MAX_DIM) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else if (height > MAX_DIM) {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("Failed to load image for processing"));
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
  });
}

async function processVideoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Video exceeds 15MB limit. Please upload a shorter clip."));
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
  initialCategory,
  directTasker,
}: CreateTaskFormProps) {
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<FormFieldErrors>({});
  const [success, setSuccess] = React.useState<string | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = React.useState(false);

  // Field IDs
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

  // Category matching
  const resolvedInitialCategoryId = React.useMemo(() => {
    if (!initialCategory) return categories[0]?.id || "";
    const matched = categories.find(
      (c) =>
        c.id === initialCategory ||
        c.slug === initialCategory ||
        c.name.toLowerCase() === initialCategory.toLowerCase()
    );
    return matched ? matched.id : categories[0]?.id || "";
  }, [categories, initialCategory]);

  // Form State
  const [title, setTitle] = React.useState(
    () => getTemplateDefaults(initialTemplate).title
  );
  const [description, setDescription] = React.useState(
    () => getTemplateDefaults(initialTemplate).description
  );
  const [categoryId, setCategoryId] = React.useState(resolvedInitialCategoryId);
  const [locationType, setLocationType] = React.useState<LocationType>("on_site");

  // Location
  const [stateName, setStateName] = React.useState("Lagos");
  const [lga, setLga] = React.useState("Ikeja");
  const [customLga, setCustomLga] = React.useState("");

  // Timeline
  const todayStr = React.useMemo(() => new Date().toISOString().split("T")[0], []);
  const [dateType, setDateType] = React.useState<DateType>("today");
  const [specificDate, setSpecificDate] = React.useState<string>(todayStr);
  const [timeOfDay, setTimeOfDay] = React.useState<TimeOfDay>("anytime");

  // Budget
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
      const msg = err instanceof Error ? err.message : "Failed to process media file.";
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

  const resolveComputedDueDate = (): { date: string | null; isUrgent: boolean } => {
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
        "Please provide more details (at least 25 characters) to help your tasker execute properly.";
    }

    if (locationType === "on_site") {
      if (!stateName || stateName.trim() === "") {
        errors.state = "Please select the state.";
      }
      const isCustomRequired = lga.startsWith("Other") || availableAreas.length === 0;
      if (isCustomRequired && !customLga.trim()) {
        errors.lga = "Please enter your specific neighborhood or LGA.";
      } else if (!lga || lga.trim() === "") {
        errors.lga = "Please select or enter the City / LGA / Area.";
      }
    }

    if (dateType === "specific" && !specificDate) {
      errors.dueDate = "Please select a valid date.";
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
        errors.budgetMax = "Maximum budget must be greater than minimum budget.";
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
      setError("Please fill out all compulsory fields marked in red.");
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

    if (directTasker?.id) {
      formData.append("directTaskerId", directTasker.id);
    }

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
          setError(result.error || "Failed to post task. Please review your entries.");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        setSuccess(
          directTasker
            ? `Task booked directly with ${directTasker.name}! Opening your escrow workspace...`
            : "Task published successfully! Redirecting..."
        );

        const resultData = result as {
          redirectTo?: string;
          redirectUrl?: string;
          data?: { taskId?: string };
          taskId?: string;
        };

        const dest =
          resultData.redirectTo ||
          resultData.redirectUrl ||
          (resultData.taskId ? `/my-tasks/${resultData.taskId}` : "/my-tasks");

        window.location.assign(dest);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "An unexpected network error occurred.";
        setError(message);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="w-full max-w-full min-w-0 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-7 lg:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6"
    >
      {/* ── 1. HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {directTasker ? "Direct Re-Hire" : "Post a Task"}
            </span>
          </div>

          <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {directTasker ? `Book ${directTasker.name} Again` : "Post a Task for Lagos Taskers"}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
            {directTasker
              ? "Your task will be directly assigned to your trusted tasker. Funds remain protected in platform escrow until you inspect and verify completion."
              : "Describe what you need fixed, serviced, or cleaned. Verified Lagos taskers will send quotes within minutes."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>100% Escrow Protected</span>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </div>

      {/* ── 2. VIP RE-HIRE BADGE WITH ACCURATE DYNAMIC REVIEWS & JOBS ── */}
      {directTasker && (
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-emerald-50 via-white to-emerald-50/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-emerald-950/20 border-2 border-emerald-300 dark:border-emerald-700/80 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            {directTasker.image ? (
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border-2 border-emerald-500 shadow-sm shrink-0">
                <Image
                  src={directTasker.image}
                  alt={directTasker.name}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center shadow-sm shrink-0">
                {directTasker.name.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-black text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {directTasker.name}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-600 text-white shadow-sm">
                  <UserCheck className="w-3 h-3" /> Re-Hire
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 truncate font-medium">
                {directTasker.headline || "Professional Tasker"}
              </p>

              {/* Dynamic Review & Rating (Only shows star if reviews actually exist) */}
              <div className="flex items-center gap-2 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {directTasker.reviewsCount != null && directTasker.reviewsCount > 0 && directTasker.rating ? (
                  <>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{Number(directTasker.rating).toFixed(1)}</span>
                    </span>
                    <span>•</span>
                    <span>
                      ({directTasker.reviewsCount} {directTasker.reviewsCount === 1 ? "review" : "reviews"})
                    </span>
                    <span>•</span>
                  </>
                ) : (
                  <>
                    <span className="font-medium text-slate-400 dark:text-slate-500">
                      No reviews yet
                    </span>
                    <span>•</span>
                  </>
                )}

                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {directTasker.completedTasksCount ?? 0}{" "}
                  {directTasker.completedTasksCount === 1 ? "job" : "jobs"} completed
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ALERTS ── */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div className="min-w-0">
            <strong className="font-bold block mb-0.5">Please check your inputs:</strong>
            <span className="wrap-break-word">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span className="min-w-0 wrap-break-word font-semibold">{success}</span>
        </div>
      )}

      {/* ── 3. TITLE & CATEGORY ── */}
      <div className="space-y-4 min-w-0">
        <div>
          <label
            htmlFor={titleId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1.5"
          >
            What do you need done? <span className="text-rose-500">*</span>
          </label>
          <input
            id={titleId}
            type="text"
            required
            minLength={10}
            value={title}
            aria-invalid={Boolean(fieldErrors.title)}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            placeholder="e.g. Repair split AC blowing warm air or Deep clean 3-bedroom flat"
            className={cn(
              "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
              fieldErrors.title
                ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
                : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
            )}
          />
          {fieldErrors.title && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{fieldErrors.title}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={categoryIdField}
            className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1.5"
          >
            Service Category <span className="text-rose-500">*</span>
          </label>
          <select
            id={categoryIdField}
            value={categoryId}
            aria-invalid={Boolean(fieldErrors.categoryId)}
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
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{fieldErrors.categoryId}</span>
            </p>
          )}
        </div>
      </div>

      {/* ── 4. DETAILED DESCRIPTION ── */}
      <div className="min-w-0">
        <label
          htmlFor={descriptionId}
          className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1.5"
        >
          Provide Details & Scope <span className="text-rose-500">*</span>
        </label>
        <textarea
          id={descriptionId}
          required
          rows={4}
          minLength={25}
          value={description}
          aria-invalid={Boolean(fieldErrors.description)}
          onChange={(e) => {
            setDescription(e.target.value);
            clearFieldError("description");
          }}
          placeholder="Describe the issue, dimensions, floor level, materials on ground, or any special requirements..."
          className={cn(
            "w-full rounded-2xl border bg-slate-50/70 dark:bg-slate-800 p-4 text-xs sm:text-sm font-medium text-slate-900 dark:text-white leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2",
            fieldErrors.description
              ? "border-rose-500 bg-rose-50/20 focus-visible:ring-rose-500/20"
              : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
          )}
        />
        {fieldErrors.description ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{fieldErrors.description}</span>
          </p>
        ) : (
          <div className="flex justify-between items-center mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span>Detailed scopes ensure accurate results and quick execution.</span>
            <span>{description.length} / min 25 chars</span>
          </div>
        )}
      </div>

      {/* ── 5. MEDIA UPLOAD (PHOTOS / VIDEOS) ── */}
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
              Visuals help taskers diagnose correctly before arriving.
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
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>{isProcessingMedia ? "Processing..." : "Take Photo / Add Image"}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={mediaItems.length >= 5 || isProcessingMedia}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Video className="w-4 h-4 text-slate-500" />
            <span>Record Video Clip (max 15MB)</span>
          </button>
        </div>

        {mediaItems.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
            {mediaItems.map((media, idx) => (
              <div
                key={media.id}
                className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-square bg-slate-100 dark:bg-slate-800 shadow-sm"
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
                      <Play className="w-4 h-4 fill-white text-white ml-0.5" />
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
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 6. LOCATION (ON-SITE VS REMOTE) ── */}
      <fieldset className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-w-0">
        <legend className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          Location <span className="text-rose-500">*</span>
        </legend>

        <div role="radiogroup" className="grid grid-cols-2 gap-3">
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
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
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
                ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500 shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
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
                  State <span className="text-rose-500">*</span>
                </label>
                <select
                  id={stateId}
                  value={stateName}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  {NIGERIA_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={lgaId}
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5"
                >
                  City / Area <span className="text-rose-500">*</span>
                </label>
                {availableAreas.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      id={lgaId}
                      value={lga}
                      onChange={(e) => {
                        setLga(e.target.value);
                        clearFieldError("lga");
                      }}
                      className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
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
                        placeholder="Type neighborhood or LGA"
                        className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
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
                    placeholder="e.g. Area or LGA"
                    className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                  />
                )}
                {fieldErrors.lga && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.lga}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <strong>Privacy Guaranteed:</strong> Exact street addresses are strictly hidden and only shared in the workspace once escrow is funded.
              </span>
            </div>
          </div>
        )}
      </fieldset>

      {/* ── 7. TIMELINE & DATE ── */}
      <fieldset className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-w-0">
        <legend className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-1">
          When do you need this done? <span className="text-rose-500">*</span>
        </legend>

        <div role="radiogroup" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: "today" as const, label: "Today", sub: "ASAP / Emergency", icon: Zap, urgent: true },
            { id: "tomorrow" as const, label: "Tomorrow", sub: "Next 24-48 hrs", icon: Clock },
            { id: "within_week" as const, label: "In 7 Days", sub: "Within a week", icon: Calendar },
            { id: "specific" as const, label: "Pick Date", sub: "Specific day", icon: Calendar },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = dateType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setDateType(item.id);
                  clearFieldError("dueDate");
                }}
                className={cn(
                  "min-h-11 flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all text-center cursor-pointer gap-0.5",
                  isSelected
                    ? item.urgent
                      ? "border-rose-500 bg-rose-50/90 text-rose-950 dark:bg-rose-950/40 dark:text-rose-200 shadow-sm"
                      : "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                <div
                  className={cn(
                    "flex items-center gap-1",
                    item.urgent ? "text-rose-600" : "text-emerald-700 dark:text-emerald-400"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  {item.sub}
                </span>
              </button>
            );
          })}
        </div>

        {dateType === "specific" && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
            <label
              htmlFor={specificDateId}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
            >
              Select Date <span className="text-rose-500">*</span>
            </label>
            <input
              id={specificDateId}
              type="date"
              min={todayStr}
              value={specificDate}
              onChange={(e) => {
                setSpecificDate(e.target.value);
                clearFieldError("dueDate");
              }}
              className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
            />
          </div>
        )}

        <div className="space-y-2 pt-1">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
            Preferred Time of Arrival
          </label>
          <div role="radiogroup" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "anytime" as const, label: "Anytime", icon: Clock },
              { id: "morning" as const, label: "Morning (8am - 12pm)", icon: Sun },
              { id: "afternoon" as const, label: "Afternoon (12pm - 5pm)", icon: Sunset },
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
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200 shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </fieldset>

      {/* ── 8. BUDGET (₦ NAIRA) ── */}
      <fieldset className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <legend className="block text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white truncate">
            {directTasker ? "Agreed Escrow Price" : "Estimated Budget"} (₦ Naira){" "}
            <span className="text-rose-500">*</span>
          </legend>
          <div
            role="group"
            className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setBudgetType("fixed");
                clearFieldError("budget");
                clearFieldError("budgetMin");
                clearFieldError("budgetMax");
              }}
              className={cn(
                "min-h-9 rounded-lg px-3 py-1.5 transition-colors cursor-pointer",
                budgetType === "fixed"
                  ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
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
                "min-h-9 rounded-lg px-3 py-1.5 transition-colors cursor-pointer",
                budgetType === "range"
                  ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 dark:text-slate-400"
              )}
            >
              Range
            </button>
          </div>
        </div>

        {budgetType === "fixed" ? (
          <div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                ₦
              </span>
              <input
                id={budgetFixedId}
                type="text"
                inputMode="numeric"
                value={budget}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "");
                  setBudget(val);
                  clearFieldError("budget");
                }}
                placeholder="10,000"
                className={cn(
                  "w-full min-h-11 rounded-xl border bg-slate-50/70 dark:bg-slate-800 pl-9 pr-4 text-xs sm:text-sm font-bold text-slate-900 dark:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                  fieldErrors.budget
                    ? "border-rose-500 bg-rose-50/20"
                    : "border-slate-200 dark:border-slate-700 focus-visible:border-emerald-500"
                )}
              />
            </div>
            {fieldErrors.budget && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldErrors.budget}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={budgetMinId} className="block text-xs font-bold text-slate-600 mb-1">
                Min (₦)
              </label>
              <input
                id={budgetMinId}
                type="text"
                inputMode="numeric"
                value={budgetMin}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "");
                  setBudgetMin(val);
                  clearFieldError("budgetMin");
                }}
                className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-bold"
              />
            </div>
            <div>
              <label htmlFor={budgetMaxId} className="block text-xs font-bold text-slate-600 mb-1">
                Max (₦)
              </label>
              <input
                id={budgetMaxId}
                type="text"
                inputMode="numeric"
                value={budgetMax}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "");
                  setBudgetMax(val);
                  clearFieldError("budgetMax");
                }}
                className="w-full min-h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-4 text-xs sm:text-sm font-bold"
              />
            </div>
          </div>
        )}
      </fieldset>

      {/* ── 9. SUBMIT BUTTON ── */}
      <button
        type="submit"
        disabled={isPending || isProcessingMedia}
        className="w-full min-h-12 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 py-3.5 px-6 text-xs sm:text-sm font-bold uppercase tracking-wider text-white shadow-sm transition-all cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {directTasker ? "Assigning Task to Tasker..." : "Publishing Task..."}
            </span>
          </>
        ) : directTasker ? (
          <>
            <RotateCcw className="w-4 h-4" />
            <span>Confirm & Book {directTasker.name.split(" ")[0]} Directly</span>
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