"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Play,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  ImageIcon,
} from "lucide-react";

interface TaskMediaGalleryProps {
  mediaUrls?: unknown;
}

/**
 * Universal media cleaner that sanitizes quotes, escapes, and missing protocols
 */
function cleanSingleUrl(str: string): string {
  if (!str || typeof str !== "string") return "";
  let s = str.trim();

  // 1. Unescape backslashes (e.g. \/ or \")
  s = s.replace(/\\(["'\/\\])/g, "$1").trim();

  // 2. Strip surrounding single or double quotes
  s = s.replace(/^["']+(.*?)["']+$/, "$1").trim();

  if (
    !s ||
    s === "null" ||
    s === "undefined" ||
    s === "{}" ||
    s === "[]" ||
    s === '""' ||
    s === "''"
  ) {
    return "";
  }

  // 3. Fix protocol-relative URLs
  if (s.startsWith("//")) {
    s = "https:" + s;
  }
  // 4. Auto-prefix known cloud hosts missing https://
  else if (
    !s.startsWith("http://") &&
    !s.startsWith("https://") &&
    !s.startsWith("/") &&
    !s.startsWith("data:") &&
    !s.startsWith("blob:")
  ) {
    if (
      s.startsWith("res.cloudinary.com") ||
      s.startsWith("cloudinary.com") ||
      s.includes(".amazonaws.com") ||
      s.startsWith("images.unsplash.com") ||
      s.startsWith("utfs.io") ||
      s.includes(".supabase.co") ||
      s.includes(".storage.googleapis.com")
    ) {
      s = "https://" + s;
    }
  }

  return s;
}

/**
 * Universal media parser that safely unpacks:
 * - PostgreSQL array strings: '{"url1","url2"}' or '{url1,url2}'
 * - Stringified JSON arrays & objects: '["url1"]' or '{"url":"https://..."}'
 * - JS Arrays of strings or objects: [{ url: "..." }, { fileUrl: "..." }]
 * - Base64 data URLs: 'data:image/jpeg;base64,...'
 * - Comma-separated strings
 */
export function parseMediaUrls(media: unknown): string[] {
  if (media === null || media === undefined) return [];

  // 1. If it's an Array
  if (Array.isArray(media)) {
    const flattened: string[] = [];
    for (const item of media) {
      if (!item) continue;
      const parsed = parseMediaUrls(item);
      flattened.push(...parsed);
    }
    return Array.from(new Set(flattened.filter(Boolean)));
  }

  // 2. If it's an Object (non-null, non-array)
  if (typeof media === "object") {
    const obj = media as Record<string, unknown>;
    const extracted =
      (typeof obj.url === "string" ? obj.url : "") ||
      (typeof obj.secure_url === "string" ? obj.secure_url : "") ||
      (typeof obj.secureUrl === "string" ? obj.secureUrl : "") ||
      (typeof obj.src === "string" ? obj.src : "") ||
      (typeof obj.fileUrl === "string" ? obj.fileUrl : "") ||
      (typeof obj.downloadUrl === "string" ? obj.downloadUrl : "") ||
      (typeof obj.imageUrl === "string" ? obj.imageUrl : "") ||
      (typeof obj.image_url === "string" ? obj.image_url : "") ||
      (typeof obj.mediaUrl === "string" ? obj.mediaUrl : "") ||
      (typeof obj.media_url === "string" ? obj.media_url : "") ||
      (typeof obj.location === "string" ? obj.location : "") ||
      (typeof obj.link === "string" ? obj.link : "") ||
      (typeof obj.path === "string" ? obj.path : "") ||
      "";

    if (extracted) {
      const cleaned = cleanSingleUrl(extracted);
      return cleaned ? [cleaned] : [];
    }

    // Check if the object contains array properties
    for (const key of ["urls", "images", "media", "files", "attachments"]) {
      if (Array.isArray(obj[key])) {
        return parseMediaUrls(obj[key]);
      }
    }

    return [];
  }

  // 3. If it's a String
  if (typeof media === "string") {
    const trimmed = media.trim();
    if (
      !trimmed ||
      trimmed === "null" ||
      trimmed === "undefined" ||
      trimmed === "{}" ||
      trimmed === "[]"
    ) {
      return [];
    }

    // Try standard JSON.parse FIRST for JSON arrays and JSON objects
    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsedJson = JSON.parse(trimmed);
        if (typeof parsedJson === "object" && parsedJson !== null) {
          const parsed = parseMediaUrls(parsedJson);
          if (parsed.length > 0) return parsed;
        }
      } catch {
        // Not standard JSON, proceed to PostgreSQL bracket parsing below
      }
    }

    // PostgreSQL Array string: '{"url1", "url2"}' or '{url1,url2}'
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      const inner = trimmed.slice(1, -1).trim();
      if (!inner) return [];

      const items: string[] = [];
      let current = "";
      let inQuotes = false;
      let escaped = false;

      for (let i = 0; i < inner.length; i++) {
        const char = inner[i];
        if (escaped) {
          current += char;
          escaped = false;
          continue;
        }
        if (char === "\\") {
          escaped = true;
          continue;
        }
        if (char === '"') {
          inQuotes = !inQuotes;
          continue;
        }
        if (char === "," && !inQuotes) {
          if (current.trim()) items.push(current.trim());
          current = "";
          continue;
        }
        current += char;
      }
      if (current.trim()) items.push(current.trim());

      const results: string[] = [];
      for (const item of items) {
        const parsedSub = parseMediaUrls(item);
        if (parsedSub.length > 0) {
          results.push(...parsedSub);
        } else {
          const cleaned = cleanSingleUrl(item);
          if (cleaned) results.push(cleaned);
        }
      }
      return results;
    }

    // Base64 Data URL
    if (trimmed.startsWith("data:image/") || trimmed.startsWith("data:video/")) {
      if (trimmed.includes(",data:")) {
        return trimmed
          .split(/,(?=data:)/g)
          .map(cleanSingleUrl)
          .filter(Boolean);
      }
      return [trimmed];
    }

    // Comma-separated list of URLs
    if (
      trimmed.includes(",") &&
      (trimmed.includes("http://") ||
        trimmed.includes("https://") ||
        trimmed.startsWith("/"))
    ) {
      return trimmed.split(",").map(cleanSingleUrl).filter(Boolean);
    }

    // Single standalone URL
    const cleaned = cleanSingleUrl(trimmed);
    return cleaned ? [cleaned] : [];
  }

  return [];
}

function isVideoUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("data:video/")) return true;
  const cleanUrl = url.split("?")[0].toLowerCase();
  return (
    cleanUrl.endsWith(".mp4") ||
    cleanUrl.endsWith(".webm") ||
    cleanUrl.endsWith(".ogg") ||
    cleanUrl.endsWith(".mov") ||
    cleanUrl.endsWith(".m4v") ||
    cleanUrl.endsWith(".avi") ||
    cleanUrl.endsWith(".mkv") ||
    url.includes("/video/upload/") ||
    url.includes("youtube.com") ||
    url.includes("youtu.be") ||
    url.includes("vimeo.com")
  );
}

