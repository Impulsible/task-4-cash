import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { connection } from "next/server";
import { db } from "@/db";
import { users, categories } from "@/db/schema";
import { eq, inArray, sql } from "drizzle-orm";
import { format } from "date-fns";
import {
  MapPin,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Flame,
  Send,
  MessageSquare,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  Edit3,
  LayoutDashboard,
  Clock,
  ShieldAlert,
  CreditCard,
  PhoneCall,
  Lock,
  Wallet,
  Coins,
  Check,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { TaskCard } from "@/components/shared/task-card";
import { TaskMediaGallery } from "@/components/tasks/task-media-gallery";
import { ClientTrustBadge } from "@/components/clients/client-trust-badge";
import { getClientTrustProfile } from "@/lib/clients/trust";
import { getCurrentUser } from "@/lib/auth/session";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_REVISIONS = 2;
const PLATFORM_FEE_RATE = 0.1;
const TASKER_PAYOUT_RATE = 0.9;

function maskContactInfo(text: string | null | undefined): string {
  if (!text || typeof text !== "string") return "";
  let masked = text;
  // Mask Emails
  masked = masked.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi,
    "[contact hidden - escrow required]",
  );
  // Mask URLs / Social Links
  masked = masked.replace(
    /(?:https?:\/\/)?(?:www\.)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me|telegram\.me|instagram\.com|snapchat\.com|facebook\.com|fb\.me|twitter\.com|x\.com|tiktok\.com)\/[a-zA-Z0-9_.-]+/gi,
    "[link hidden - escrow required]",
  );
  // Mask Phone Numbers
  masked = masked.replace(
    /(?:\+?234|0)[-.\s]?[789][01][-.\s]?\d{3}[-.\s]?\d{4,5}\b/g,
    "[phone hidden - escrow required]",
  );
  // Mask raw digit sequences >= 8 digits
  masked = masked.replace(
    /\b(?:\d[-.\s]?){8,14}\b/g,
    "[contact/account hidden - escrow required]",
  );
  // Mask Social Media Handles
  masked = masked.replace(
    /\b(?:ig|instagram|snap|snapchat|whatsapp|wa|tg|telegram|fb|facebook|twitter|tiktok)\s*[:=-]?\s*@?([a-zA-Z0-9_.-]{3,30})\b/gi,
    "[social handle hidden - escrow required]",
  );
  return masked;
}

function mapToBadgeTier(
  tier:
    | "new"
    | "contact_verified"
    | "payment_verified"
    | "id_verified"
    | "fully_verified"
    | null
    | undefined,
): "new" | "contact_verified" | "payment_verified" | "id_verified" {
  if (tier === "fully_verified" || tier === "id_verified") return "id_verified";
  if (tier === "payment_verified") return "payment_verified";
  if (tier === "contact_verified") return "contact_verified";
  return "new";
}

function toNaira(amount: number | string | null | undefined): number {
  if (amount == null) return 0;
  if (typeof amount === "number") {
    return isNaN(amount) || amount <= 0 ? 0 : Math.round(amount);
  }
  let str = String(amount).trim().toLowerCase();
  if (!str) return 0;
  const hasK = str.endsWith("k") || str.includes("k");
  const hasM = str.endsWith("m") || str.includes("m");
  str = str.replace(/[₦$£€,\s]/g, "");
  if (hasK) {
    const base = parseFloat(str.replace(/k/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000);
  }
  if (hasM) {
    const base = parseFloat(str.replace(/m/g, ""));
    return isNaN(base) ? 0 : Math.round(base * 1000000);
  }
  const num = parseFloat(str);
  return isNaN(num) || num <= 0 ? 0 : Math.round(num);
}

function formatNaira(amount: number | string | null | undefined): string {
  if (amount == null) return "₦0";
  const num = toNaira(amount);
  if (num <= 0) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatTaskBudget(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
  budgetType?: string | null,
): { primary: string; sub?: string; minNum: number; maxNum: number } {
  const minNum = min != null ? toNaira(min) : 0;
  const maxNum = max != null ? toNaira(max) : 0;
  if (minNum <= 0 && maxNum <= 0) {
    return {
      primary: "Open to Offers",
      sub: "Negotiable with Tasker",
      minNum: 0,
      maxNum: 0,
    };
  }
  if (minNum > 0 && maxNum > 0) {
    if (minNum === maxNum || maxNum <= minNum) {
      return {
        primary: formatNaira(minNum),
        sub:
          budgetType === "hourly"
            ? "Estimated hourly rate"
            : "Estimated fixed budget",
        minNum,
        maxNum,
      };
    }
    return {
      primary: `${formatNaira(minNum)} – ${formatNaira(maxNum)}`,
      sub: budgetType === "hourly" ? "Hourly range" : "Estimated budget range",
      minNum,
      maxNum,
    };
  }
  if (minNum > 0) {
    return {
      primary: `From ${formatNaira(minNum)}`,
      sub: budgetType === "hourly" ? "Starting hourly rate" : "Starting budget",
      minNum,
      maxNum: 0,
    };
  }
  return {
    primary: `Up to ${formatNaira(maxNum)}`,
    sub:
      budgetType === "hourly" ? "Maximum hourly budget" : "Maximum budget cap",
    minNum: 0,
    maxNum,
  };
}

function formatToTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function resolveDisplayLocation(
  lga?: string | null,
  city?: string | null,
  state?: string | null,
  locationType?: string | null,
): string {
  if (locationType === "remote") {
    return "Remote / Online (NG)";
  }
  const cleanLga = lga && lga.trim() ? formatToTitleCase(lga.trim()) : null;
  const cleanCity = city && city.trim() ? formatToTitleCase(city.trim()) : null;
  const cleanState =
    state && state.trim() ? formatToTitleCase(state.trim()) : null;
  if (cleanLga && cleanState) {
    if (cleanLga.toLowerCase() === cleanState.toLowerCase()) {
      return `${cleanState} State, NG`;
    }
    return `${cleanLga}, ${cleanState}`;
  }
  if (cleanLga) {
    return `${cleanLga}, Nigeria`;
  }
  if (cleanCity && cleanState) {
    if (cleanCity.toLowerCase() === cleanState.toLowerCase()) {
      return `${cleanState} State, NG`;
    }
    return `${cleanCity}, ${cleanState}`;
  }
  if (cleanCity) {
    return `${cleanCity}, Nigeria`;
  }
  if (cleanState) {
    return `${cleanState} State, NG`;
  }
  return "Nigeria";
}

function parseMediaUrls(media: unknown): string[] {
  if (!media) return [];
  const cleanSingleUrl = (str: string): string => {
    if (!str || typeof str !== "string") return "";
    let s = str.trim();
    s = s
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'")
      .replace(/\\\//g, "/")
      .trim();
    while (
      (s.startsWith('"') && s.endsWith('"')) ||
      (s.startsWith("'") && s.endsWith("'")) ||
      (s.startsWith("`") && s.endsWith("`"))
    ) {
      s = s.slice(1, -1).trim();
    }
    s = s.replace(/^\\+/, "").replace(/\\+$/, "").trim();
    s = s.replace(/&amp;/g, "&");
    if (
      /^(res\.cloudinary\.com|cloudinary\.com|images\.unsplash\.com|s3\.|.*\.amazonaws\.com|utfs\.io)/i.test(
        s,
      )
    ) {
      s = `https://${s}`;
    }
    return s;
  };

  const isInvalid = (str: string): boolean => {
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
      s === "[object object]" ||
      s === "none" ||
      s === "false" ||
      s === "true" ||
      s.length < 3
    );
  };

  const extractUrlFromObject = (obj: Record<string, unknown>): string[] => {
    if (!obj || typeof obj !== "object") return [];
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
      "link",
      "path",
      "location",
      "Location",
      "image",
      "uri",
      "preview",
    ];
    for (const key of directKeys) {
      const val = obj[key];
      if (typeof val === "string" && !isInvalid(val)) {
        return [cleanSingleUrl(val)];
      }
    }
    if (obj.data && typeof obj.data === "object") {
      return extractUrlFromObject(obj.data as Record<string, unknown>);
    }
    if (obj.file && typeof obj.file === "object") {
      return extractUrlFromObject(obj.file as Record<string, unknown>);
    }
    return [];
  };

  const urls: string[] = [];
  if (Array.isArray(media)) {
    for (const item of media) {
      if (!item) continue;
      const parsed = parseMediaUrls(item);
      urls.push(...parsed);
    }
    return Array.from(new Set(urls.filter((u) => !isInvalid(u))));
  }
  if (typeof media === "object" && media !== null) {
    const extracted = extractUrlFromObject(media as Record<string, unknown>);
    return extracted.filter((u) => !isInvalid(u));
  }
  if (typeof media === "string") {
    let trimmed = media.trim();
    if (isInvalid(trimmed)) return [];
    while (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      const inner = trimmed.slice(1, -1).trim();
      if (!inner) return [];
      trimmed = inner;
    }
    if (isInvalid(trimmed)) return [];
    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        if (
          Array.isArray(parsed) ||
          (typeof parsed === "object" && parsed !== null)
        ) {
          const res = parseMediaUrls(parsed);
          if (res.length > 0) return res;
        }
      } catch {
        // Fallback to manual parsing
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
      for (const it of items) {
        urls.push(...parseMediaUrls(it));
      }
      return Array.from(new Set(urls.filter((u) => !isInvalid(u))));
    }
    if (
      trimmed.startsWith("data:image/") ||
      trimmed.startsWith("data:video/")
    ) {
      if (trimmed.includes(",data:")) {
        return trimmed
          .split(/,(?=data:)/g)
          .map((s) => cleanSingleUrl(s))
          .filter((s) => !isInvalid(s));
      }
      return [cleanSingleUrl(trimmed)];
    }
    if (trimmed.includes("\n") || trimmed.includes("\r")) {
      const lines = trimmed
        .split(/[\r\n]+/)
        .map((l) => l.trim())
        .filter(Boolean);
      for (const line of lines) {
        urls.push(...parseMediaUrls(line));
      }
      return Array.from(new Set(urls.filter((u) => !isInvalid(u))));
    }
    if (trimmed.includes(",")) {
      const parts = trimmed
        .split(",")
        .map((s) => cleanSingleUrl(s))
        .filter(Boolean);
      for (const p of parts) {
        urls.push(...parseMediaUrls(p));
      }
      return Array.from(new Set(urls.filter((u) => !isInvalid(u))));
    }
    const cleaned = cleanSingleUrl(trimmed);
    return isInvalid(cleaned) ? [] : [cleaned];
  }
  return [];
}

function extractRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) {
    return result as Record<string, unknown>[];
  }
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as { rows?: unknown[] }).rows;
    if (Array.isArray(rows)) {
      return rows as Record<string, unknown>[];
    }
  }
  return [];
}

function extractPosterIdFromRow(r: Record<string, unknown>): string | null {
  const val =
    r.customer_id ??
    r.customerId ??
    r.client_id ??
    r.clientId ??
    r.user_id ??
    r.userId ??
    r.creator_id ??
    r.creatorId ??
    r.created_by ??
    r.createdBy ??
    r.poster_id ??
    r.posterId ??
    r.posted_by ??
    r.postedBy ??
    r.owner_id ??
    r.ownerId ??
    r.author_id ??
    r.authorId ??
    null;
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

const isGenericPlaceholder = (name: string | null | undefined): boolean => {
  if (!name) return true;
  const s = name.trim().toLowerCase();
  return (
    s === "" ||
    s === "client" ||
    s === "customer" ||
    s === "user" ||
    s === "verified client" ||
    s === "verified customer" ||
    s === "verified member" ||
    s === "anonymous"
  );
};

function getRejectionReasonLabel(reason: string | null | undefined): string {
  switch (reason) {
    case "price_too_high":
      return "Price exceeded client's target budget";
    case "timing_mismatch":
      return "Schedule or timing conflict";
    case "not_a_fit":
      return "Client indicated this task is not a fit";
    case "competitor_selected":
      return "Another tasker was hired for this job";
    case "other":
      return "Client requested adjusted terms";
    default:
      return "Offer was declined";
  }
}

// Request-scoped deduplicated task loader
const getTaskDetails = cache(async (id: string) => {
  if (!id || !UUID_REGEX.test(id)) {
    return null;
  }
  try {
    let raw: Record<string, unknown> | null = null;
    try {
      const taskResult = await db.execute(
        sql`SELECT * FROM tasks WHERE id = ${id} LIMIT 1`,
      );
      const taskRows = extractRows(taskResult);
      if (taskRows.length > 0) {
        raw = taskRows[0];
      }
    } catch (err) {
      console.warn("Task raw lookup error:", err);
      return null;
    }
    if (!raw) {
      return null;
    }

    const rawMediaSources = [
      raw.media_urls,
      raw.mediaUrls,
      raw.images,
      raw.attachments,
      raw.image_urls,
      raw.imageUrls,
      raw.media,
    ];
    const parsedMedia = parseMediaUrls(rawMediaSources);
    const resolvedCustomerId = extractPosterIdFromRow(raw);

    const directPosterName = (raw.customer_name ??
      raw.customerName ??
      raw.client_name ??
      raw.clientName ??
      raw.creator_name ??
      raw.creatorName ??
      raw.poster_name ??
      raw.posterName ??
      raw.user_name ??
      raw.userName ??
      null) as string | null;

    const directPosterAvatar = (raw.customer_image ??
      raw.customerImage ??
      raw.customer_avatar ??
      raw.client_image ??
      raw.clientImage ??
      raw.client_avatar ??
      raw.creator_image ??
      raw.creatorImage ??
      raw.poster_image ??
      raw.user_image ??
      null) as string | null;

    const taskStatus = String(raw.status || "open").toLowerCase();
    const isAssignedStatus = [
      "assigned",
      "in_progress",
      "submitted_for_completion",
      "completed",
    ].includes(taskStatus);

    const assignedTaskerId = (raw.assigned_tasker_id ??
      raw.assignedTaskerId ??
      raw.tasker_id ??
      raw.taskerId ??
      raw.assigned_to ??
      raw.assignedTo ??
      raw.assigned_user_id ??
      raw.assignedUserId ??
      raw.hired_tasker_id ??
      raw.hiredTaskerId ??
      null) as string | null;

    const assignedAppId = (raw.assigned_application_id ??
      raw.assignedApplicationId ??
      raw.application_id ??
      raw.applicationId ??
      raw.hired_application_id ??
      raw.hiredApplicationId ??
      raw.selected_application_id ??
      raw.selectedApplicationId ??
      null) as string | null;

    const extractPriceFromAppRow = (r: Record<string, unknown>): number => {
      const val =
        r.proposed_price ??
        r.proposedPrice ??
        r.quote_amount ??
        r.quoteAmount ??
        r.amount ??
        r.price ??
        r.bid_amount ??
        r.bidAmount ??
        r.bid ??
        r.offer_amount ??
        r.offerAmount ??
        r.proposed_amount ??
        r.proposedAmount ??
        r.agreed_price ??
        r.agreedPrice ??
        null;
      return toNaira(val as number | string | null);
    };

    let acceptedQuote: number | null = null;
    const rawAgreed =
      raw.agreed_price ??
      raw.agreedPrice ??
      raw.agreed_amount ??
      raw.agreedAmount ??
      raw.final_price ??
      raw.finalPrice ??
      raw.assigned_price ??
      raw.assignedPrice ??
      raw.contract_price ??
      raw.contractPrice ??
      raw.accepted_quote ??
      raw.acceptedQuote ??
      raw.accepted_price ??
      raw.acceptedPrice ??
      raw.accepted_bid ??
      raw.acceptedBid ??
      null;

    const taskAgreedPrice = toNaira(rawAgreed as number | string | null);
    if (taskAgreedPrice > 0) {
      acceptedQuote = taskAgreedPrice;
    }

    if (!acceptedQuote) {
      try {
        const appRes = await db.execute(
          sql`SELECT * FROM task_applications 
              WHERE task_id = ${id} 
                AND LOWER(status::text) IN ('accepted', 'hired', 'assigned', 'approved', 'selected', 'in_progress', 'completed', 'active') 
              ORDER BY updated_at DESC LIMIT 1`,
        );
        const appRows = extractRows(appRes);
        if (appRows.length > 0) {
          const num = extractPriceFromAppRow(appRows[0]);
          if (num > 0) acceptedQuote = num;
        }
      } catch {
        try {
          const fallbackAppRes = await db.execute(
            sql`SELECT * FROM applications 
                WHERE task_id = ${id} 
                  AND LOWER(status::text) IN ('accepted', 'hired', 'assigned', 'approved', 'selected', 'in_progress', 'completed', 'active') 
                ORDER BY updated_at DESC LIMIT 1`,
          );
          const appRows = extractRows(fallbackAppRes);
          if (appRows.length > 0) {
            const num = extractPriceFromAppRow(appRows[0]);
            if (num > 0) acceptedQuote = num;
          }
        } catch {
          // Non-fatal
        }
      }
    }

    if (!acceptedQuote && isAssignedStatus) {
      if (assignedAppId) {
        try {
          const appRes = await db.execute(
            sql`SELECT * FROM task_applications WHERE id = ${assignedAppId} LIMIT 1`,
          );
          const appRows = extractRows(appRes);
          if (appRows.length > 0) {
            const num = extractPriceFromAppRow(appRows[0]);
            if (num > 0) acceptedQuote = num;
          }
        } catch {
          try {
            const fallbackAppRes = await db.execute(
              sql`SELECT * FROM applications WHERE id = ${assignedAppId} LIMIT 1`,
            );
            const appRows = extractRows(fallbackAppRes);
            if (appRows.length > 0) {
              const num = extractPriceFromAppRow(appRows[0]);
              if (num > 0) acceptedQuote = num;
            }
          } catch {
            // Non-fatal
          }
        }
      }

      if (!acceptedQuote && assignedTaskerId) {
        try {
          const appRes = await db.execute(
            sql`SELECT * FROM task_applications 
                WHERE task_id = ${id} 
                  AND (tasker_id = ${assignedTaskerId} OR applicant_id = ${assignedTaskerId} OR user_id = ${assignedTaskerId}) 
                ORDER BY updated_at DESC LIMIT 1`,
          );
          const appRows = extractRows(appRes);
          if (appRows.length > 0) {
            const num = extractPriceFromAppRow(appRows[0]);
            if (num > 0) acceptedQuote = num;
          }
        } catch {
          try {
            const fallbackAppRes = await db.execute(
              sql`SELECT * FROM applications 
                  WHERE task_id = ${id} 
                    AND (tasker_id = ${assignedTaskerId} OR applicant_id = ${assignedTaskerId} OR user_id = ${assignedTaskerId}) 
                  ORDER BY updated_at DESC LIMIT 1`,
            );
            const appRows = extractRows(fallbackAppRes);
            if (appRows.length > 0) {
              const num = extractPriceFromAppRow(appRows[0]);
              if (num > 0) acceptedQuote = num;
            }
          } catch {
            // Non-fatal
          }
        }
      }
    }

    const task = {
      id: String(raw.id),
      customerId: resolvedCustomerId,
      categoryId: (raw.category_id ?? raw.categoryId ?? null) as string | null,
      title: String(raw.title || ""),
      description: String(raw.description || ""),
      budgetMin:
        raw.budget_min != null
          ? String(raw.budget_min)
          : raw.budgetMin != null
            ? String(raw.budgetMin)
            : raw.budget != null
              ? String(raw.budget)
              : null,
      budgetMax:
        raw.budget_max != null
          ? String(raw.budget_max)
          : raw.budgetMax != null
            ? String(raw.budgetMax)
            : raw.budget != null
              ? String(raw.budget)
              : null,
      budgetType: (raw.budget_type ?? raw.budgetType ?? null) as string | null,
      agreedPrice: acceptedQuote && acceptedQuote > 0 ? acceptedQuote : null,
      locationType: (raw.location_type ?? raw.locationType ?? null) as
        | string
        | null,
      state: (raw.state ?? null) as string | null,
      city: (raw.city ?? null) as string | null,
      lga: (raw.lga ?? raw.suburb ?? raw.area ?? null) as string | null,
      address: (raw.address ?? null) as string | null,
      status: String(raw.status || "open"),
      dueDate: raw.due_date
        ? new Date(raw.due_date as string | number | Date)
        : raw.dueDate
          ? new Date(raw.dueDate as string | number | Date)
          : null,
      urgency: String(raw.urgency || "normal"),
      mediaUrls: parsedMedia,
      images: parsedMedia,
      createdAt: raw.created_at
        ? new Date(raw.created_at as string | number | Date)
        : raw.createdAt
          ? new Date(raw.createdAt as string | number | Date)
          : new Date(),
      updatedAt: raw.updated_at
        ? new Date(raw.updated_at as string | number | Date)
        : raw.updatedAt
          ? new Date(raw.updatedAt as string | number | Date)
          : new Date(),
    };

    let customerName: string | null = null;
    let customerAvatar: string | null = directPosterAvatar;
    let customerCreatedAt: Date = task.createdAt;
    let customerLga: string | null = null;
    let customerCity: string | null = null;
    let customerState: string | null = null;

    if (task.customerId && UUID_REGEX.test(task.customerId)) {
      try {
        const [userRow] = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            image: users.image,
            createdAt: users.createdAt,
            rawUser: sql<Record<string, unknown> | null>`to_jsonb(users)`,
          })
          .from(users)
          .where(eq(users.id, task.customerId))
          .limit(1);

        if (userRow) {
          customerCreatedAt = userRow.createdAt;
          const rawU =
            userRow.rawUser && typeof userRow.rawUser === "object"
              ? userRow.rawUser
              : {};
          const fName = String(rawU.first_name || rawU.firstName || "").trim();
          const lName = String(rawU.last_name || rawU.lastName || "").trim();
          const full = String(rawU.full_name || rawU.fullName || "").trim();
          const dName = String(
            rawU.display_name || rawU.displayName || "",
          ).trim();
          const combined = [fName, lName].filter(Boolean).join(" ");
          let resolved = userRow.name?.trim() || full || combined || dName;
          if (isGenericPlaceholder(resolved) && userRow.email) {
            const emailPrefix = userRow.email
              .split("@")[0]
              .replace(/[._-]+/g, " ")
              .trim();
            if (!isGenericPlaceholder(emailPrefix)) {
              resolved = formatToTitleCase(emailPrefix);
            }
          }
          if (resolved && !isGenericPlaceholder(resolved)) {
            customerName = resolved;
          }
          const rawAvatar =
            userRow.image?.trim() ||
            String(
              rawU.avatar_url || rawU.avatarUrl || rawU.avatar || "",
            ).trim() ||
            null;
          if (rawAvatar) {
            customerAvatar = rawAvatar;
          }
        }

        try {
          const profileResult = await db.execute(
            sql`SELECT to_jsonb(profiles) as data FROM profiles WHERE user_id = ${task.customerId} OR id = ${task.customerId} LIMIT 1`,
          );
          const profileRows = extractRows(profileResult);
          if (profileRows.length > 0) {
            const prof = (profileRows[0].data || {}) as Record<string, unknown>;
            if (prof.lga) customerLga = String(prof.lga);
            if (prof.city) customerCity = String(prof.city);
            if (prof.state) customerState = String(prof.state);
            if (!customerName || isGenericPlaceholder(customerName)) {
              const pfName = String(
                prof.first_name || prof.firstName || "",
              ).trim();
              const plName = String(
                prof.last_name || prof.lastName || "",
              ).trim();
              const pFull = String(
                prof.full_name || prof.fullName || prof.name || "",
              ).trim();
              const pCombined = [pfName, plName].filter(Boolean).join(" ");
              const candidate = pFull || pCombined;
              if (candidate && !isGenericPlaceholder(candidate)) {
                customerName = candidate;
              }
            }
            if (!customerAvatar) {
              const pImg = String(
                prof.avatar_url ||
                  prof.avatarUrl ||
                  prof.image ||
                  prof.avatar ||
                  "",
              ).trim();
              if (pImg) customerAvatar = pImg;
            }
          }
        } catch {
          // Non-fatal
        }
      } catch (err) {
        console.warn("Non-fatal user fetch error in task detail:", err);
      }
    }

    const finalCustomerName =
      customerName ||
      (!isGenericPlaceholder(directPosterName) ? directPosterName : null) ||
      "Client Member";

    let category: {
      id: string;
      name: string;
      slug: string;
      icon: string | null;
    } | null = null;

    if (task.categoryId && UUID_REGEX.test(task.categoryId)) {
      try {
        const [catRow] = await db
          .select({
            id: categories.id,
            name: categories.name,
            slug: categories.slug,
            icon: categories.icon,
          })
          .from(categories)
          .where(eq(categories.id, task.categoryId))
          .limit(1);

        if (catRow) {
          category = catRow;
        }
      } catch (err) {
        console.warn("Non-fatal category fetch error:", err);
      }
    }

    let offersCount = 0;
    try {
      const countResult = await db.execute(
        sql`SELECT count(*)::int as count FROM task_applications WHERE task_id = ${id}`,
      );
      const rows = extractRows(countResult) as { count?: number }[];
      offersCount = Number(rows[0]?.count ?? 0);
    } catch {
      try {
        const fallbackCount = await db.execute(
          sql`SELECT count(*)::int as count FROM applications WHERE task_id = ${id}`,
        );
        const rows = extractRows(fallbackCount) as { count?: number }[];
        offersCount = Number(rows[0]?.count ?? 0);
      } catch {
        offersCount = 0;
      }
    }

    return {
      ...task,
      customer: {
        id: task.customerId,
        fullName: finalCustomerName,
        avatarUrl: customerAvatar,
        createdAt: customerCreatedAt,
        lga: customerLga,
        city: customerCity,
        state: customerState,
      },
      category,
      offersCount,
    };
  } catch (error) {
    console.error("Fatal task fetch error:", error);
    return null;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const task = await getTaskDetails(id);
  if (!task) {
    return {
      title: "Task Not Found — Task 4 Cash",
      description: "The requested task could not be found or has been removed.",
    };
  }

  const budgetInfo = formatTaskBudget(
    task.budgetMin,
    task.budgetMax,
    task.budgetType,
  );
  const location = resolveDisplayLocation(
    task.lga,
    task.city,
    task.state,
    task.locationType,
  );

  return {
    title: `${task.title} — ${location} | Task 4 Cash`,
    description: `${budgetInfo.primary}. ${task.description.slice(0, 140)}...`,
    openGraph: {
      title: `${task.title} — Task 4 Cash Nigeria`,
      description: task.description.slice(0, 160),
      type: "website",
      locale: "en_NG",
    },
    alternates: {
      canonical: `/tasks/${task.id}`,
    },
  };
}

async function TaskDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const task = await getTaskDetails(id);
  if (!task) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  const isOwner = Boolean(
    currentUser?.id && task.customerId && currentUser.id === task.customerId,
  );
  const clientTrust = task.customerId
    ? await getClientTrustProfile(task.customerId)
    : null;

  // Query current user's existing application (if logged in and not task owner)
  let userApplication: {
    id: string;
    status: string;
    proposedPrice: number;
    revisionCount: number;
    rejectionReason: string | null;
    rejectionFeedback: string | null;
    message: string | null;
    updatedAt: Date;
  } | null = null;

  if (currentUser?.id && !isOwner) {
    try {
      const appResult = await db.execute(
        sql`SELECT id, status, 
                   COALESCE(proposed_price, quote_amount, amount, price, 0) as proposed_price,
                   COALESCE(revision_count, 0) as revision_count,
                   rejection_reason,
                   rejection_feedback,
                   message,
                   updated_at
            FROM applications 
            WHERE task_id = ${task.id} 
              AND (tasker_id = ${currentUser.id} OR applicant_id = ${currentUser.id} OR user_id = ${currentUser.id})
            ORDER BY updated_at DESC
            LIMIT 1`,
      );
      const rows = extractRows(appResult);
      if (rows.length > 0) {
        const r = rows[0];
        userApplication = {
          id: String(r.id),
          status: String(r.status || "pending").toLowerCase(),
          proposedPrice: toNaira(r.proposed_price as number | string | null),
          revisionCount: Number(r.revision_count ?? 0),
          rejectionReason: r.rejection_reason
            ? String(r.rejection_reason)
            : null,
          rejectionFeedback: r.rejection_feedback
            ? String(r.rejection_feedback)
            : null,
          message: r.message ? String(r.message) : null,
          updatedAt: r.updated_at
            ? new Date(r.updated_at as string | number | Date)
            : new Date(),
        };
      }
    } catch {
      try {
        const fallbackResult = await db.execute(
          sql`SELECT id, status, 
                     COALESCE(proposed_price, quote_amount, amount, price, 0) as proposed_price,
                     COALESCE(revision_count, 0) as revision_count,
                     rejection_reason,
                     rejection_feedback,
                     message,
                     updated_at
              FROM task_applications 
              WHERE task_id = ${task.id} 
                AND (tasker_id = ${currentUser.id} OR applicant_id = ${currentUser.id} OR user_id = ${currentUser.id})
              ORDER BY updated_at DESC
              LIMIT 1`,
        );
        const rows = extractRows(fallbackResult);
        if (rows.length > 0) {
          const r = rows[0];
          userApplication = {
            id: String(r.id),
            status: String(r.status || "pending").toLowerCase(),
            proposedPrice: toNaira(r.proposed_price as number | string | null),
            revisionCount: Number(r.revision_count ?? 0),
            rejectionReason: r.rejection_reason
              ? String(r.rejection_reason)
              : null,
            rejectionFeedback: r.rejection_feedback
              ? String(r.rejection_feedback)
              : null,
            message: r.message ? String(r.message) : null,
            updatedAt: r.updated_at
              ? new Date(r.updated_at as string | number | Date)
              : new Date(),
          };
        }
      } catch {
        // Non-fatal
      }
    }
  }

  let relatedTasks: Array<{
    id: string;
    title: string;
    description: string;
    budgetMin: string | null;
    budgetMax: string | null;
    locationDisplay: string;
    city: string | null;
    status: string;
    urgency: string;
    mediaUrls: string[];
    images: string[];
    createdAt: Date;
    categoryName: string | null;
    categorySlug: string | null;
    creatorName: string;
    creatorImage: string | null;
    creatorIsVerified: boolean;
    customer: {
      id: string | null;
      name: string;
      fullName: string;
      avatarUrl: string | null;
      image: string | null;
    };
  }> = [];

  if (task.categoryId && UUID_REGEX.test(task.categoryId)) {
    try {
      const relRowsRaw = await db.execute(
        sql`SELECT * FROM tasks 
            WHERE category_id = ${task.categoryId} 
              AND id != ${task.id} 
              AND (status IS NULL OR status::text = 'open' OR status::text = 'OPEN')
            ORDER BY created_at DESC 
            LIMIT 4`,
      );
      const rows = extractRows(relRowsRaw);
      const relPosterIds = Array.from(
        new Set(
          rows
            .map((r) => extractPosterIdFromRow(r))
            .filter((pid): pid is string =>
              Boolean(pid && UUID_REGEX.test(pid)),
            ),
        ),
      );

      const relUserMap = new Map<
        string,
        { name: string; image: string | null; isVerified: boolean }
      >();

      if (relPosterIds.length > 0) {
        try {
          const foundUsers = await db
            .select({
              id: users.id,
              name: users.name,
              email: users.email,
              image: users.image,
              rawUser: sql<Record<string, unknown> | null>`to_jsonb(users)`,
            })
            .from(users)
            .where(inArray(users.id, relPosterIds));

          for (const u of foundUsers) {
            const rawU =
              u.rawUser && typeof u.rawUser === "object" ? u.rawUser : {};
            const fName = String(rawU.first_name || rawU.firstName || "").trim();
            const lName = String(rawU.last_name || rawU.lastName || "").trim();
            const full = String(rawU.full_name || rawU.fullName || "").trim();
            const dName = String(
              rawU.display_name || rawU.displayName || "",
            ).trim();
            const combined = [fName, lName].filter(Boolean).join(" ");
            let resolvedName = u.name?.trim() || full || combined || dName;
            if (isGenericPlaceholder(resolvedName) && u.email) {
              const emailPrefix = u.email
                .split("@")[0]
                .replace(/[._-]+/g, " ")
                .trim();
              if (!isGenericPlaceholder(emailPrefix)) {
                resolvedName = formatToTitleCase(emailPrefix);
              }
            }
            const avatar =
              u.image?.trim() ||
              String(
                rawU.avatar_url || rawU.avatarUrl || rawU.avatar || "",
              ).trim() ||
              null;
            if (resolvedName && !isGenericPlaceholder(resolvedName)) {
              relUserMap.set(u.id, {
                name: resolvedName,
                image: avatar,
                isVerified: false,
              });
            }
          }
        } catch (err) {
          console.warn("Non-fatal user lookup error in related tasks:", err);
        }

        try {
          const profResults = await db.execute(
            sql`SELECT to_jsonb(profiles) as data FROM profiles WHERE user_id = ANY(${relPosterIds}::uuid[]) OR id = ANY(${relPosterIds}::uuid[])`,
          );
          const profRows = extractRows(profResults);
          for (const pr of profRows) {
            const prof = (pr.data || {}) as Record<string, unknown>;
            const uid = String(prof.user_id || prof.userId || prof.id || "");
            if (!uid) continue;
            const pfName = String(
              prof.first_name || prof.firstName || "",
            ).trim();
            const plName = String(
              prof.last_name || prof.lastName || "",
            ).trim();
            const pFull = String(
              prof.full_name || prof.fullName || prof.name || "",
            ).trim();
            const pCombined = [pfName, plName].filter(Boolean).join(" ");
            const candidate = pFull || pCombined;
            const pImg = String(
              prof.avatar_url ||
                prof.avatarUrl ||
                prof.image ||
                prof.avatar ||
                "",
            ).trim();
            const isVerified = Boolean(
              prof.is_verified ||
                prof.isVerified ||
                prof.id_verified ||
                prof.idVerified,
            );
            const existing = relUserMap.get(uid);
            if (!existing) {
              if (candidate && !isGenericPlaceholder(candidate)) {
                relUserMap.set(uid, {
                  name: candidate,
                  image: pImg || null,
                  isVerified,
                });
              }
            } else {
              if (
                isGenericPlaceholder(existing.name) &&
                candidate &&
                !isGenericPlaceholder(candidate)
              ) {
                existing.name = candidate;
              }
              if (!existing.image && pImg) {
                existing.image = pImg;
              }
              if (isVerified) {
                existing.isVerified = true;
              }
            }
          }
        } catch {
          // Non-fatal
        }
      }

      relatedTasks = rows.map((r) => {
        const rawRelMedia = [
          r.media_urls,
          r.mediaUrls,
          r.images,
          r.attachments,
          r.image_urls,
          r.imageUrls,
          r.media,
        ];
        const mediaList = parseMediaUrls(rawRelMedia);
        const created = r.created_at ?? r.createdAt;
        const relLga = (r.lga ?? r.suburb ?? r.area ?? null) as string | null;
        const relCity = (r.city ?? null) as string | null;
        const relState = (r.state ?? null) as string | null;
        const relLocType = (r.location_type ?? r.locationType ?? null) as
          | string
          | null;
        const resolvedCardLocation = resolveDisplayLocation(
          relLga,
          relCity,
          relState,
          relLocType,
        );
        const posterId = extractPosterIdFromRow(r);
        const directPosterName = (r.customer_name ??
          r.customerName ??
          r.client_name ??
          r.clientName ??
          r.creator_name ??
          r.creatorName ??
          r.poster_name ??
          r.posterName ??
          r.user_name ??
          r.userName ??
          null) as string | null;
        const directPosterImage = (r.customer_image ??
          r.customerImage ??
          r.customer_avatar ??
          r.client_image ??
          r.clientImage ??
          r.client_avatar ??
          r.creator_image ??
          r.creatorImage ??
          r.poster_image ??
          r.user_image ??
          null) as string | null;

        const userInfo = posterId ? relUserMap.get(posterId) : null;
        const creatorName =
          userInfo?.name ||
          (!isGenericPlaceholder(directPosterName) ? directPosterName : null) ||
          "Client Member";
        const creatorImage = userInfo?.image || directPosterImage || null;
        const creatorIsVerified = userInfo?.isVerified ?? false;

        return {
          id: String(r.id),
          title: String(r.title || ""),
          description: String(r.description || ""),
          budgetMin:
            r.budget_min != null
              ? String(r.budget_min)
              : r.budgetMin != null
                ? String(r.budgetMin)
                : r.budget != null
                  ? String(r.budget)
                  : null,
          budgetMax:
            r.budget_max != null
              ? String(r.budget_max)
              : r.budgetMax != null
                ? String(r.budgetMax)
                : r.budget != null
                  ? String(r.budget)
                  : null,
          locationDisplay: resolvedCardLocation,
          city: (r.city ?? null) as string | null,
          status: String(r.status || "open"),
          urgency: String(r.urgency || "normal"),
          mediaUrls: mediaList,
          images: mediaList,
          createdAt: created
            ? new Date(created as string | number | Date)
            : new Date(),
          categoryName: task.category?.name ?? null,
          categorySlug: task.category?.slug ?? null,
          creatorName,
          creatorImage,
          creatorIsVerified,
          customer: {
            id: posterId,
            name: creatorName,
            fullName: creatorName,
            avatarUrl: creatorImage,
            image: creatorImage,
          },
        };
      });
    } catch {
      relatedTasks = [];
    }
  }

  const rawBudget = formatTaskBudget(
    task.budgetMin,
    task.budgetMax,
    task.budgetType,
  );

  const isAssignedOrHired =
    ["assigned", "in_progress", "submitted_for_completion", "completed"].includes(
      task.status.toLowerCase(),
    ) || Boolean(task.agreedPrice && task.agreedPrice > 0);

  const resolvedPrice =
    task.agreedPrice && task.agreedPrice > 0
      ? task.agreedPrice
      : isAssignedOrHired
        ? (rawBudget.minNum > 0 ? rawBudget.minNum : rawBudget.maxNum)
        : null;

  const hasAgreedPrice = Boolean(
    isAssignedOrHired && resolvedPrice && resolvedPrice > 0,
  );

  const activeAmount = hasAgreedPrice
    ? resolvedPrice!
    : (rawBudget.minNum > 0 ? rawBudget.minNum : rawBudget.maxNum);

  // Escrow platform calculations (10% fee, 90% payout)
  const escrowFee = hasAgreedPrice
    ? Math.round(activeAmount * PLATFORM_FEE_RATE)
    : 0;
  const netPayout = hasAgreedPrice ? activeAmount - escrowFee : 0;

  const clientLocationLabel = resolveDisplayLocation(
    task.customer.lga,
    task.customer.city,
    task.customer.state,
    null,
  );
  const bentoLocationLabel = resolveDisplayLocation(
    task.lga,
    task.city,
    task.state,
    task.locationType,
  );

  const now = new Date();
  let safeMemberDate = new Date(task.customer.createdAt);
  if (isNaN(safeMemberDate.getTime()) || safeMemberDate > now) {
    safeMemberDate = now;
  }

  const isTaskOpen = task.status.toLowerCase() === "open" && !isAssignedOrHired;

  // Application Revision Lifecycle State Calculations
  const appStatus = userApplication?.status;
  const isUserPending = appStatus === "pending";
  const isUserAccepted = appStatus === "accepted";
  const isUserRejected =
    appStatus === "rejected" || appStatus === "declined";
  const isPermanentlyDeclined =
    isUserRejected &&
    (userApplication?.rejectionReason === "not_a_fit" ||
      userApplication?.rejectionReason === "competitor_selected" ||
      userApplication?.rejectionReason === "declined_permanently");
  const isRevisionCapped =
    isUserRejected &&
    !isPermanentlyDeclined &&
    (userApplication?.revisionCount ?? 0) >= MAX_REVISIONS;
  const canRevise =
    isTaskOpen &&
    isUserRejected &&
    !isPermanentlyDeclined &&
    !isRevisionCapped &&
    (userApplication?.revisionCount ?? 0) < MAX_REVISIONS;
  const remainingRevisions = userApplication
    ? Math.max(0, MAX_REVISIONS - userApplication.revisionCount)
    : MAX_REVISIONS;

  // Enriched SEO Structured Data (JobPosting / Service)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: task.title,
    description: task.description,
    datePosted: task.createdAt.toISOString(),
    validThrough: task.dueDate ? task.dueDate.toISOString() : undefined,
    employmentType: "CONTRACTOR",
    hiringOrganization: {
      "@type": "Organization",
      name: "Task 4 Cash Nigeria",
      sameAs: "https://task4cash.com",
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: task.city || task.lga || "Lagos",
        addressRegion: task.state || "Lagos",
        addressCountry: "NG",
      },
    },
    ...(activeAmount > 0
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "NGN",
            value: {
              "@type": "QuantitativeValue",
              value: activeAmount,
              unitText: task.budgetType === "hourly" ? "HOUR" : "TOTAL",
            },
          },
        }
      : {}),
  };

  return (
    <div className="min-h-dvh bg-slate-50/80 text-slate-900 antialiased pb-16 dark:bg-navy-950 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sticky Breadcrumb Bar */}
      <nav
        aria-label="Breadcrumb navigation"
        className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/95"
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/tasks"
            className="group inline-flex min-h-11 items-center gap-2 text-xs font-bold text-slate-700 transition-colors hover:text-emerald-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg dark:text-slate-300 dark:hover:text-emerald-400"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>Browse All Tasks</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Ref:
            </span>
            <code className="rounded-md border border-slate-200 bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-slate-800 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-200">
              #{task.id.slice(0, 8).toUpperCase()}
            </code>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Main Left Content Area */}
          <div className="space-y-5 lg:col-span-8 min-w-0">
            {/* Tasker Offer Status Alert Banner (if applied) */}
            {userApplication && !isOwner && (
              <aside
                aria-label="Application status message"
                className={`rounded-2xl border p-4 sm:p-5 shadow-xs transition-all ${
                  isUserAccepted
                    ? "border-emerald-300 bg-emerald-50/90 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : isUserPending
                      ? "border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
                      : canRevise
                        ? "border-indigo-200 bg-indigo-50/90 text-indigo-950 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-200"
                        : "border-slate-200 bg-slate-100/90 text-slate-800 dark:border-navy-700 dark:bg-navy-900/80 dark:text-slate-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  {isUserAccepted ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : isUserPending ? (
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  ) : canRevise ? (
                    <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                  )}
                  <div className="flex-1 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm">
                        {isUserAccepted
                          ? "Your Offer Was Accepted!"
                          : isUserPending
                            ? "Your Offer is Under Client Review"
                            : canRevise
                              ? `Previous Offer Declined — Counter-Offer Available (${remainingRevisions} of ${MAX_REVISIONS} Revisions Left)`
                              : isRevisionCapped
                                ? "Revision Limit Reached (2 of 2 Counter-Offers Used)"
                                : isPermanentlyDeclined
                                  ? "Offer Declined (Not Eligible for Counter-Offer)"
                                  : "Application Status Update"}
                      </span>
                      <span className="font-mono font-bold text-xs bg-white/80 px-2 py-0.5 rounded-md dark:bg-navy-800/80">
                        Offered: {formatNaira(userApplication.proposedPrice)}
                      </span>
                    </div>
                    {isUserPending && (
                      <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                        You proposed {formatNaira(userApplication.proposedPrice)}.
                        Estimated 90% net payout:{" "}
                        <strong className="text-slate-900 dark:text-white">
                          {formatNaira(
                            Math.round(
                              userApplication.proposedPrice *
                                TASKER_PAYOUT_RATE,
                            ),
                          )}
                        </strong>{" "}
                        (after standard 10% platform protection fee). You can
                        modify your proposal freely before the client hires.
                      </p>
                    )}
                    {canRevise && (
                      <div className="space-y-2 pt-1">
                        <p className="leading-relaxed">
                          <strong>Reason:</strong>{" "}
                          {getRejectionReasonLabel(
                            userApplication.rejectionReason,
                          )}
                          . The client declined your quote of{" "}
                          {formatNaira(userApplication.proposedPrice)}, but left
                          the task open for counter-offers.
                        </p>
                        {userApplication.rejectionFeedback && (
                          <div className="rounded-xl border border-indigo-100 bg-white/80 p-3 font-medium italic text-slate-700 shadow-2xs dark:border-navy-700 dark:bg-navy-900/70 dark:text-slate-300">
                            &ldquo;
                            {maskContactInfo(userApplication.rejectionFeedback)}
                            &rdquo;
                          </div>
                        )}
                        <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          Submit an adjusted quote on budget or timeline to
                          re-enter client consideration.
                        </p>
                      </div>
                    )}
                    {isRevisionCapped && (
                      <p className="leading-relaxed opacity-90">
                        You have submitted the maximum allowed {MAX_REVISIONS}{" "}
                        revisions for this task. You cannot submit further
                        counter-offers.
                      </p>
                    )}
                    {isPermanentlyDeclined && (
                      <p className="leading-relaxed opacity-90">
                        {userApplication.rejectionReason ===
                        "competitor_selected"
                          ? "Another tasker was selected for this job. Your offer has been closed."
                          : "The client marked this task as not a fit for your current skill or profile. Counter-offers are disabled."}
                      </p>
                    )}
                  </div>
                </div>
              </aside>
            )}

            {/* Header Card */}
            <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-navy-800 dark:bg-navy-900">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold capitalize tracking-wide ${
                    isTaskOpen
                      ? "border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : task.status.toLowerCase() === "in_progress" ||
                          task.status.toLowerCase() === "assigned"
                        ? "border border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300"
                        : "border border-slate-200 bg-slate-100 text-slate-700 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
                  {task.status.replace("_", " ")}
                </span>

                {task.category && (
                  <Link
                    href={`/categories/${task.category.slug}`}
                    className="inline-flex min-h-7 items-center rounded-full border border-emerald-200 bg-emerald-50/60 px-3 py-1 text-xs font-bold text-emerald-800 transition-colors hover:border-emerald-500 hover:text-emerald-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300"
                  >
                    {task.category.name}
                  </Link>
                )}

                {(task.urgency === "high" || task.urgency === "urgent") && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300">
                    <Flame className="h-3.5 w-3.5" />
                    Urgent Task
                  </span>
                )}

                <span className="ml-auto flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {format(new Date(task.createdAt), "d MMM, yyyy")}
                </span>
              </div>

              <h1 className="mt-4 text-xl font-black tracking-tight text-slate-900 sm:text-2xl lg:text-3xl dark:text-white leading-snug">
                {task.title}
              </h1>

              {/* Client Info Bar with Dynamic Verification Badge */}
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-navy-800 dark:text-slate-300">
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-emerald-100 font-bold text-xs text-emerald-800 shadow-2xs dark:border-navy-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {task.customer.avatarUrl ? (
                    <Image
                      src={task.customer.avatarUrl}
                      alt={task.customer.fullName}
                      width={32}
                      height={32}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>
                      {(task.customer.fullName || "M").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <span>Posted by</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {task.customer.fullName}
                </span>
                <ClientTrustBadge
                  trustTier={mapToBadgeTier(clientTrust?.trustTier)}
                  totalTasksPosted={clientTrust?.totalTasksPosted}
                  totalSpentNgn={clientTrust?.totalSpentNgn}
                  size="sm"
                  showStats={false}
                />
              </div>
            </article>

            {/* Bento Metrics (Semantic Definition List) */}
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-navy-800 dark:bg-navy-900">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Location</span>
                </dt>
                <dd className="mt-1.5 truncate text-xs sm:text-sm font-bold text-slate-900 capitalize dark:text-white">
                  {bentoLocationLabel}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-navy-800 dark:bg-navy-900">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Timeline</span>
                </dt>
                <dd className="mt-1.5 truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  {task.dueDate
                    ? format(new Date(task.dueDate), "MMM d, yyyy")
                    : "Flexible"}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-navy-800 dark:bg-navy-900">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Send className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Pipeline</span>
                </dt>
                <dd className="mt-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  {task.offersCount}{" "}
                  {task.offersCount === 1 ? "Offer" : "Offers"}
                </dd>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Protection</span>
                </dt>
                <dd className="mt-1.5 text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  Escrow Protected
                </dd>
              </div>
            </dl>

            {/* Task Scope & Description Section */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm sm:text-base font-bold text-slate-900 dark:border-navy-800 dark:text-white">
                <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Task Scope & Work Requirements
              </h2>
              <div className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200">
                {maskContactInfo(task.description) ||
                  "No specific details provided."}
              </div>

              {task.locationType === "physical" && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-navy-700 dark:bg-navy-950/60">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Physical Job Location:{" "}
                    </span>
                    {bentoLocationLabel}
                  </div>
                </div>
              )}

              {task.mediaUrls && task.mediaUrls.length > 0 && (
                <div className="border-t border-slate-100 pt-5 dark:border-navy-800">
                  <TaskMediaGallery mediaUrls={task.mediaUrls} />
                </div>
              )}
            </section>

            {/* Related Tasks Feed */}
            {relatedTasks.length > 0 && (
              <section className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    Similar Jobs in {task.category?.name || "This Category"}
                  </h3>
                  {task.category && (
                    <Link
                      href={`/categories/${task.category.slug}`}
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-emerald-600 transition-colors hover:text-emerald-700 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
                    >
                      Browse category <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {relatedTasks.map((relTask) => (
                    <div key={relTask.id} className="min-w-0 w-full">
                      <TaskCard
                        id={relTask.id}
                        title={relTask.title}
                        description={relTask.description}
                        budgetMin={relTask.budgetMin}
                        budgetMax={relTask.budgetMax}
                        city={relTask.locationDisplay || relTask.city}
                        status={relTask.status}
                        publishedAt={relTask.createdAt}
                        mediaUrls={relTask.mediaUrls}
                        images={relTask.mediaUrls}
                        categoryName={relTask.categoryName}
                        creatorName={relTask.creatorName}
                        creatorImage={relTask.creatorImage}
                        creatorIsVerified={relTask.creatorIsVerified}
                        client={{
                          id: relTask.customer.id ?? undefined,
                          name: relTask.creatorName,
                          fullName: relTask.creatorName,
                          image: relTask.creatorImage ?? undefined,
                          avatarUrl: relTask.creatorImage ?? undefined,
                          isVerified: relTask.creatorIsVerified,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sticky Sidebar */}
          <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-20">
            {/* Price & Budget Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {hasAgreedPrice ? "Agreed Job Price" : "Client Budget"}
                </span>
                {hasAgreedPrice && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" /> Hired Bid
                  </span>
                )}
              </div>

              <div className="mt-2">
                <div className="font-mono text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  {hasAgreedPrice
                    ? formatNaira(activeAmount)
                    : rawBudget.primary}
                </div>
                {hasAgreedPrice ? (
                  rawBudget.primary &&
                  rawBudget.minNum > 0 &&
                  rawBudget.minNum !== activeAmount ? (
                    <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Original Client Budget:{" "}
                      <span className="line-through">{rawBudget.primary}</span>
                    </p>
                  ) : (
                    <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Agreed Contract Total
                    </p>
                  )
                ) : (
                  rawBudget.sub && (
                    <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {rawBudget.sub}
                    </p>
                  )
                )}
              </div>

              {/* Escrow Breakdown Box */}
              {hasAgreedPrice ? (
                <dl className="mt-4 rounded-xl border border-slate-200/90 bg-slate-50/80 p-4 space-y-2.5 text-xs dark:border-navy-700 dark:bg-navy-950/60">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <dt>Agreed Contract Bid:</dt>
                    <dd className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatNaira(activeAmount)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <dt className="flex items-center gap-1.5">
                      <Coins className="h-4 w-4 text-slate-400" />
                      Platform Escrow Fee (10%):
                    </dt>
                    <dd className="font-mono font-bold text-rose-600 dark:text-rose-400">
                      -{formatNaira(escrowFee)}
                    </dd>
                  </div>
                  <div className="border-t border-slate-200 pt-2.5 flex items-center justify-between font-bold dark:border-navy-700">
                    <dt className="text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Wallet className="h-4 w-4" />
                      Net Tasker Payout (90%):
                    </dt>
                    <dd className="font-mono text-sm text-emerald-700 dark:text-emerald-400">
                      {formatNaira(netPayout)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <div className="mt-4 rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 space-y-1 text-xs text-slate-600 dark:border-navy-700 dark:bg-navy-950/60 dark:text-slate-300">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    Transparent 10% Escrow Protection
                  </div>
                  <p className="leading-relaxed">
                    Taskers receive exactly 90% net take-home payout after the
                    10% platform protection fee upon completed work verification.
                  </p>
                </div>
              )}

              {/* Action Button Section */}
              <div className="mt-5 space-y-3">
                {isOwner ? (
                  <div className="space-y-2">
                    <Link
                      href={`/my-tasks/${task.id}`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span>Manage Task & Applicants</span>
                    </Link>
                    <Link
                      href={`/tasks/${task.id}/edit`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs sm:text-sm font-bold text-slate-800 transition-all hover:bg-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-200"
                    >
                      <Edit3 className="h-4 w-4" />
                      <span>Edit Task Details</span>
                    </Link>
                  </div>
                ) : isUserAccepted ? (
                  <div className="space-y-2">
                    <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs sm:text-sm font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>You Were Hired for this Task!</span>
                    </div>
                  </div>
                ) : isUserPending ? (
                  <div className="space-y-2">
                    <Link
                      href={`/tasks/${task.id}/make-offer`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-all hover:bg-amber-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-[0.98]"
                    >
                      <Edit3 className="h-4 w-4" />
                      <span>
                        Modify Pending Offer ({formatNaira(userApplication?.proposedPrice)})
                      </span>
                    </Link>
                  </div>
                ) : canRevise ? (
                  <div className="space-y-2">
                    <Link
                      href={`/tasks/${task.id}/make-offer`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>
                        Submit Revised Offer ({remainingRevisions}/{MAX_REVISIONS} Left)
                      </span>
                    </Link>
                  </div>
                ) : isRevisionCapped ? (
                  <div className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs sm:text-sm font-bold text-slate-500 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-400">
                    <Lock className="h-4 w-4" />
                    <span>Revision Limit Reached ({MAX_REVISIONS}/{MAX_REVISIONS})</span>
                  </div>
                ) : isPermanentlyDeclined ? (
                  <div className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs sm:text-sm font-bold text-slate-500 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-400">
                    <Lock className="h-4 w-4" />
                    <span>Offer Closed (Not Eligible)</span>
                  </div>
                ) : isTaskOpen ? (
                  <Link
                    href={`/tasks/${task.id}/make-offer`}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-all hover:bg-emerald-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.98]"
                  >
                    <Send className="h-4 w-4" />
                    <span>Make an Offer on this Task</span>
                  </Link>
                ) : (
                  <div className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs sm:text-sm font-bold text-slate-500 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-400">
                    <Lock className="h-4 w-4" />
                    <span className="capitalize">
                      Applications Closed ({task.status.replace("_", " ")})
                    </span>
                  </div>
                )}

                <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Escrow Guaranteed Payment</span>
                </div>
              </div>
            </div>

            {/* About the Client Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-navy-800 dark:bg-navy-900 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                About the Client
              </h3>

              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-emerald-100 font-bold text-base text-emerald-800 shadow-2xs dark:border-navy-700 dark:bg-emerald-950 dark:text-emerald-200">
                  {task.customer.avatarUrl ? (
                    <Image
                      src={task.customer.avatarUrl}
                      alt={task.customer.fullName}
                      width={48}
                      height={48}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>
                      {(task.customer.fullName || "M").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {task.customer.fullName}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Member since {format(safeMemberDate, "MMMM yyyy")}
                  </p>
                </div>
              </div>

              {/* Dynamic Trust Badge with stats */}
              <div className="pt-1">
                <ClientTrustBadge
                  trustTier={mapToBadgeTier(clientTrust?.trustTier)}
                  totalTasksPosted={clientTrust?.totalTasksPosted}
                  totalSpentNgn={clientTrust?.totalSpentNgn}
                  size="md"
                  showStats={true}
                />
              </div>

              {/* Verification & Location Checklist */}
              <dl className="space-y-2.5 border-t border-slate-100 pt-3.5 text-xs dark:border-navy-800">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <dt className="font-medium flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-slate-400" />
                    Escrow Track Record
                  </dt>
                  <dd>
                    {clientTrust?.isPaymentVerified ? (
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Funded Tasks
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        Funded on Offer Acceptance
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <dt className="font-medium flex items-center gap-1.5">
                    <PhoneCall className="w-4 h-4 text-slate-400" />
                    Phone Contact
                  </dt>
                  <dd>
                    {clientTrust?.isPhoneVerified ? (
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        Not Added
                      </span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <dt className="font-medium flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    Base Location
                  </dt>
                  <dd className="font-bold text-slate-900 capitalize dark:text-white truncate max-w-40 text-right text-xs">
                    {clientLocationLabel}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Escrow Reassurance Shield */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-2 text-xs dark:border-navy-800 dark:bg-navy-900">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Task 4 Cash Safe Pay Shield</span>
              </div>
              <p className="leading-relaxed font-medium text-slate-600 dark:text-slate-300">
                Never accept off-platform payments, direct bank transfers, or cash
                before job completion. Task funds are securely held in Paystack
                escrow until you verify completed work.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function TaskDetailSkeleton() {
  return (
    <div className="min-h-dvh bg-slate-50/80 animate-pulse pb-16 dark:bg-navy-950">
      <div className="h-14 border-b border-slate-200/80 bg-white/95 dark:border-navy-800 dark:bg-navy-900/95" />
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="h-44 rounded-2xl bg-white p-6 shadow-xs dark:bg-navy-900" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="h-20 rounded-2xl bg-white shadow-xs dark:bg-navy-900" />
              <div className="h-20 rounded-2xl bg-white shadow-xs dark:bg-navy-900" />
              <div className="h-20 rounded-2xl bg-white shadow-xs dark:bg-navy-900" />
              <div className="h-20 rounded-2xl bg-white shadow-xs dark:bg-navy-900" />
            </div>
            <div className="h-72 rounded-2xl bg-white p-6 shadow-xs dark:bg-navy-900" />
          </div>
          <div className="space-y-5 lg:col-span-4">
            <div className="h-64 rounded-2xl bg-white p-6 shadow-xs dark:bg-navy-900" />
            <div className="h-56 rounded-2xl bg-white p-6 shadow-xs dark:bg-navy-900" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TaskDetailSkeleton />}>
      <TaskDetailContent params={params} />
    </Suspense>
  );
}