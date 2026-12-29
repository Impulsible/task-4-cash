/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  MapPin,
  ShieldCheck,
  ChevronRight,
  ImageIcon,
  Zap,
  Clock,
  Calendar,
  CreditCard,
  CheckCircle2,
  PhoneCall,
  Lock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatTaskLocation } from "@/lib/formatters/location";

export interface TaskCardData {
  id: string;
  title: string;
  description?: string | null;
  budget?: number | string | null;
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  // Hired & Accepted Bid fields
  agreedAmount?: number | string | null;
  agreedPrice?: number | string | null;
  acceptedBid?: number | string | null;
  assignedPrice?: number | string | null;
  isHired?: boolean | null;
  isAssigned?: boolean | null;
  category?: string | null;
  categoryName?: string | null;
  location?: string | null;
  city?: string | null;
  lga?: string | null;
  state?: string | null;
  locationType?: string | null;
  urgency?: "LOW" | "MEDIUM" | "HIGH" | "URGENT" | string | null;
  isUrgent?: boolean | null;
  is_urgent?: boolean | null;
  dueDate?: string | Date | null;
  due_date?: string | Date | null;
  status?: string | null;
  createdAt?: string | Date | null;
  publishedAt?: string | Date | null;
  mediaUrls?: string[] | string | null;
  images?: string[] | string | null | any[];
  imageUrls?: string[] | string | null | any[];
  attachments?: string[] | string | null | any[];
  media_urls?: string[] | string | null | any[];
  photos?: string[] | string | null | any[];
  // Escrow / Payment tracking
  isFunded?: boolean | null;
  isPaymentVerified?: boolean | null;
  escrowStatus?: "PENDING" | "FUNDED" | "HELD" | "RELEASED" | string | null;
  paymentStatus?: "UNPAID" | "PAID" | "ESCROW_HELD" | string | null;
  client?: {
    id?: string;
    name?: string | null;
    fullName?: string | null;
    image?: string | null;
    avatarUrl?: string | null;
    isVerified?: boolean | null;
    isPaymentVerified?: boolean | null;
    isPhoneVerified?: boolean | null;
    isIdVerified?: boolean | null;
    ninVerified?: boolean | null;
    hasMadePayment?: boolean | null;
    trustTier?:
      | "new"
      | "contact_verified"
      | "payment_verified"
      | "id_verified"
      | "fully_verified"
      | string
      | null;
    tier?: string | null;
  } | null;
  Client?: any;
  customer?: any;
  Customer?: any;
  creatorName?: string | null;
  creatorImage?: string | null;
  creatorProfileAvatar?: string | null;
  creatorIsVerified?: boolean | null;
  creatorNinVerified?: boolean | null;
  creatorIsPaymentVerified?: boolean | null;
  clientTier?: string | null;
  ClientTier?: string | null;
  applicationsCount?: number;
  offersCount?: number;
}

export interface TaskCardProps {
  task?: TaskCardData;
  id?: string;
  title?: string;
  description?: string | null;
  budget?: number | string | null;
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  agreedAmount?: number | string | null;
  agreedPrice?: number | string | null;
  acceptedBid?: number | string | null;
  assignedPrice?: number | string | null;
  isHired?: boolean | null;
  isFunded?: boolean | null;
  isPaymentVerified?: boolean | null;
  category?: string | null;
  categoryName?: string | null;
  location?: string | null;
  city?: string | null;
  lga?: string | null;
  state?: string | null;
  locationType?: string | null;
  urgency?: "LOW" | "MEDIUM" | "HIGH" | "URGENT" | string | null;
  isUrgent?: boolean | null;
  is_urgent?: boolean | null;
  dueDate?: string | Date | null;
  due_date?: string | Date | null;
  status?: string | null;
  createdAt?: string | Date | null;
  publishedAt?: string | Date | null;
  mediaUrls?: string[] | string | null;
  images?: string[] | string | null | any[];
  imageUrls?: string[] | string | null | any[];
  attachments?: string[] | string | null | any[];
  media_urls?: string[] | string | null | any[];
  photos?: string[] | string | null | any[];
  client?: TaskCardData["client"];
  Client?: any;
  customer?: any;
  Customer?: any;
  creatorName?: string | null;
  creatorImage?: string | null;
  creatorProfileAvatar?: string | null;
  creatorIsVerified?: boolean | null;
  creatorNinVerified?: boolean | null;
  clientTier?: string | null;
  ClientTier?: string | null;
  applicationsCount?: number;
  offersCount?: number;
  className?: string;
  showApplyButton?: boolean;
}

