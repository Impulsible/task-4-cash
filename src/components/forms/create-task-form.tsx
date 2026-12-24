"use client";

import * as React from "react";
import { createTaskAction } from "@/actions/task.actions";
import {
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Camera,
  Video,
  X,
  Play,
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
  url: string; // Permanent Data URL or Cloud URL
  type: "image" | "video";
  file?: File;
  name: string;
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

function getTemplateDefaults(template?: string) {
  if (template === "ac") {
    return {
      title: "Fix 1.5HP Split AC Not Cooling in Lekki",
      description:
        "My Panasonic 1.5HP split unit in the master bedroom blows warm air. Needs diagnosis, gas top-up, and coil wash.",
    };
  }
  if (template === "generator") {
    return {
      title: "Service 5kVA Mikano/Sumec Firman Generator",
      description:
        "Routine monthly servicing: change engine oil, replace spark plug, and clean carburetor.",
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

/**
 * Compresses an image client-side to max 1280px and quality 0.8
 * Converts 10MB phone camera photos to ~100KB permanent Base64 Data URLs
 */
async function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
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
        // High quality JPEG compression for small database storage footprint
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.78);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error("Failed to load image for processing"));
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
  });
}

/**
 * Processes a short video file (validates size limit of 15MB)
 */
async function processVideoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Video exceeds maximum limit of 15MB. Please upload a shorter clip."));
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read video file"));
  });
}

export function CreateTaskForm({ categories, initialTemplate }: CreateTaskFormProps) {
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = React.useState(false);

  // Form State
  const [title, setTitle] = React.useState(() => getTemplateDefaults(initialTemplate).title);
  const [description, setDescription] = React.useState(() => getTemplateDefaults(initialTemplate).description);
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id || "");
  const [locationType, setLocationType] = React.useState<"on_site" | "remote">("on_site");
  const [lga, setLga] = React.useState("Ikeja (Mainland Capital)");
  const [address, setAddress] = React.useState("");
  const [budgetType, setBudgetType] = React.useState<"fixed" | "range">("fixed");
  const [budget, setBudget] = React.useState<number>(10000);
  const [budgetMin, setBudgetMin] = React.useState<number>(8000);
  const [budgetMax, setBudgetMax] = React.useState<number>(15000);

  // Media (Photos and Videos of fault)
  const [mediaItems, setMediaItems] = React.useState<MediaItem[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Handle local file selection / camera capture
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setIsProcessingMedia(true);

    try {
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
            url, // Real, permanent Base64 Data URL
            type: (isVideo ? "video" : "image") as "image" | "video",
            file,
            name: file.name,
          };
        })
      );

      setMediaItems((prev) => [...prev, ...processed].slice(0, 5));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to process media file.";
      setError(msg);
    } finally {
      setIsProcessingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveMedia = (index: number) => {
    setMediaItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData();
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

    // 1. Send permanent Base64 data URLs (accessible everywhere by everyone)
    const mediaUrls = mediaItems.map((m) => m.url);
    formData.append("mediaUrls", JSON.stringify(mediaUrls));

    // 2. Also append raw File objects in case your server action uploads to S3/Cloudinary
    mediaItems.forEach((m) => {
      if (m.file) {
        formData.append("files", m.file);
      }
    });

    startTransition(async () => {
      try {
        const result = await createTaskAction(formData);

        if (!result.success) {
          setError(result.error || "Failed to post task.");
          return;
        }

        setSuccess("Task published with photos! Redirecting to marketplace...");
        const dest = result.redirectTo || (result.taskId ? `/tasks/${result.taskId}` : "/dashboard");
        window.location.href = dest;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "An unexpected error occurred.";
        setError(message);
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-full min-w-0 rounded-3xl border border-slate-200/90 dark:border-navy-800 bg-white dark:bg-navy-900 p-4 sm:p-8 shadow-xs space-y-7"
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
            What do you need done in Lagos? <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            minLength={10}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Repair 1.5HP Inverter AC & gas refill in Victoria Island"
            className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-4 text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white mb-1.5">
            Service Category <span className="text-rose-500">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-4 text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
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
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the issue, brand, symptoms, floor level, materials you have, or any specific requirements..."
          className="w-full rounded-2xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 p-4 text-sm font-medium text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden leading-relaxed"
        />
      </div>

      {/* 3. Photo & Video Upload (Client-compressed & Persistent) */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white">
              Add Photos or Short Video of Fault <span className="text-slate-400 font-normal normal-case">(Recommended)</span>
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tasks with photos receive 3x more quotes from verified artisans.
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
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-emerald-500/60 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60 transition-colors active:scale-95 disabled:opacity-50"
          >
            {isProcessingMedia ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <Camera className="w-4 h-4 text-emerald-600" />
            )}
            <span>{isProcessingMedia ? "Processing..." : "Take Photo / Add Image"}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={mediaItems.length >= 5 || isProcessingMedia}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-navy-700 bg-slate-50 dark:bg-navy-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-colors active:scale-95 disabled:opacity-50"
          >
            <Video className="w-4 h-4 text-slate-500" />
            <span>Record Video Clip</span>
          </button>
        </div>

        {/* Media Previews (Zero horizontal overflow grid) */}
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

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => handleRemoveMedia(idx)}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-navy-950/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm"
                  aria-label="Remove item"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Location */}
      <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-navy-800 min-w-0">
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
                Lagos Area / LGA
              </label>
              <select
                value={lga}
                onChange={(e) => setLga(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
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
                Landmark / Area Description
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Near Chevron Tollgate, Lekki"
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-xs sm:text-sm font-semibold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>
        )}
      </div>

      {/* 5. Budget */}
      <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-navy-800 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-black uppercase tracking-wider text-navy-950 dark:text-white truncate">
            Estimated Budget (₦ Naira)
          </label>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-navy-800 p-0.5 text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setBudgetType("fixed")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                budgetType === "fixed" ? "bg-white text-navy-950 shadow-xs dark:bg-navy-700 dark:text-white" : "text-slate-500"
              )}
            >
              Fixed Price
            </button>
            <button
              type="button"
              onClick={() => setBudgetType("range")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                budgetType === "range" ? "bg-white text-navy-950 shadow-xs dark:bg-navy-700 dark:text-white" : "text-slate-500"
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
                className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 pl-9 pr-4 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Taskers can counter-offer with their quotes</p>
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
                className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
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
                className="w-full h-12 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-800 px-3 text-sm font-bold text-navy-950 dark:text-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>
        )}
      </div>

      {/* Escrow Guarantee Banner */}
      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 flex items-center gap-3 min-w-0">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
        <p className="text-xs text-emerald-950 dark:text-emerald-200 font-medium min-w-0">
          <strong className="font-bold">100% Platform Protected:</strong> Money is held in Escrow. Your payment is released only after you inspect and sign off on the work.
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
            <span>Publishing to Lagos Artisans...</span>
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