export function TaskMediaGallery({ mediaUrls }: TaskMediaGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(new Set());

  // Automatically parse all formats safely
  const parsedUrls = useMemo(() => {
    return parseMediaUrls(mediaUrls);
  }, [mediaUrls]);

  const mediaList = useMemo(() => {
    return parsedUrls
      .filter((url) => !failedUrls.has(url))
      .map((url) => ({
        url,
        isVideo: isVideoUrl(url),
      }));
  }, [parsedUrls, failedUrls]);

  const handleClose = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  const handlePrev = useCallback(() => {
    setSelectedIndex((prev) =>
      prev !== null && prev > 0 ? prev - 1 : mediaList.length - 1
    );
  }, [mediaList.length]);

  const handleNext = useCallback(() => {
    setSelectedIndex((prev) =>
      prev !== null && prev < mediaList.length - 1 ? prev + 1 : 0
    );
  }, [mediaList.length]);

  const handleImageError = (url: string) => {
    setFailedUrls((prev) => new Set(prev).add(url));
  };

  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedIndex, handleClose, handlePrev, handleNext]);

  if (mediaList.length === 0) {
    return null;
  }

  const activeMedia = selectedIndex !== null ? mediaList[selectedIndex] : null;

  return (
    <div className="mt-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Attached Media ({mediaList.length})
        </span>
        <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
          Click image or video to expand
        </span>
      </div>

      {/* Grid Thumbnail Strip */}
      <div
        className={`grid gap-3 ${
          mediaList.length === 1
            ? "grid-cols-1 sm:grid-cols-2"
            : mediaList.length === 2
            ? "grid-cols-2"
            : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
        }`}
      >
        {mediaList.map((item, idx) => (
          <button
            key={item.url + idx}
            type="button"
            onClick={() => setSelectedIndex(idx)}
            className="group relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200/90 bg-slate-900 shadow-sm transition-all hover:border-emerald-500 hover:shadow-md dark:border-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {item.isVideo ? (
              <div className="flex h-full w-full items-center justify-center bg-slate-950">
                <video
                  src={item.url}
                  className="h-full w-full object-cover opacity-75"
                  preload="metadata"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition-colors group-hover:bg-black/20">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </div>
                </div>
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.url}
                alt={`Attachment ${idx + 1}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
                onError={() => handleImageError(item.url)}
              />
            )}

            {/* Hover Expand Badge */}
            <div className="absolute top-2 right-2 rounded-md bg-black/60 p-1.5 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal Dialog */}
      {selectedIndex !== null && activeMedia && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 sm:p-6 backdrop-blur-md animate-in fade-in duration-200"
          onClick={handleClose}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Toolbar */}
            <div className="mb-3 flex w-full items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
                  {activeMedia.isVideo ? (
                    <Film className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  <span>
                    Item {selectedIndex + 1} of {mediaList.length}
                  </span>
                </span>

                <a
                  href={activeMedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/20 hover:text-white cursor-pointer transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Open Full Resolution</span>
                </a>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/25 cursor-pointer transition-colors focus:outline-none"
                aria-label="Close Preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Media Content Display */}
            <div className="relative flex max-h-[75vh] w-full items-center justify-center overflow-hidden rounded-2xl bg-black/60 shadow-2xl">
              {activeMedia.isVideo ? (
                <video
                  src={activeMedia.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[75vh] max-w-full rounded-2xl object-contain"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activeMedia.url}
                  alt={`Expanded attachment ${selectedIndex + 1}`}
                  className="max-h-[75vh] max-w-full rounded-2xl object-contain select-none"
                  onError={() => handleImageError(activeMedia.url)}
                />
              )}

              {/* Prev / Next Navigation Buttons */}
              {mediaList.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 hover:text-emerald-400 backdrop-blur-sm transition-colors cursor-pointer"
                    aria-label="Previous Media"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 hover:text-emerald-400 backdrop-blur-sm transition-colors cursor-pointer"
                    aria-label="Next Media"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Carousel Thumbnail Strip */}
            {mediaList.length > 1 && (
              <div className="mt-3.5 flex max-w-full items-center gap-2 overflow-x-auto py-1 px-2">
                {mediaList.map((item, idx) => (
                  <button
                    key={item.url + idx}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      selectedIndex === idx
                        ? "border-emerald-500 scale-105"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    {item.isVideo ? (
                      <div className="flex h-full w-full items-center justify-center bg-slate-900">
                        <Play className="h-4 w-4 fill-current text-white" />
                      </div>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.url}
                        alt={`Thumb ${idx + 1}`}
                        className="h-full w-full object-cover"
                        onError={() => handleImageError(item.url)}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}