export interface CategoryBadgeStyle {
  bg: string;
  text: string;
  border: string;
  dot: string;
}

export function getCategoryBadgeStyle(
  categoryName?: string | null,
): CategoryBadgeStyle {
  const lower = (categoryName || "").toLowerCase().trim();

  if (
    lower.includes("web") ||
    lower.includes("software") ||
    lower.includes("tech") ||
    lower.includes("design") ||
    lower.includes("dev") ||
    lower.includes("app") ||
    lower.includes("it")
  ) {
    return {
      bg: "bg-blue-50 dark:bg-blue-950/40",
      text: "text-blue-700 dark:text-blue-300",
      border: "border-blue-200/80 dark:border-blue-800/60",
      dot: "bg-blue-500",
    };
  }

  if (
    lower.includes("paint") ||
    lower.includes("pop") ||
    lower.includes("masonry") ||
    lower.includes("wall")
  ) {
    return {
      bg: "bg-purple-50 dark:bg-purple-950/40",
      text: "text-purple-700 dark:text-purple-300",
      border: "border-purple-200/80 dark:border-purple-800/60",
      dot: "bg-purple-500",
    };
  }

  if (
    lower.includes("garden") ||
    lower.includes("grass") ||
    lower.includes("lawn") ||
    lower.includes("compound") ||
    lower.includes("tree") ||
    lower.includes("landscap")
  ) {
    return {
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
      text: "text-emerald-800 dark:text-emerald-300",
      border: "border-emerald-200/80 dark:border-emerald-800/60",
      dot: "bg-emerald-500",
    };
  }

  if (
    lower.includes("clean") ||
    lower.includes("fumigat") ||
    lower.includes("pest") ||
    lower.includes("wash") ||
    lower.includes("laundry")
  ) {
    return {
      bg: "bg-cyan-50 dark:bg-cyan-950/40",
      text: "text-cyan-800 dark:text-cyan-300",
      border: "border-cyan-200/80 dark:border-cyan-800/60",
      dot: "bg-cyan-500",
    };
  }

  if (
    lower.includes("electr") ||
    lower.includes("solar") ||
    lower.includes("invert") ||
    lower.includes("wire") ||
    lower.includes("light")
  ) {
    return {
      bg: "bg-amber-50 dark:bg-amber-950/40",
      text: "text-amber-800 dark:text-amber-300",
      border: "border-amber-200/80 dark:border-amber-800/60",
      dot: "bg-amber-500",
    };
  }

  if (
    lower.includes("plumb") ||
    lower.includes("pipe") ||
    lower.includes("drain") ||
    lower.includes("water") ||
    lower.includes("tank")
  ) {
    return {
      bg: "bg-sky-50 dark:bg-sky-950/40",
      text: "text-sky-700 dark:text-sky-300",
      border: "border-sky-200/80 dark:border-sky-800/60",
      dot: "bg-sky-500",
    };
  }

  if (
    lower.includes("ac") ||
    lower.includes("hvac") ||
    lower.includes("cool") ||
    lower.includes("fridge")
  ) {
    return {
      bg: "bg-teal-50 dark:bg-teal-950/40",
      text: "text-teal-800 dark:text-teal-300",
      border: "border-teal-200/80 dark:border-teal-800/60",
      dot: "bg-teal-500",
    };
  }

  if (
    lower.includes("carpent") ||
    lower.includes("wood") ||
    lower.includes("furnitur") ||
    lower.includes("cabinet") ||
    lower.includes("door")
  ) {
    return {
      bg: "bg-orange-50 dark:bg-orange-950/40",
      text: "text-orange-800 dark:text-orange-300",
      border: "border-orange-200/80 dark:border-orange-800/60",
      dot: "bg-orange-500",
    };
  }

  if (
    lower.includes("dispatch") ||
    lower.includes("errand") ||
    lower.includes("deliver") ||
    lower.includes("rider") ||
    lower.includes("courier")
  ) {
    return {
      bg: "bg-indigo-50 dark:bg-indigo-950/40",
      text: "text-indigo-700 dark:text-indigo-300",
      border: "border-indigo-200/80 dark:border-indigo-800/60",
      dot: "bg-indigo-500",
    };
  }

  if (
    lower.includes("mechanic") ||
    lower.includes("auto") ||
    lower.includes("car") ||
    lower.includes("tow")
  ) {
    return {
      bg: "bg-rose-50 dark:bg-rose-950/40",
      text: "text-rose-700 dark:text-rose-300",
      border: "border-rose-200/80 dark:border-rose-800/60",
      dot: "bg-rose-500",
    };
  }

  return {
    bg: "bg-slate-100 dark:bg-slate-800",
    text: "text-slate-700 dark:text-slate-300",
    border: "border-slate-200 dark:border-slate-700",
    dot: "bg-slate-400",
  };
}

