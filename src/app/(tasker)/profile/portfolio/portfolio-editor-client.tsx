// src/app/(tasker)/profile/portfolio/portfolio-editor-client.tsx
"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  FolderGit2,
  Plus,
  Trash2,
  Edit3,
  ImageIcon,
  Video,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Calendar,
  Tag,
  Sparkles,
  ExternalLink,
  PlayCircle,
  UploadCloud,
  Link2,
  FileCheck,
  RefreshCw,
} from "lucide-react";
import {
  updatePortfolioAction,
  type PortfolioMediaType,
} from "@/modules/profile/actions";
import type { PortfolioItem } from "./page";

interface PortfolioEditorClientProps {
  userId: string;
  initialPortfolio: PortfolioItem[];
}

const COMMON_CATEGORIES = [
  "Plumbing",
  "Electrical & Solar",
  "Carpentry & Furniture",
  "AC & Refrigeration",
  "Painting & Plastering",
  "Tiling & Masonry",
  "Generator Repair",
  "Cleaning & Fumigation",
  "Appliance Repair",
  "Welding & Fabrication",
  "Graphic Design & Tech",
  "Tailoring & Fashion",
  "Other",
] as const;

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Compresses camera uploads in-browser via Canvas to prevent hitting
 * Next.js Server Action 1MB payload limits and to ensure fast loading on mobile networks.
 */
async function compressImageFile(file: File, maxDim = 1600, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Unable to decode image"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Unable to read image file"));
    reader.readAsDataURL(file);
  });
}

