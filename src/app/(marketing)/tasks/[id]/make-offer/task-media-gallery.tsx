"use client";

import { useState, useEffect, useCallback } from "react";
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
  mediaUrls: string[];
}

function isVideoUrl(url: string): boolean {
  if (!url) return false;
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

  const mediaList = mediaUrls.map((url) => ({
    url,
    isVideo: isVideoUrl(url),
  }));

  const handleClose = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  const handlePrev = useCallback(() => {
    setSelectedIndex((prev) =>
      prev !== null && prev > 0 ? prev - 1 : mediaList.length - 1,
    );
  }, [mediaList.length]);

  const handleNext = useCallback(() => {
    setSelectedIndex((prev) =>
      prev !== null && prev < mediaList.length - 1 ? prev + 1 : 0,
    );
  }, [mediaList.length]);

  // Handle keyboard events (ESC to close, Left/Right arrows to cycle)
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
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Task Media ({mediaList.length})
        </span>
        <span className="text-[10px] font-medium text-slate-400">
          Click any media to expand
        </span>
      </div>

      {/* Grid Thumbnail Strip */}
      <div
        className={`grid gap-2 ${
          mediaList.length === 1
            ? "grid-cols-1"
            : mediaList.length === 2
              ? "grid-cols-2"
              : "grid-cols-3 sm:grid-cols-4"
        }`}
      >
        {mediaList.slice(0, 4).map((item, idx) => {
          const isExtra = idx === 3 && mediaList.length > 4;
          const extraCount = mediaList.length - 4;

          return (
            <button
              key={item.url + idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className="group relative aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 shadow-2xs transition-all hover:border-emerald-500 hover:shadow-md dark:border-navy-700 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            >
              {item.isVideo ? (
                <div className="flex h-full w-full items-center justify-center bg-slate-950">
                  <video
                    src={item.url}
                    className="h-full w-full object-cover opacity-75"
                    preload="metadata"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition-colors group-hover:bg-black/20">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600/90 text-white shadow-sm">
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </div>
                  </div>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={`Attachment ${idx + 1}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              )}

              {/* Hover Zoom Icon */}
              <div className="absolute top-1.5 right-1.5 rounded-md bg-black/60 p-1 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3 w-3" />
              </div>

              {/* Overflow Badge if > 4 items */}
              {isExtra && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 font-bold text-xs text-white backdrop-blur-xs">
                  +{extraCount + 1} more
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Lightbox Modal Dialog */}
      {selectedIndex !== null && activeMedia && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 sm:p-6 backdrop-blur-md animate-in fade-in duration-200"
          onClick={handleClose}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Toolbar */}
            <div className="mb-3 flex w-full items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-xs font-semibold backdrop-blur-xs">
                  {activeMedia.isVideo ? (
                    <Film className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  <span>
                    Attachment {selectedIndex + 1} of {mediaList.length}
                  </span>
                </span>

                <a
                  href={activeMedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium text-slate-300 hover:bg-white/20 hover:text-white cursor-pointer transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Open Original</span>
                </a>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/25 cursor-pointer transition-colors focus:outline-hidden"
                aria-label="Close Preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Media Display Area */}
            <div className="relative flex max-h-[75vh] w-full items-center justify-center overflow-hidden rounded-xl bg-black/60">
              {activeMedia.isVideo ? (
                <video
                  src={activeMedia.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[75vh] max-w-full rounded-xl object-contain shadow-2xl"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeMedia.url}
                  alt={`Task attachment expanded ${selectedIndex + 1}`}
                  className="max-h-[75vh] max-w-full rounded-xl object-contain shadow-2xl select-none"
                />
              )}

              {/* Prev / Next Chevrons */}
              {mediaList.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 hover:text-emerald-400 backdrop-blur-xs transition-colors cursor-pointer"
                    aria-label="Previous Media"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 hover:text-emerald-400 backdrop-blur-xs transition-colors cursor-pointer"
                    aria-label="Next Media"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Thumbnail Strip */}
            {mediaList.length > 1 && (
              <div className="mt-3 flex max-w-full items-center gap-2 overflow-x-auto py-1 px-2">
                {mediaList.map((item, idx) => (
                  <button
                    key={item.url + idx}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-all cursor-pointer ${
                      selectedIndex === idx
                        ? "border-emerald-500 scale-105"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    {item.isVideo ? (
                      <div className="flex h-full w-full items-center justify-center bg-slate-900">
                        <Play className="h-3.5 w-3.5 fill-current text-white" />
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt={`Thumb ${idx + 1}`}
                        className="h-full w-full object-cover"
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