export function formatNairaAmount(
  val: number | string | null | undefined,
): string {
  if (val == null || val === "") return "Negotiable";
  let num: number;
  if (typeof val === "number") {
    num = val;
  } else {
    const clean = String(val)
      .trim()
      .replace(/[^0-9.-]/g, "");
    if (!clean) return "Negotiable";
    num = parseFloat(clean);
  }
  if (isNaN(num) || num <= 0) return "Negotiable";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(num));
}

/**
 * Escrow Deduction Breakdown Helper:
 * 10% Platform fee is subtracted from agreed or fixed amount.
 */
export function calculateEscrowPayout(
  rawAmount: number | string | null | undefined,
) {
  if (rawAmount == null || rawAmount === "") return null;
  let num: number;
  if (typeof rawAmount === "number") {
    num = rawAmount;
  } else {
    const clean = String(rawAmount)
      .trim()
      .replace(/[^0-9.-]/g, "");
    num = parseFloat(clean);
  }
  if (isNaN(num) || num <= 0) return null;

  const escrowFeeRate = 0.1; // 10% platform fee
  const fee = Math.round(num * escrowFeeRate);
  const netPayout = num - fee; // 90% net take-home

  return {
    total: num,
    fee,
    netPayout,
    formattedTotal: formatNairaAmount(num),
    formattedFee: formatNairaAmount(fee),
    formattedNetPayout: formatNairaAmount(netPayout),
  };
}

export function resolveCardBudget(
  minVal?: number | string | null,
  maxVal?: number | string | null,
): string {
  const minClean = formatNairaAmount(minVal);
  const maxClean = formatNairaAmount(maxVal);

  if (minClean === "Negotiable" && maxClean === "Negotiable")
    return "Negotiable";
  if (
    minClean !== "Negotiable" &&
    maxClean !== "Negotiable" &&
    minClean !== maxClean
  ) {
    return `${minClean} – ${maxClean}`;
  }
  return minClean !== "Negotiable" ? minClean : maxClean;
}

export function formatTaskDueDate(
  dueDate?: string | Date | null,
  isUrgent?: boolean | null,
  urgency?: string | null,
) {
  if (isUrgent || urgency?.toUpperCase() === "URGENT") {
    return {
      label: "⚡ Urgent",
      className:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
      icon: Zap,
    };
  }

  if (!dueDate) {
    if (urgency?.toUpperCase() === "HIGH") {
      return {
        label: "High Priority",
        className:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
        icon: Clock,
      };
    }
    return {
      label: "Flexible Timing",
      className:
        "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
      icon: Clock,
    };
  }

  const dateObj = new Date(dueDate);
  if (isNaN(dateObj.getTime())) {
    return {
      label: "Flexible Timing",
      className:
        "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
      icon: Clock,
    };
  }

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfDue = new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate(),
  );
  const diffDays = Math.round(
    (startOfDue.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) {
    return {
      label: "Past Due",
      className:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
      icon: Clock,
    };
  }
  if (diffDays === 0) {
    return {
      label: "Due Today",
      className:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
      icon: Clock,
    };
  }
  if (diffDays === 1) {
    return {
      label: "Due Tomorrow",
      className:
        "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
      icon: Clock,
    };
  }
  if (diffDays <= 7) {
    const dayName = dateObj.toLocaleDateString("en-NG", { weekday: "short" });
    const dayNum = dateObj.getDate();
    const monthName = dateObj.toLocaleDateString("en-NG", { month: "short" });
    return {
      label: `Due ${dayName}, ${monthName} ${dayNum}`,
      className:
        "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
      icon: Calendar,
    };
  }

  const formatted = dateObj.toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
  });
  return {
    label: `By ${formatted}`,
    className:
      "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
    icon: Calendar,
  };
}