export function PortfolioEditorClient({
  initialPortfolio,
}: PortfolioEditorClientProps) {
  const router = useRouter();
  const [portfolio, setPortfolio] = React.useState<PortfolioItem[]>(
    initialPortfolio || []
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal State for Add/Edit
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [uploadTab, setUploadTab] = React.useState<"upload" | "link">("upload");
  const [modalTitle, setModalTitle] = React.useState("");
  const [modalUrl, setModalUrl] = React.useState("");
  const [modalMediaType, setModalMediaType] =
    React.useState<PortfolioMediaType>("image");
  const [modalCategory, setModalCategory] = React.useState<string>(
    COMMON_CATEGORIES[0]
  );
  const [modalDescription, setModalDescription] = React.useState("");
  const [modalCompletedDate, setModalCompletedDate] = React.useState("");
  const [modalError, setModalError] = React.useState<string | null>(null);

  // File Upload State
  const [selectedFileName, setSelectedFileName] = React.useState<string | null>(
    null
  );
  const [isDragging, setIsDragging] = React.useState(false);
  const [isReadingFile, setIsReadingFile] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Delete State
  const [itemToDelete, setItemToDelete] = React.useState<PortfolioItem | null>(
    null
  );

  // Lock body scroll and listen for Escape key when modals are mounted
  React.useEffect(() => {
    const isAnyModalActive = isModalOpen || itemToDelete !== null;
    if (isAnyModalActive) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && !isSaving && !isReadingFile) {
          if (isModalOpen) closeModal();
          if (itemToDelete) setItemToDelete(null);
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isModalOpen, itemToDelete, isSaving, isReadingFile]);

  const resetModalState = () => {
    setEditingId(null);
    setUploadTab("upload");
    setModalTitle("");
    setModalUrl("");
    setModalMediaType("image");
    setModalCategory(COMMON_CATEGORIES[0]);
    setModalDescription("");
    setModalCompletedDate("");
    setSelectedFileName(null);
    setModalError(null);
    setIsReadingFile(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openAddModal = () => {
    resetModalState();
    setIsModalOpen(true);
  };

  const openEditModal = (item: PortfolioItem) => {
    setEditingId(item.id);
    setModalTitle(item.title);
    setModalUrl(item.url);
    setModalMediaType(item.mediaType || "image");
    setModalCategory(item.category || COMMON_CATEGORIES[0]);
    setModalDescription(item.description || "");
    setModalCompletedDate(item.completedDate || "");
    setModalError(null);

    if (item.url?.startsWith("data:")) {
      setUploadTab("upload");
      setSelectedFileName("Uploaded Media Asset");
    } else {
      setUploadTab("link");
      setSelectedFileName(null);
    }

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving || isReadingFile) return;
    setIsModalOpen(false);
    resetModalState();
  };

  const processFile = async (file: File) => {
    setModalError(null);

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setModalError(
        `File size exceeds ${MAX_FILE_SIZE_MB}MB limit. Please upload a smaller file or paste a web link.`
      );
      return;
    }

    setIsReadingFile(true);
    setSelectedFileName(file.name);

    // Detect media type
    let detectedType: PortfolioMediaType = "image";
    if (file.type.startsWith("video/")) {
      detectedType = "video";
    } else if (
      file.type.includes("pdf") ||
      file.type.includes("document") ||
      file.type.includes("word") ||
      file.name.endsWith(".pdf") ||
      file.name.endsWith(".doc") ||
      file.name.endsWith(".docx")
    ) {
      detectedType = "document";
    } else {
      detectedType = "image";
    }
    setModalMediaType(detectedType);

    // Auto-populate title if empty
    if (!modalTitle.trim()) {
      const cleanName = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[-_]/g, " ");
      setModalTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }

    try {
      if (detectedType === "image") {
        const compressedDataUrl = await compressImageFile(file);
        setModalUrl(compressedDataUrl);
      } else {
        // Video / Document fallback
        const reader = new FileReader();
        reader.onload = (event) => {
          setModalUrl(event.target?.result as string);
        };
        reader.onerror = () => {
          setModalError("Failed to read the selected file. Please try again.");
        };
        reader.readAsDataURL(file);
      }
    } catch {
      setModalError("Error processing file. Please select a valid file format.");
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const cleanTitle = modalTitle.trim();
    const cleanUrl = modalUrl.trim();

    if (!cleanTitle) {
      setModalError("Please enter a title for this proof item.");
      return;
    }

    if (!cleanUrl) {
      setModalError(
        uploadTab === "upload"
          ? "Please select or drop a file to upload."
          : "Please provide a valid web link or URL."
      );
      return;
    }

    let updatedList: PortfolioItem[];

    if (editingId) {
      updatedList = portfolio.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title: cleanTitle,
              url: cleanUrl,
              mediaType: modalMediaType,
              category: modalCategory,
              description: modalDescription.trim(),
              completedDate: modalCompletedDate,
            }
          : item
      );
    } else {
      const newItem: PortfolioItem = {
        id: `port-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        url: cleanUrl,
        mediaType: modalMediaType,
        category: modalCategory,
        description: modalDescription.trim(),
        completedDate: modalCompletedDate,
      };
      updatedList = [newItem, ...portfolio];
    }

    setIsSaving(true);

    try {
      const res = await updatePortfolioAction(updatedList);

      if (!res.success) {
        setModalError(
          res.error || "Failed to update portfolio. Please try again."
        );
      } else {
        setPortfolio(updatedList);
        setMessage({
          type: "success",
          text: editingId
            ? "Proof item updated successfully."
            : "Proof item added to your portfolio.",
        });
        closeModal();
        router.refresh();
      }
    } catch {
      setModalError("Network error. Could not reach server. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsSaving(true);
    setMessage(null);

    const updatedList = portfolio.filter((item) => item.id !== itemToDelete.id);

    try {
      const res = await updatePortfolioAction(updatedList);

      if (!res.success) {
        setMessage({
          type: "error",
          text: res.error || "Failed to delete portfolio proof item.",
        });
      } else {
        setPortfolio(updatedList);
        setItemToDelete(null);
        setMessage({
          type: "success",
          text: "Item removed from your portfolio.",
        });
        router.refresh();
      }
    } catch {
      setMessage({
        type: "error",
        text: "Network error occurred while deleting. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-6 dark:border-navy-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Portfolio &amp; Work Proof
            </h1>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-navy-800 dark:text-slate-300">
              {portfolio.length} {portfolio.length === 1 ? "proof item" : "proof items"}
            </span>
          </div>
          <p className="max-w-2xl text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Showcase finished jobs through photos, video walkthroughs, and project schematics.
            Verified proof increases direct Lagos customer hires by up to 4x.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Work Proof</span>
        </button>
      </header>

      {/* ── ALERT NOTIFICATIONS ── */}
      {message && (
        <aside
          aria-live="polite"
          className={`flex items-start gap-3 rounded-2xl p-4 text-xs font-medium border ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" aria-hidden="true" />
          )}
          <span className="flex-1 leading-relaxed">{message.text}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Dismiss message"
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-slate-400 hover:text-slate-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:text-slate-200 -my-2.5 -mr-2.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </aside>
      )}

      {/* ── GRID OR EMPTY STATE ── */}
      {portfolio.length === 0 ? (
        <section
          aria-label="Empty portfolio"
          className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white p-8 sm:p-12 text-center shadow-xs dark:border-navy-800 dark:bg-navy-900"
        >
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 mb-4"
            aria-hidden="true"
          >
            <FolderGit2 className="h-7 w-7" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            No Proof Items Added Yet
          </h2>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Showcase completed Lagos jobs with before/after photos, recorded video walkthroughs,
            or PDF installation plans.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Your First Proof Item</span>
          </button>
        </section>
      ) : (
        <section aria-label="Portfolio items grid" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {portfolio.map((item) => (
            <article
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md dark:border-navy-800 dark:bg-navy-900"
            >
              {/* Media Container */}
              <div className="relative aspect-4/3 w-full bg-slate-100 dark:bg-navy-950 overflow-hidden flex items-center justify-center">
                {/* 1. Video Card */}
                {item.mediaType === "video" ? (
                  <div className="flex flex-col items-center justify-center gap-2 p-4 text-center bg-slate-900 text-white w-full h-full relative">
                    <PlayCircle className="h-12 w-12 text-emerald-400 transition-transform group-hover:scale-110" aria-hidden="true" />
                    <span className="text-xs font-bold">Video Walkthrough</span>
                    {item.url.startsWith("http") && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0"
                        aria-label={`Watch video for ${item.title} in new tab`}
                      />
                    )}
                  </div>
                ) : item.mediaType === "document" ? (
                  /* 2. Document Card */
                  <div className="flex flex-col items-center justify-center gap-2 p-4 text-center bg-slate-50 dark:bg-navy-950 w-full h-full border-b border-slate-100 dark:border-navy-800">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
                      aria-hidden="true"
                    >
                      <FileText className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1 px-4">
                      {item.title}
                    </span>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        <span>Open Document</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ) : /* 3. Photo Card */
                item.url ? (
                  <Image
                    src={item.url}
                    alt={item.title}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <ImageIcon className="h-10 w-10 text-slate-400" aria-hidden="true" />
                )}

                {/* Overlaid Category & Media Pills */}
                <div className="absolute left-3 top-3 flex items-center gap-1.5 z-10 pointer-events-none">
                  {item.category && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      <span>{item.category}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-xs backdrop-blur-sm dark:bg-navy-900/95 dark:text-slate-200">
                    {item.mediaType === "video" && (
                      <Video className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    )}
                    {item.mediaType === "document" && (
                      <FileText className="h-3 w-3 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    )}
                    {(!item.mediaType || item.mediaType === "image") && (
                      <ImageIcon className="h-3 w-3 text-purple-600 dark:text-purple-400" aria-hidden="true" />
                    )}
                    <span className="capitalize">{item.mediaType || "Photo"}</span>
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900 line-clamp-1 dark:text-white">
                    {item.title}
                  </h3>
                  {item.description ? (
                    <p className="text-xs text-slate-600 line-clamp-2 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  ) : (
                    <p className="text-xs italic text-slate-400">
                      No description provided
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-navy-800">
                  {item.completedDate ? (
                    <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.completedDate}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">
                      Completed Work
                    </span>
                  )}

                  {/* Accessible Touch Actions (min-h-11, min-w-11) */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.title}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:border-emerald-500 hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-700 dark:text-slate-300 dark:hover:border-emerald-500"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemToDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 text-rose-600 transition-colors hover:border-rose-500 hover:bg-rose-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-navy-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* ── PRO-TIP BANNER ── */}
      <aside
        aria-label="Portfolio optimization tip"
        className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-xs text-emerald-950 dark:border-emerald-950/60 dark:bg-emerald-950/20 dark:text-emerald-200"
      >
        <Sparkles className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Pro-tip for Nigerian Taskers</p>
          <p className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
            Clients pay higher escrow deposits when they see clear photos, running generator/inverter video
            proof, or architectural blueprints. Ensure items reflect your highest quality work.
          </p>
        </div>
      </aside>

      {/* ── ADD / EDIT PROOF MODAL ── */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-navy-800 dark:bg-navy-900 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-navy-800">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                  aria-hidden="true"
                >
                  <FolderGit2 className="h-4 w-4" />
                </div>
                <h2 id="portfolio-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                  {editingId ? "Edit Work Proof" : "Add Work Proof"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={isSaving || isReadingFile}
                aria-label="Close dialog"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:bg-navy-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="mt-4 space-y-4">
              {modalError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Source Switcher: Upload File vs Web Link */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Upload Method
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl dark:bg-navy-950">
                  <button
                    type="button"
                    onClick={() => setUploadTab("upload")}
                    aria-pressed={uploadTab === "upload"}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      uploadTab === "upload"
                        ? "bg-white text-emerald-700 shadow-xs dark:bg-navy-900 dark:text-emerald-400"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                    <span>Upload Media File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUploadTab("link")}
                    aria-pressed={uploadTab === "link"}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      uploadTab === "link"
                        ? "bg-white text-emerald-700 shadow-xs dark:bg-navy-900 dark:text-emerald-400"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    <span>Paste Web Link</span>
                  </button>
                </div>
              </div>

              {/* Upload Dropzone */}
              {uploadTab === "upload" ? (
                <div className="space-y-2">
                  <label
                    htmlFor="portfolio-file-input"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    File Attachment (Images, MP4, PDFs) <span className="text-rose-500">*</span>
                  </label>

                  <input
                    id="portfolio-file-input"
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm,application/pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {modalUrl && selectedFileName ? (
                    <div className="flex items-center justify-between p-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300"
                          aria-hidden="true"
                        >
                          {modalMediaType === "video" && <Video className="h-5 w-5" />}
                          {modalMediaType === "document" && <FileCheck className="h-5 w-5" />}
                          {modalMediaType === "image" && <ImageIcon className="h-5 w-5" />}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {selectedFileName}
                          </p>
                          <span className="text-xs text-emerald-700 dark:text-emerald-400 capitalize">
                            {modalMediaType} ready to save
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSaving || isReadingFile}
                        className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 px-3 py-2 rounded-lg"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Change</span>
                      </button>
                    </div>
                  ) : (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                        isDragging
                          ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30"
                          : "border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-slate-50/80 dark:border-navy-700 dark:bg-navy-950/40"
                      }`}
                    >
                      {isReadingFile ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" aria-hidden="true" />
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            Compressing and reading file...
                          </span>
                        </div>
                      ) : (
                        <>
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-xs text-emerald-600 dark:bg-navy-900 dark:text-emerald-400 mb-2"
                            aria-hidden="true"
                          >
                            <UploadCloud className="h-6 w-6" />
                          </div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Click or drag file here
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Photos (PNG, JPEG), Walkthroughs (MP4), or Documents up to {MAX_FILE_SIZE_MB}MB
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* Web Link Input & Media Type Selector */
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Proof Type
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setModalMediaType("image")}
                        aria-pressed={modalMediaType === "image"}
                        className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          modalMediaType === "image"
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:text-slate-400"
                        }`}
                      >
                        <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        <span>Photo</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalMediaType("video")}
                        aria-pressed={modalMediaType === "video"}
                        className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          modalMediaType === "video"
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:text-slate-400"
                        }`}
                      >
                        <Video className="h-4 w-4" aria-hidden="true" />
                        <span>Video</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalMediaType("document")}
                        aria-pressed={modalMediaType === "document"}
                        className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-bold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                          modalMediaType === "document"
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-navy-700 dark:text-slate-400"
                        }`}
                      >
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        <span>Doc / PDF</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="project-image-url"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      {modalMediaType === "video" && "Video URL (YouTube, Vimeo, MP4 link)"}
                      {modalMediaType === "document" && "Document / PDF File URL (Cloud Drive link)"}
                      {modalMediaType === "image" && "Photo Web URL (Hosted Image link)"}
                      <span className="text-rose-500"> *</span>
                    </label>
                    <input
                      id="project-image-url"
                      type="url"
                      value={modalUrl.startsWith("data:") ? "" : modalUrl}
                      onChange={(e) => setModalUrl(e.target.value)}
                      placeholder={
                        modalMediaType === "video"
                          ? "https://youtube.com/watch?v=... or .mp4 link"
                          : modalMediaType === "document"
                            ? "https://drive.google.com/... or project-spec.pdf"
                            : "https://images.unsplash.com/... or hosted image"
                      }
                      disabled={isSaving}
                      className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Title */}
              <div className="space-y-1.5">
                <label
                  htmlFor="project-title"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Project Title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="project-title"
                  type="text"
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  placeholder="e.g. 5KVA Inverter Solar Setup or 3-Bedroom POP Ceiling"
                  disabled={isSaving}
                  className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                  required
                />
              </div>

              {/* Category & Date */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="project-category"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Trade Category
                  </label>
                  <select
                    id="project-category"
                    value={modalCategory}
                    onChange={(e) => setModalCategory(e.target.value)}
                    disabled={isSaving}
                    className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                  >
                    {COMMON_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="project-date"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Completion Date
                  </label>
                  <input
                    id="project-date"
                    type="month"
                    value={modalCompletedDate}
                    onChange={(e) => setModalCompletedDate(e.target.value)}
                    disabled={isSaving}
                    className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label
                  htmlFor="project-description"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Scope &amp; Description (Optional)
                </label>
                <textarea
                  id="project-description"
                  rows={2}
                  value={modalDescription}
                  onChange={(e) => setModalDescription(e.target.value)}
                  placeholder="Explain what was done (e.g. Replaced faulty breakers, tested load capacity, delivered structural certificate)."
                  disabled={isSaving}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-white resize-none"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-navy-800">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSaving || isReadingFile}
                  className="min-h-11 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isReadingFile}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 active:scale-[0.98]"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingId ? "Update Item" : "Add to Portfolio"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE MODAL ── */}
      {itemToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          aria-describedby="delete-modal-description"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-navy-800 dark:bg-navy-900 space-y-4 text-center">
            <div
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
              aria-hidden="true"
            >
              <Trash2 className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <h3 id="delete-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                Delete Proof Item?
              </h3>
              <p id="delete-modal-description" className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Are you sure you want to remove{" "}
                <strong className="text-slate-900 dark:text-white">
                  &ldquo;{itemToDelete.title}&rdquo;
                </strong>{" "}
                from your public Tasker portfolio?
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                disabled={isSaving}
                className="w-full min-h-11 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isSaving}
                className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-rose-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 active:scale-[0.98]"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span>Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Dual exports for backward-compatibility with various page import strategies
export default PortfolioEditorClient;
export { PortfolioEditorClient as PortfolioEditorCustomer };