"use client";

import React, { useState, useEffect, useCallback } from "react";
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
      prev !== null && prev > 0 ? prev - 1 : mediaList.length - 1
    );
  }, [mediaList.length]);

  const handleNext = useCallback(() => {
    setSelectedIndex((prev) =>
      prev !== null && prev < mediaList.length - 1 ? prev + 1 : 0
    );
  }, [mediaList.length]);

  // Keyboard navigation listener (ESC to close, ArrowLeft / ArrowRight to cycle)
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
    <div className="space-y-2.5">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Task Media ({mediaList.length})
        </span>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Click any thumbnail to expand
        </span>
      </div>

      {/* Grid Thumbnail Strip */}
      <div
        className={`grid gap-2.5 ${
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
              className="group relative aspect-video w-full min-h-11 overflow-hidden rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-900 shadow-2xs transition-all hover:border-emerald-500 hover:shadow-md cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-navy-900"
              aria-label={`Open attachment ${idx + 1}`}
            >
              {item.isVideo ? (
                <div className="flex h-full w-full items-center justify-center bg-slate-950">
                  <video
                    src={item.url}
                    className="h-full w-full object-cover opacity-75"
                    preload="metadata"
                    playsInline
                    muted
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition-colors group-hover:bg-black/20">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                      <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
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
              <div className="absolute top-2 right-2 rounded-lg bg-black/60 p-1.5 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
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
          aria-label="Media Preview Dialog"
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
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
                  {activeMedia.isVideo ? (
                    <Film className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  )}
                  <span>
                    Attachment {selectedIndex + 1} of {mediaList.length}
                  </span>
                </span>

                <a
                  href={activeMedia.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/20 hover:text-white cursor-pointer transition-colors focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Original</span>
                </a>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25 cursor-pointer transition-colors focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                aria-label="Close Preview"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Media Display Area */}
            <div className="relative flex max-h-[75vh] w-full items-center justify-center overflow-hidden rounded-2xl bg-black/60">
              {activeMedia.isVideo ? (
                <video
                  src={activeMedia.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeMedia.url}
                  alt={`Task attachment expanded ${selectedIndex + 1}`}
                  className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl select-none"
                />
              )}

              {/* Prev / Next Chevrons (44px min touch target) */}
              {mediaList.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 hover:text-emerald-400 backdrop-blur-sm transition-colors cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    aria-label="Previous Media"
                  >
                    <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 hover:text-emerald-400 backdrop-blur-sm transition-colors cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    aria-label="Next Media"
                  >
                    <ChevronRight className="h-6 w-6" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Thumbnail Strip */}
            {mediaList.length > 1 && (
              <div className="mt-3.5 flex max-w-full items-center gap-2 overflow-x-auto py-1 px-2 scrollbar-none">
                {mediaList.map((item, idx) => (
                  <button
                    key={item.url + idx}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`relative h-12 w-16 shrink-0 min-h-11 overflow-hidden rounded-lg border-2 transition-all cursor-pointer focus:outline-hidden ${
                      selectedIndex === idx
                        ? "border-emerald-500 scale-105"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                    aria-label={`Jump to media ${idx + 1}`}
                  >
                    {item.isVideo ? (
                      <div className="flex h-full w-full items-center justify-center bg-slate-900">
                        <Play className="h-3.5 w-3.5 fill-current text-white" aria-hidden="true" />
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt={`Thumbnail preview ${idx + 1}`}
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