function cleanSingleUrl(str: string): string {
  if (!str || typeof str !== "string") return "";
  let s = str.trim();

  s = s.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\//g, "/").trim();

  while (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'")) ||
    (s.startsWith("`") && s.endsWith("`"))
  ) {
    s = s.slice(1, -1).trim();
  }

  s = s.replace(/^\\+/, "").replace(/\\+$/, "").trim();
  s = s.replace(/&amp;/g, "&");

  if (s.startsWith("//")) {
    s = `https:${s}`;
  } else if (
    !s.startsWith("http://") &&
    !s.startsWith("https://") &&
    !s.startsWith("/") &&
    !s.startsWith("data:") &&
    !s.startsWith("blob:")
  ) {
    if (
      /^(res\.cloudinary\.com|cloudinary\.com|images\.unsplash\.com|s3\.|.*\.amazonaws\.com|utfs\.io|.*\.supabase\.co|.*\.storage\.googleapis\.com)/i.test(
        s,
      )
    ) {
      s = `https://${s}`;
    }
  }

  return s;
}

function isInvalidUrl(str: string): boolean {
  if (!str || typeof str !== "string") return true;
  const s = str.trim().toLowerCase();
  return (
    s === "" ||
    s === "{}" ||
    s === "[]" ||
    s === "null" ||
    s === "undefined" ||
    s === '""' ||
    s === "''" ||
    s === '"{}"' ||
    s === '"[]"' ||
    s === "[object object]" ||
    s === "none" ||
    s === "false" ||
    s === "true" ||
    s.length < 3
  );
}

export function parseMediaUrls(media: unknown): string[] {
  if (media === null || media === undefined) return [];

  if (Array.isArray(media)) {
    const urls: string[] = [];
    for (const item of media) {
      if (!item) continue;
      urls.push(...parseMediaUrls(item));
    }
    return Array.from(new Set(urls.filter((u) => !isInvalidUrl(u))));
  }

  if (typeof media === "object") {
    const obj = media as Record<string, unknown>;
    const directKeys = [
      "url",
      "secure_url",
      "secureUrl",
      "imageUrl",
      "image_url",
      "src",
      "publicUrl",
      "public_url",
      "fileUrl",
      "file_url",
      "downloadUrl",
      "download_url",
      "link",
      "path",
      "location",
      "Location",
      "image",
      "uri",
      "preview",
      "mediaUrl",
      "media_url",
    ];

    for (const key of directKeys) {
      const val = obj[key];
      if (typeof val === "string" && !isInvalidUrl(val)) {
        const cleaned = cleanSingleUrl(val);
        if (cleaned) return [cleaned];
      }
    }

    if (obj.data && typeof obj.data === "object") {
      return parseMediaUrls(obj.data);
    }
    if (obj.file && typeof obj.file === "object") {
      return parseMediaUrls(obj.file);
    }

    for (const arrKey of [
      "urls",
      "images",
      "media",
      "files",
      "attachments",
      "photos",
    ]) {
      if (Array.isArray(obj[arrKey])) {
        return parseMediaUrls(obj[arrKey]);
      }
    }

    return [];
  }

  if (typeof media === "string") {
    let trimmed = media.trim();
    if (isInvalidUrl(trimmed)) return [];

    while (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      const inner = trimmed.slice(1, -1).trim();
      if (!inner) return [];
      trimmed = inner;
    }

    if (isInvalidUrl(trimmed)) return [];

    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsedJson = JSON.parse(trimmed);
        if (typeof parsedJson === "object" && parsedJson !== null) {
          const res = parseMediaUrls(parsedJson);
          if (res.length > 0) return res;
        }
      } catch {
        // Fallback
      }
    }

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
      for (const it of items) {
        results.push(...parseMediaUrls(it));
      }
      return Array.from(new Set(results.filter((u) => !isInvalidUrl(u))));
    }

    if (
      trimmed.startsWith("data:image/") ||
      trimmed.startsWith("data:video/")
    ) {
      if (trimmed.includes(",data:")) {
        return trimmed
          .split(/,(?=data:)/g)
          .map(cleanSingleUrl)
          .filter((s) => !isInvalidUrl(s));
      }
      return [cleanSingleUrl(trimmed)];
    }

    if (trimmed.includes("\n") || trimmed.includes("\r")) {
      const lines = trimmed
        .split(/[\r\n]+/)
        .map((l) => l.trim())
        .filter(Boolean);
      const results: string[] = [];
      for (const line of lines) {
        results.push(...parseMediaUrls(line));
      }
      return Array.from(new Set(results.filter((u) => !isInvalidUrl(u))));
    }

    if (
      trimmed.includes(",") &&
      (trimmed.includes("http://") ||
        trimmed.includes("https://") ||
        trimmed.startsWith("/") ||
        trimmed.includes(".com") ||
        trimmed.includes(".cloudinary") ||
        trimmed.includes(".unsplash"))
    ) {
      const parts = trimmed
        .split(",")
        .map((s) => cleanSingleUrl(s))
        .filter(Boolean);
      const results: string[] = [];
      for (const p of parts) {
        results.push(...parseMediaUrls(p));
      }
      return Array.from(new Set(results.filter((u) => !isInvalidUrl(u))));
    }

    const cleaned = cleanSingleUrl(trimmed);
    return isInvalidUrl(cleaned) ? [] : [cleaned];
  }

  return [];
}

export function TaskCard(props: TaskCardProps) {
  const [mounted, setMounted] = React.useState(false);
  const [failedImages, setFailedImages] = React.useState<
    Record<string, boolean>
  >({});

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const taskProp = props.task;

  // Aggregate media sources without duplicates
  const rawMediaSources = React.useMemo(() => {
    return [
      taskProp?.images,
      taskProp?.mediaUrls,
      taskProp?.media_urls,
      taskProp?.imageUrls,
      taskProp?.attachments,
      taskProp?.photos,
      (taskProp as any)?.media,
      (taskProp as any)?.photoUrls,
      (taskProp as any)?.files,
      (taskProp as any)?.fileUrls,
      (taskProp as any)?.taskMedia,
      (taskProp as any)?.task?.images,
      (taskProp as any)?.task?.mediaUrls,
      props.images,
      props.mediaUrls,
      props.media_urls,
      props.imageUrls,
      props.attachments,
      props.photos,
      (props as any)?.media,
    ];
  }, [taskProp, props]);

  const taskImages = React.useMemo(() => {
    return parseMediaUrls(rawMediaSources);
  }, [rawMediaSources]);

  const validImages = React.useMemo(() => {
    return taskImages.filter((url) => !failedImages[url]);
  }, [taskImages, failedImages]);

  const rawClientObj =
    taskProp?.client ||
    taskProp?.Client ||
    props.client ||
    props.Client ||
    taskProp?.customer ||
    taskProp?.Customer ||
    props.customer ||
    props.Customer;

  const data: TaskCardData = {
    id: taskProp?.id || props.id || "",
    title: taskProp?.title || props.title || "Untitled Task",
    description:
      taskProp?.description !== undefined
        ? taskProp.description
        : props.description,
    budget: taskProp?.budget !== undefined ? taskProp.budget : props.budget,
    budgetMin:
      taskProp?.budgetMin !== undefined ? taskProp.budgetMin : props.budgetMin,
    budgetMax:
      taskProp?.budgetMax !== undefined ? taskProp.budgetMax : props.budgetMax,
    agreedAmount:
      taskProp?.agreedAmount ??
      taskProp?.agreedPrice ??
      taskProp?.acceptedBid ??
      taskProp?.assignedPrice ??
      (taskProp as any)?.agreed_price ??
      (taskProp as any)?.final_price ??
      (taskProp as any)?.quote_amount ??
      (taskProp as any)?.proposed_price ??
      props.agreedAmount ??
      props.agreedPrice ??
      props.acceptedBid ??
      props.assignedPrice ??
      (props as any)?.agreed_price ??
      (props as any)?.final_price ??
      (taskProp as any)?.acceptedOffer?.amount ??
      null,
    isHired:
      taskProp?.isHired ??
      taskProp?.isAssigned ??
      props.isHired ??
      ["ASSIGNED", "IN_PROGRESS", "COMPLETED", "CLOSED", "SUBMITTED_FOR_COMPLETION"].includes(
        (taskProp?.status || props.status || "").toUpperCase(),
      ),
    isFunded:
      taskProp?.isFunded ??
      props.isFunded ??
      ((taskProp as any)?.escrowStatus === "FUNDED" ||
        (taskProp as any)?.paymentStatus === "PAID" ||
        (taskProp as any)?.paymentStatus === "ESCROW_HELD"),
    category:
      taskProp?.category ||
      props.category ||
      taskProp?.categoryName ||
      props.categoryName ||
      "General",
    categoryName: taskProp?.categoryName || props.categoryName,
    location:
      taskProp?.location ||
      props.location ||
      taskProp?.city ||
      props.city ||
      null,
    city: taskProp?.city || props.city,
    lga: taskProp?.lga || props.lga,
    state: taskProp?.state || props.state,
    locationType: taskProp?.locationType || props.locationType,
    urgency: taskProp?.urgency || props.urgency,
    isUrgent:
      taskProp?.isUrgent ??
      taskProp?.is_urgent ??
      props.isUrgent ??
      props.is_urgent,
    dueDate:
      taskProp?.dueDate ||
      taskProp?.due_date ||
      props.dueDate ||
      props.due_date,
    status: taskProp?.status || props.status,
    createdAt:
      taskProp?.createdAt ||
      props.createdAt ||
      taskProp?.publishedAt ||
      props.publishedAt,
    publishedAt: taskProp?.publishedAt || props.publishedAt,
    mediaUrls: validImages,
    images: validImages,
    client: rawClientObj,
    creatorName: taskProp?.creatorName || props.creatorName,
    creatorImage: taskProp?.creatorImage || props.creatorImage,
    creatorProfileAvatar:
      taskProp?.creatorProfileAvatar || props.creatorProfileAvatar,
    creatorIsVerified: taskProp?.creatorIsVerified || props.creatorIsVerified,
    creatorNinVerified:
      taskProp?.creatorNinVerified || props.creatorNinVerified,
    creatorIsPaymentVerified:
      (taskProp as any)?.creatorIsPaymentVerified ||
      (props as any)?.creatorIsPaymentVerified,
    clientTier:
      taskProp?.clientTier ||
      props.clientTier ||
      taskProp?.ClientTier ||
      props.ClientTier ||
      rawClientObj?.trustTier ||
      rawClientObj?.tier ||
      (taskProp as any)?.tier ||
      (props as any)?.tier,
    applicationsCount:
      taskProp?.applicationsCount ||
      props.applicationsCount ||
      taskProp?.offersCount ||
      props.offersCount,
  };

  const minVal = data.budgetMin ?? data.budget;
  const maxVal = data.budgetMax;
  const budgetDisplay = resolveCardBudget(minVal, maxVal);

  // Determine whether this task has an agreed hired bid or uses client budget
  const hasExplicitAgreedAmount = Boolean(
    data.agreedAmount != null && Number(data.agreedAmount) > 0,
  );
  const isHiredTask = Boolean(data.isHired || hasExplicitAgreedAmount);

  // If hired but no explicit quote amount was passed, fallback to budget as the agreed contract total
  const effectiveAgreedAmount = hasExplicitAgreedAmount
    ? data.agreedAmount
    : isHiredTask
      ? (minVal ?? maxVal)
      : null;

  const agreedBreakdown = calculateEscrowPayout(effectiveAgreedAmount);

  // If initial budget is fixed (single amount) and not hired yet, estimate the 90% payout
  const singleBudgetEstimate =
    !isHiredTask && minVal && (!maxVal || minVal === maxVal)
      ? calculateEscrowPayout(minVal)
      : null;

  const categoryLabel = data.categoryName || data.category || "General";
  const categoryTheme = getCategoryBadgeStyle(categoryLabel);

  const clientName =
    data.client?.name ||
    data.client?.fullName ||
    data.creatorName ||
    (taskProp as any)?.creator?.name ||
    (taskProp as any)?.user?.name ||
    "Client";

  const clientImage =
    data.client?.avatarUrl ||
    data.client?.image ||
    (data.client as any)?.avatar ||
    data.creatorProfileAvatar ||
    data.creatorImage ||
    (taskProp as any)?.creator?.avatarUrl ||
    (taskProp as any)?.creator?.image ||
    (taskProp as any)?.user?.image ||
    (taskProp as any)?.user?.avatarUrl ||
    null;

  // Real-time Payment & Escrow Verification Check:
  const rawTrustTier = (data.clientTier || data.client?.trustTier || "").toLowerCase().trim();

  const isPaymentVerified = Boolean(
    data.isFunded ||
      data.client?.isPaymentVerified ||
      data.creatorIsPaymentVerified ||
      data.client?.hasMadePayment ||
      rawTrustTier === "payment_verified" ||
      rawTrustTier === "fully_verified" ||
      (rawClientObj as any)?.hasPaid ||
      (rawClientObj as any)?.paymentVerified,
  );

  const isIdVerified = Boolean(
    data.client?.isIdVerified ||
      data.client?.ninVerified ||
      data.creatorNinVerified ||
      rawTrustTier === "id_verified" ||
      rawTrustTier === "fully_verified",
  );

  const isPhoneVerified = Boolean(
    data.client?.isPhoneVerified || rawTrustTier === "contact_verified",
  );

  const isGenericVerified = Boolean(
    data.client?.isVerified ||
      data.creatorIsVerified ||
      (taskProp as any)?.creator?.isVerified,
  );

  // Dynamic Due Date & Urgency Calculation
  const dueDateInfo = formatTaskDueDate(
    data.dueDate,
    data.isUrgent,
    data.urgency,
  );
  const DueDateIcon = dueDateInfo.icon;

  // Clean location representation
  const locationDisplay = React.useMemo(() => {
    const cleanState = (data.state || "").replace(/\bstate\b/gi, "").trim();
    let cleanCity = (data.city || data.lga || "").trim();

    if (cleanCity.toLowerCase() === cleanState.toLowerCase()) {
      cleanCity = "";
    }

    return formatTaskLocation({
      lga: cleanCity || undefined,
      city: cleanCity || undefined,
      state: cleanState || undefined,
      locationType: data.locationType,
      location: data.location || cleanState || "Nigeria",
    });
  }, [data.state, data.city, data.lga, data.location, data.locationType]);

  const timeAgo = React.useCallback(
    (date: string | Date | null | undefined): string => {
      if (!date || !mounted) return "Recently";
      const now = new Date();
      const past = new Date(date);
      const diffInHours = Math.floor(
        (now.getTime() - past.getTime()) / (1000 * 60 * 60),
      );
      if (diffInHours < 1) return "Just now";
      if (diffInHours < 24) return `${diffInHours}h ago`;
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) return `${diffInDays}d ago`;
      return past.toLocaleDateString("en-NG", {
        month: "short",
        day: "numeric",
      });
    },
    [mounted],
  );

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${
        props.className || ""
      }`}
    >
      <div>
        {/* Top Header: Client Info & Verification Badges */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {clientImage ? (
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 shadow-xs dark:border-slate-700">
                <Image
                  src={clientImage}
                  alt={clientName}
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="40px"
                />
              </div>
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-800 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
                {clientName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                  {clientName}
                </span>

                {/* Progressive Client Trust Badges */}
                {isIdVerified && isPaymentVerified ? (
                  <span
                    title="ID & Escrow Payment Verified Client"
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 bg-purple-50 text-[10px] font-bold text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                  >
                    <ShieldCheck className="h-3 w-3 shrink-0 text-purple-600 dark:text-purple-400" />
                    <span>ID & Pay Verified</span>
                  </span>
                ) : isIdVerified ? (
                  <span
                    title="ID Verified Client"
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 bg-purple-50 text-[10px] font-bold text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
                  >
                    <ShieldCheck className="h-3 w-3 shrink-0 text-purple-600 dark:text-purple-400" />
                    <span>ID Verified</span>
                  </span>
                ) : isPaymentVerified ? (
                  <span
                    title="Payment Verified Client (Escrow Protected)"
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 bg-emerald-50 text-[10px] font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                  >
                    <CreditCard className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Payment Verified</span>
                  </span>
                ) : isPhoneVerified ? (
                  <span
                    title="Phone Verified Client"
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 bg-blue-50 text-[10px] font-bold text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
                  >
                    <PhoneCall className="h-3 w-3 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span>Phone Verified</span>
                  </span>
                ) : isGenericVerified ? (
                  <span
                    title="Verified Client"
                    className="inline-flex items-center"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  </span>
                ) : null}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {timeAgo(data.createdAt)}
              </span>
            </div>
          </div>

          {/* Urgency / Due Date Timeline Badge */}
          <Badge
            variant="outline"
            className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition-colors ${dueDateInfo.className}`}
          >
            <DueDateIcon className="w-3 h-3 shrink-0" />
            <span>{dueDateInfo.label}</span>
          </Badge>
        </div>

        {/* Task Title & Description */}
        <div className="mt-3.5">
          <Link
            href={`/tasks/${data.id}`}
            className="group/link block text-base font-extrabold leading-snug text-slate-900 transition-colors hover:text-emerald-700 dark:text-white dark:hover:text-emerald-400 cursor-pointer"
          >
            {data.title}
          </Link>
          {data.description && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {data.description}
            </p>
          )}
        </div>

        {/* Task Images Thumbnail Gallery Preview */}
        {validImages.length > 0 && (
          <div className="mt-3.5">
            <div className="flex items-center gap-2 overflow-hidden rounded-xl bg-slate-50/80 p-1.5 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800/60">
              {validImages.slice(0, 3).map((imgUrl, idx) => (
                <Link
                  key={`${imgUrl}-${idx}`}
                  href={`/tasks/${data.id}`}
                  className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-100 transition-opacity hover:opacity-90 dark:border-slate-800 dark:bg-slate-800 cursor-pointer block"
                >
                  <Image
                    src={imgUrl}
                    alt={`Task attachment ${idx + 1}`}
                    fill
                    unoptimized
                    onError={() => {
                      setFailedImages((prev) => ({ ...prev, [imgUrl]: true }));
                    }}
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="80px"
                  />
                  {idx === 2 && validImages.length > 3 && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 font-bold text-white text-xs backdrop-blur-xs">
                      +{validImages.length - 3}
                    </div>
                  )}
                </Link>
              ))}

              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1">
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  {validImages.length} photo{validImages.length > 1 ? "s" : ""}
                </span>
              </span>
            </div>
          </div>
        )}

        {/* Category & Location Badges */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold shadow-2xs transition-all ${categoryTheme.bg} ${categoryTheme.text} ${categoryTheme.border}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${categoryTheme.dot}`} />
            {categoryLabel}
          </span>

          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="truncate max-w-48 capitalize">
              {locationDisplay}
            </span>
          </div>
        </div>
      </div>

      {/* Footer: Agreed Hired Bid / Budget & 10% Escrow Breakdown */}
      <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div>
          {isHiredTask && agreedBreakdown ? (
            /* Hired State: Reflects the Tasker's Accepted Bid with 10% Escrow Deduction */
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  Agreed Price
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 dark:text-emerald-300">
                  <Lock className="w-2.5 h-2.5" />
                  Hired Bid
                </span>
              </div>
              <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 tracking-tight">
                {agreedBreakdown.formattedTotal}
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Net payout:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {agreedBreakdown.formattedNetPayout}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  (10% escrow fee deducted)
                </span>
              </div>
            </div>
          ) : (
            /* Open Task State: Client Budget (with net payout estimation if single budget) */
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Client Budget
              </span>
              <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 tracking-tight">
                {budgetDisplay}
              </span>
              {singleBudgetEstimate ? (
                <div className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  Est. Net:{" "}
                  <strong className="text-slate-600 dark:text-slate-300">
                    {singleBudgetEstimate.formattedNetPayout}
                  </strong>{" "}
                  (after 10% platform fee)
                </div>
              ) : (
                <div className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  10% escrow fee applies on agreed bid
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Button: Adapts when hired vs open */}
        {isHiredTask ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 cursor-pointer rounded-xl dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Link href={`/tasks/${data.id}`}>View Task</Link>
          </Button>
        ) : props.showApplyButton !== false ? (
          <Button
            asChild
            size="sm"
            className="h-9 bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer transition-all shadow-xs rounded-xl active:scale-95"
          >
            <Link
              href={`/tasks/${data.id}`}
              className="flex items-center gap-1.5"
            >
              <span>Make Offer</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 border-slate-200 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 cursor-pointer rounded-xl dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Link href={`/tasks/${data.id}`}>View Details</Link>
          </Button>
        )}
      </div>
    </article>
  );
}

export default TaskCard;