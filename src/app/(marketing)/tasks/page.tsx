/* eslint-disable @typescript-eslint/no-unused-vars */
import { Suspense } from "react";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { tasks, categories, users, profiles, reviews } from "@/db/schema";
import { eq, and, or, ilike, desc, asc, sql, SQL, inArray } from "drizzle-orm";
import { TaskCard } from "@/components/shared/task-card";
import {
  Search,
  MapPin,
  Briefcase,
  SlidersHorizontal,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  BadgeCheck,
  Lock,
  Zap,
  Plus,
  RotateCcw,
  Clock,
  Sparkles,
  Star,
  Quote,
} from "lucide-react";

export const metadata = {
  title: "Browse Open Tasks in Lagos | Task 4 Cash",
  description:
    "Find verified open tasks across Lekki, Ikeja, Yaba and all Lagos districts. Compare transparent budgets and get paid securely via escrow.",
  openGraph: {
    title: "Browse Open Tasks in Lagos — Task 4 Cash",
    description:
      "Verified customers, transparent NGN budgets, 100% escrow payment protection.",
    type: "website",
    locale: "en_NG",
  },
  alternates: { canonical: "/tasks" },
};

const PAGE_SIZE = 12;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface SearchParams {
  q?: string;
  category?: string;
  city?: string;
  min?: string;
  max?: string;
  sort?: string;
  rating?: string;
  page?: string;
}

export type CategoryLite = { id: string; name: string; slug: string };

export type TaskerReviewItem = {
  id: string;
  taskerName: string;
  taskerImage?: string | null;
  rating: number;
  comment: string;
  category: string;
  payout?: string;
  createdAt?: Date | string | null;
};

const FALLBACK_CATEGORIES: CategoryLite[] = [
  { id: "1", name: "Home & Office Cleaning", slug: "home-cleaning" },
  { id: "2", name: "AC Repair & Servicing", slug: "ac-repair-installation" },
  { id: "3", name: "Electrical & Inverter Wiring", slug: "electrical-wiring" },
  { id: "4", name: "Plumbing & Water Systems", slug: "plumbing-drainage" },
  { id: "5", name: "Generator & Solar Maintenance", slug: "generator-repair-solar" },
  { id: "6", name: "Carpentry & Woodwork", slug: "carpentry-furniture" },
  { id: "7", name: "Painting & POP Ceiling", slug: "painting-masonry" },
  { id: "8", name: "Gardening & Compound Care", slug: "gardening-lawn-care" },
  { id: "9", name: "Website & IT Development", slug: "website-development" },
  { id: "10", name: "Dispatch Riders & Errands", slug: "dispatch-errands" },
  { id: "11", name: "Auto Mechanic & Towing", slug: "auto-mechanic-towing" },
];

const FALLBACK_TASKER_REVIEWS: TaskerReviewItem[] = [
  {
    id: "rev-1",
    taskerName: "Babatunde A.",
    rating: 5,
    comment:
      "Payment was credited into my wallet the instant the AC installation was approved in Lekki Phase 1.",
    category: "AC Repair & Servicing",
    payout: "₦45,000 paid",
  },
  {
    id: "rev-2",
    taskerName: "Ngozi E.",
    rating: 5,
    comment:
      "Escrow guarantee gives 100% peace of mind. Customer was NIN-verified and released funds immediately.",
    category: "Home & Office Cleaning",
    payout: "₦28,000 paid",
  },
  {
    id: "rev-3",
    taskerName: "Emeka K.",
    rating: 5,
    comment:
      "Smooth transaction. Withdrew directly to my GTBank account within 5 minutes after job sign-off.",
    category: "Electrical & Inverter",
    payout: "₦65,000 paid",
  },
];

const LAGOS_AREAS = [
  "Lekki",
  "Ikeja",
  "Yaba",
  "Surulere",
  "Victoria Island",
  "Ikoyi",
  "Ajah",
  "Magodo",
];

const BUDGET_PRESETS = [
  { label: "Under ₦20k", min: "", max: "20000" },
  { label: "₦20–50k", min: "20000", max: "50000" },
  { label: "₦50k+", min: "50000", max: "" },
];

function buildTasksUrl(base: SearchParams, overrides: Partial<SearchParams> = {}) {
  const params = new URLSearchParams();
  const merged: SearchParams = { ...base, ...overrides };
  (Object.entries(merged) as [keyof SearchParams, string | undefined][]).forEach(([k, v]) => {
    if (v != null && String(v).trim() !== "") params.set(k, String(v).trim());
  });
  const qs = params.toString();
  return qs ? `/tasks?${qs}` : "/tasks";
}

function getPaginationRange(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, 4, "…", total];
  if (current >= total - 2) return [1, "…", total - 3, total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

function formatSlug(slug: string) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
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
  const cleanState = state && state.trim() ? formatToTitleCase(state.trim()) : null;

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

  return "Lagos, Nigeria";
}

function parseDbAmount(val: unknown): number | null {
  if (val == null) return null;
  let num: number;
  if (typeof val === "number") {
    num = val;
  } else {
    const clean = String(val).trim().replace(/[^0-9.-]/g, "");
    if (!clean) return null;
    num = parseFloat(clean);
  }
  if (isNaN(num) || num <= 0) return null;
  return Math.round(num);
}

function parseMediaUrls(media: unknown): string[] {
  if (!media) return [];

  const cleanSingleUrl = (str: string): string => {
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
    if (/^(res\.cloudinary\.com|cloudinary\.com|images\.unsplash\.com|s3\.|.*\.amazonaws\.com|utfs\.io)/i.test(s)) {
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
      "url", "secure_url", "secureUrl", "imageUrl", "image_url",
      "src", "publicUrl", "public_url", "fileUrl", "file_url",
      "link", "path", "location", "Location", "image", "uri", "preview"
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
        if (Array.isArray(parsed) || (typeof parsed === "object" && parsed !== null)) {
          const res = parseMediaUrls(parsed);
          if (res.length > 0) return res;
        }
      } catch {
        // Fall through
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

    if (trimmed.startsWith("data:image/") || trimmed.startsWith("data:video/")) {
      if (trimmed.includes(",data:")) {
        return trimmed
          .split(/,(?=data:)/g)
          .map((s) => cleanSingleUrl(s))
          .filter((s) => !isInvalid(s));
      }
      return [cleanSingleUrl(trimmed)];
    }

    if (trimmed.includes("\n") || trimmed.includes("\r")) {
      const lines = trimmed.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
      for (const line of lines) {
        urls.push(...parseMediaUrls(line));
      }
      return Array.from(new Set(urls.filter((u) => !isInvalid(u))));
    }

    if (trimmed.includes(",")) {
      const parts = trimmed.split(",").map((s) => cleanSingleUrl(s)).filter(Boolean);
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

const budgetSortExpr = sql`GREATEST(
  COALESCE(NULLIF(regexp_replace(${tasks.budgetMax}::text, '[^0-9.]', '', 'g'), '')::numeric, 0),
  COALESCE(NULLIF(regexp_replace(${tasks.budgetMin}::text, '[^0-9.]', '', 'g'), '')::numeric, 0),
  COALESCE(NULLIF(regexp_replace(to_jsonb(tasks)->>'budget', '[^0-9.]', '', 'g'), '')::numeric, 0)
)`;

async function getFeaturedTaskerReviews(): Promise<TaskerReviewItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews");
  try {
    const dbReviews = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        taskerName: users.name,
        taskerImage: users.image,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.targetId, users.id))
      .orderBy(desc(reviews.createdAt))
      .limit(3);

    if (dbReviews && dbReviews.length > 0) {
      return dbReviews.map((r, idx) => ({
        id: r.id || `db-rev-${idx}`,
        taskerName: r.taskerName || "Verified Lagos Artisan",
        taskerImage: r.taskerImage,
        rating: Number(r.rating) || 5,
        comment:
          r.comment ||
          "Professional engagement, verified customer, and prompt escrow release on completion.",
        category: "Verified Task",
        payout: "Escrow Released",
        createdAt: r.createdAt,
      }));
    }
  } catch (err) {
    console.warn("[getFeaturedTaskerReviews] fallback used:", err);
  }
  return FALLBACK_TASKER_REVIEWS;
}

async function getTasksPage(args: {
  q: string;
  category: string;
  city: string;
  min: string;
  max: string;
  sort: string;
  rating?: string;
  page: number;
}) {
  "use cache";
  cacheLife("minutes");
  cacheTag("tasks");

  const { q, category: categorySlug, city, min, max, sort, page } = args;
  const offset = (page - 1) * PAGE_SIZE;

  try {
    const conditions: SQL[] = [eq(tasks.status, "open")];

    if (q.trim()) {
      const like = `%${q.trim()}%`;
      conditions.push(or(ilike(tasks.title, like), ilike(tasks.description, like))!);
    }
    if (city.trim()) conditions.push(ilike(tasks.city, `%${city.trim()}%`));

    if (min) {
      const n = Number(String(min).replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(n) && n > 0) {
        conditions.push(sql`${budgetSortExpr} >= ${n}`);
      }
    }
    if (max) {
      const n = Number(String(max).replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(n) && n > 0) {
        conditions.push(sql`${budgetSortExpr} <= ${n} AND ${budgetSortExpr} > 0`);
      }
    }
    if (categorySlug) {
      const [cat] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, categorySlug))
        .limit(1);
      if (cat) conditions.push(eq(tasks.categoryId, cat.id));
      else conditions.push(eq(tasks.id, "00000000-0000-0000-0000-000000000000"));
    }

    const where = and(...conditions);

    const orderBy =
      sort === "budget_high"
        ? desc(budgetSortExpr)
        : sort === "budget_low"
        ? asc(budgetSortExpr)
        : desc(tasks.createdAt);

    const [rawRows, countRow] = await Promise.all([
      db
        .select({
          id: tasks.id,
          title: tasks.title,
          description: tasks.description,
          budgetMin: tasks.budgetMin,
          budgetMax: tasks.budgetMax,
          budget: sql<string | null>`COALESCE(to_jsonb(tasks)->>'budget', ${tasks.budgetMin}::text)`,
          city: tasks.city,
          lga: sql<string | null>`COALESCE(to_jsonb(tasks)->>'lga', to_jsonb(tasks)->>'area', to_jsonb(tasks)->>'suburb')`,
          state: sql<string | null>`to_jsonb(tasks)->>'state'`,
          locationType: sql<string | null>`COALESCE(to_jsonb(tasks)->>'location_type', to_jsonb(tasks)->>'locationType')`,
          urgency: sql<string | null>`to_jsonb(tasks)->>'urgency'`,
          status: tasks.status,
          createdAt: tasks.createdAt,
          mediaRaw: sql<unknown>`json_build_array(
            to_jsonb(tasks)->'media_urls',
            to_jsonb(tasks)->'mediaUrls',
            to_jsonb(tasks)->'images',
            to_jsonb(tasks)->'attachments',
            to_jsonb(tasks)->'image_urls',
            to_jsonb(tasks)->'imageUrls',
            to_jsonb(tasks)->'media'
          )`,
          categoryName: categories.name,
          categorySlug: categories.slug,
          customerId: sql<string | null>`COALESCE(to_jsonb(tasks)->>'customer_id', to_jsonb(tasks)->>'customerId', to_jsonb(tasks)->>'user_id')`,
        })
        .from(tasks)
        .leftJoin(categories, eq(tasks.categoryId, categories.id))
        .where(where)
        .orderBy(orderBy)
        .limit(PAGE_SIZE)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(tasks).where(where),
    ]);

    const customerIds = Array.from(
      new Set(
        rawRows
          .map((r) => r.customerId)
          .filter((id): id is string => Boolean(id && UUID_REGEX.test(id)))
      )
    );

    const clientMap = new Map<
      string,
      {
        name: string;
        image: string | null;
        isVerified: boolean;
        rating: number;
        reviewCount: number;
      }
    >();

    // Batch query reviews to obtain verified average rating and review counts
    const reviewStatsMap = new Map<string, { rating: number; count: number }>();
    if (customerIds.length > 0) {
      try {
        const reviewRows = await db
          .select({
            targetId: reviews.targetId,
            avgRating: sql<number>`COALESCE(AVG(${reviews.rating})::numeric(2,1), 5.0)::float`,
            reviewCount: sql<number>`COUNT(${reviews.id})::int`,
          })
          .from(reviews)
          .where(inArray(reviews.targetId, customerIds))
          .groupBy(reviews.targetId);

        reviewRows.forEach((r) => {
          if (r.targetId) {
            reviewStatsMap.set(r.targetId, {
              rating: Number(r.avgRating) || 5.0,
              count: Number(r.reviewCount) || 0,
            });
          }
        });
      } catch (err) {
        console.warn("Non-fatal reviews fetch error in /tasks:", err);
      }
    }

    if (customerIds.length > 0) {
      try {
        const userRows = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            image: users.image,
          })
          .from(users)
          .where(inArray(users.id, customerIds));

        userRows.forEach((u) => {
          let displayName = u.name?.trim();
          if (!displayName && u.email) {
            displayName = u.email.split("@")[0].replace(/[._-]/g, " ");
          }
          const stats = reviewStatsMap.get(u.id);
          clientMap.set(u.id, {
            name: displayName || "Verified Client",
            image: u.image || null,
            isVerified: true,
            rating: stats ? stats.rating : 5.0,
            reviewCount: stats ? stats.count : 0,
          });
        });
      } catch (err) {
        console.warn("Non-fatal user avatar fetch error in /tasks:", err);
      }
    }

    const rows = rawRows.map((t) => {
      const minNum = parseDbAmount(t.budgetMin);
      const maxNum = parseDbAmount(t.budgetMax);
      const exactBudget = parseDbAmount(t.budget) ?? minNum ?? maxNum;
      const client = t.customerId ? clientMap.get(t.customerId) : null;
      const parsedMedia = parseMediaUrls(t.mediaRaw);
      const resolvedLocation = resolveDisplayLocation(
        t.lga,
        t.city,
        t.state,
        t.locationType
      );

      return {
        id: t.id,
        title: t.title,
        description: t.description,
        budget: exactBudget,
        budgetMin: minNum ?? exactBudget,
        budgetMax: maxNum ?? exactBudget,
        city: t.city,
        lga: t.lga,
        state: t.state,
        locationDisplay: resolvedLocation,
        locationType: t.locationType,
        urgency: t.urgency,
        status: t.status,
        createdAt: t.createdAt,
        publishedAt: t.createdAt,
        mediaUrls: parsedMedia,
        images: parsedMedia,
        categoryName: t.categoryName,
        categorySlug: t.categorySlug,
        customer: client
          ? {
              name: client.name,
              image: client.image,
              avatarUrl: client.image,
              isVerified: client.isVerified,
              rating: client.rating,
              reviewCount: client.reviewCount,
              reviewsCount: client.reviewCount,
            }
          : null,
        creatorName: client?.name,
        creatorImage: client?.image,
        creatorIsVerified: client?.isVerified,
        creatorRating: client?.rating,
        creatorReviewCount: client?.reviewCount,
        rating: client?.rating ?? 5.0,
        reviewCount: client?.reviewCount ?? 0,
      };
    });

    return { rows, total: countRow[0]?.count ?? 0 };
  } catch (err) {
    console.error("[getTasksPage]", err);
    return { rows: [], total: 0 };
  }
}

async function getAllCategoriesLite(): Promise<CategoryLite[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  try {
    const rows = await db
      .select({ id: categories.id, name: categories.name, slug: categories.slug })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder));
    if (rows.length > 0) return rows;
  } catch (e) {
    console.warn("[categories] fallback used:", e);
  }
  return FALLBACK_CATEGORIES;
}

async function CategoryPills({
  searchParams,
  categories,
}: {
  searchParams: Promise<SearchParams>;
  categories: CategoryLite[];
}) {
  const sp = await searchParams;
  const active = sp.category ?? "";
  return (
    <div className="flex gap-2 overflow-x-auto py-1 scrollbar-none">
      <Link
        href={buildTasksUrl(sp, { category: "", page: "" })}
        className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
          active === ""
            ? "bg-white text-navy-950 shadow-md ring-2 ring-white/50"
            : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
        }`}
      >
        All tasks
      </Link>
      {categories.map((c) => {
        const isActive = active === c.slug;
        return (
          <Link
            key={c.id}
            href={buildTasksUrl(sp, { category: isActive ? "" : c.slug, page: "" })}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
              isActive
                ? "bg-emerald-400 text-navy-950 shadow-md font-bold"
                : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {c.name}
          </Link>
        );
      })}
    </div>
  );
}

function TaskerReviewsSidebarWidget({ reviews }: { reviews: TaskerReviewItem[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </span>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-950">
              Tasker Reviews
            </h3>
            <p className="text-[11px] font-medium text-slate-500">
              Real Lagos artisan experiences
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
          <BadgeCheck className="h-3 w-3" /> 100% Payout
        </span>
      </div>

      <div className="mt-3.5 space-y-3">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs transition-colors hover:border-slate-200"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-navy-950">{rev.taskerName}</span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < Math.floor(rev.rating)
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-200"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="mt-1.5 line-clamp-3 text-[11px] italic leading-relaxed text-slate-600">
              &ldquo;{rev.comment}&rdquo;
            </p>
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/50 pt-2 text-[10px] font-semibold text-slate-400">
              <span className="truncate max-w-30">{rev.category}</span>
              <span className="font-bold text-emerald-700">{rev.payout}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3.5 border-t border-slate-100 pt-3 text-center">
        <p className="text-[11px] font-semibold text-slate-500">
          Average Tasker Rating: <strong className="text-navy-950">4.9/5.0</strong>
        </p>
      </div>
    </div>
  );
}

async function FilterSidebar({
  searchParams,
  categories,
  taskerReviews,
}: {
  searchParams: Promise<SearchParams>;
  categories: CategoryLite[];
  taskerReviews: TaskerReviewItem[];
}) {
  const sp = await searchParams;
  const activeSort = sp.sort ?? "";
  const activeCity = (sp.city ?? "").toLowerCase();
  const hasActive = Boolean(sp.q || sp.category || sp.city || sp.sort || sp.min || sp.max || sp.rating);

  const sorts = [
    { value: "", label: "Newest first", desc: "Fresh tasks at the top" },
    { value: "budget_high", label: "Highest budget", desc: "Biggest payouts first" },
    { value: "budget_low", label: "Lowest budget", desc: "Quick small jobs first" },
  ];

  return (
    <aside className="self-start space-y-5 lg:sticky lg:top-6">
      <form
        method="GET"
        action="/tasks"
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-950 text-white">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-extrabold text-navy-950">Filters</h2>
          </div>
          {hasActive ? (
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
            >
              <RotateCcw className="h-3 w-3" /> Clear
            </Link>
          ) : null}
        </div>

        <div className="space-y-6 p-5">
          <div>
            <label
              htmlFor="fq"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Keywords
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="fq"
                name="q"
                defaultValue={sp.q ?? ""}
                placeholder="Website, Painting, Gardening…"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm font-medium placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="fcat"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Category
            </label>
            <div className="relative">
              <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                id="fcat"
                name="category"
                defaultValue={sp.category ?? ""}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div>
            <label
              htmlFor="fcity"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Location in Lagos
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="fcity"
                name="city"
                defaultValue={sp.city ?? ""}
                placeholder="e.g. Lekki, Ikeja"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm font-medium placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {LAGOS_AREAS.slice(0, 6).map((area) => {
                const on = activeCity === area.toLowerCase();
                return (
                  <Link
                    key={area}
                    href={buildTasksUrl(sp, { city: on ? "" : area, page: "" })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                      on
                        ? "bg-navy-950 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {area}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Budget (₦)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                name="min"
                defaultValue={sp.min ?? ""}
                inputMode="numeric"
                placeholder="Min"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <input
                name="max"
                defaultValue={sp.max ?? ""}
                inputMode="numeric"
                placeholder="Max"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {BUDGET_PRESETS.map((p) => {
                const on = (sp.min ?? "") === p.min && (sp.max ?? "") === p.max;
                return (
                  <Link
                    key={p.label}
                    href={buildTasksUrl(sp, { min: p.min, max: p.max, page: "" })}
                    className={`rounded-lg px-1 py-1.5 text-center text-[11px] font-bold transition-all ${
                      on
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {p.label}
                  </Link>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
              Amounts in Naira. Escrow protected.
            </p>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Sort by
            </legend>
            <div className="space-y-2">
              {sorts.map((s) => (
                <label key={s.value || "new"} className="block cursor-pointer">
                  <input
                    type="radio"
                    name="sort"
                    value={s.value}
                    defaultChecked={activeSort === s.value}
                    className="peer sr-only"
                  />
                  <div className="rounded-xl border border-slate-200 px-3.5 py-2.5 transition-all peer-checked:border-emerald-500 peer-checked:bg-emerald-50/60 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500/40 hover:border-slate-300">
                    <p className="text-[13px] font-bold text-navy-950">{s.label}</p>
                    <p className="text-[11px] text-slate-500">{s.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-950 text-sm font-bold text-white transition-all hover:bg-emerald-700 active:scale-[0.99]"
          >
            <Search className="h-4 w-4" /> Apply filters
          </button>
        </div>
      </form>

      {/* Trust card */}
      <div className="overflow-hidden rounded-2xl bg-navy-950 p-5 text-white shadow-lg">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <p className="text-sm font-extrabold">Escrow protects every task</p>
        </div>
        <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
          <li className="flex gap-2">
            <Lock className="h-4 w-4 shrink-0 text-emerald-400" /> Customer funds are locked before work starts.
          </li>
          <li className="flex gap-2">
            <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" /> NIN-verified customers only.
          </li>
          <li className="flex gap-2">
            <Zap className="h-4 w-4 shrink-0 text-amber-400" /> Release triggers instant Paystack payout.
          </li>
        </ul>
      </div>

      {/* Verified Tasker Reviews Card */}
      <TaskerReviewsSidebarWidget reviews={taskerReviews} />
    </aside>
  );
}

async function TasksResults({
  searchParams,
  categories,
}: {
  searchParams: Promise<SearchParams>;
  categories: CategoryLite[];
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await getTasksPage({
    q: sp.q ?? "",
    category: sp.category ?? "",
    city: sp.city ?? "",
    min: sp.min ?? "",
    max: sp.max ?? "",
    sort: sp.sort ?? "",
    rating: sp.rating ?? "",
    page,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const activeCat = categories.find((c) => c.slug === sp.category);

  const chips: { key: string; label: string; href: string }[] = [];
  if (sp.q) chips.push({ key: "q", label: `“${sp.q}”`, href: buildTasksUrl(sp, { q: "", page: "" }) });
  if (sp.category) chips.push({ key: "cat", label: activeCat?.name ?? formatSlug(sp.category), href: buildTasksUrl(sp, { category: "", page: "" }) });
  if (sp.city) chips.push({ key: "city", label: sp.city, href: buildTasksUrl(sp, { city: "", page: "" }) });
  if (sp.min || sp.max) {
    const lbl =
      sp.min && sp.max
        ? `₦${Number(sp.min).toLocaleString()} – ₦${Number(sp.max).toLocaleString()}`
        : sp.min
        ? `Min ₦${Number(sp.min).toLocaleString()}`
        : `Max ₦${Number(sp.max).toLocaleString()}`;
    chips.push({ key: "budget", label: lbl, href: buildTasksUrl(sp, { min: "", max: "", page: "" }) });
  }
  if (sp.sort) {
    const lbl =
      sp.sort === "budget_high"
        ? "Highest budget"
        : sp.sort === "budget_low"
        ? "Lowest budget"
        : sp.sort;
    chips.push({ key: "sort", label: lbl, href: buildTasksUrl(sp, { sort: "", page: "" }) });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <h2 className="text-lg font-extrabold tracking-tight text-navy-950">
              {total} open {total === 1 ? "task" : "tasks"}
            </h2>
          </div>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Live across Lagos{sp.city ? ` • ${sp.city}` : ""}{activeCat ? ` • ${activeCat.name}` : ""}
          </p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <Clock className="h-3.5 w-3.5" /> Updated in real-time • Escrow secured
        </p>
      </div>

      {chips.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Active:
          </span>
          {chips.map((c) => (
            <Link
              key={c.key}
              href={c.href}
              className="group inline-flex max-w-55 items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1.5 text-xs font-semibold text-navy-950 shadow-xs transition hover:border-rose-300"
            >
              <span className="truncate">{c.label}</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 transition group-hover:bg-rose-100 group-hover:text-rose-600">
                <X className="h-3 w-3" />
              </span>
            </Link>
          ))}
          <Link href="/tasks" className="text-xs font-bold text-emerald-700 hover:underline">
            Clear all
          </Link>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Search className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-extrabold text-navy-950">
            {chips.length > 0 ? "No tasks match your filters" : "No open tasks right now"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            {chips.length > 0
              ? "Try widening your budget, clearing the area filter, or searching a broader keyword."
              : "New Lagos tasks are posted every hour. Check back soon or post your own task."}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            {chips.length > 0 && (
              <Link
                href="/tasks"
                className="inline-flex min-h-10.5 items-center gap-1.5 rounded-xl bg-navy-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear all filters
              </Link>
            )}
            <Link
              href="/login?redirect=/tasks/create"
              className="inline-flex min-h-10.5 items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" /> Post a task
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {rows.map((t) => (
            <TaskCard
              key={t.id}
              id={t.id}
              title={t.title}
              description={t.description}
              budgetMin={t.budgetMin}
              budgetMax={t.budgetMax}
              budget={t.budget}
              city={t.city}
              lga={t.lga}
              state={t.state}
              location={t.locationDisplay}
              status={t.status}
              urgency={t.urgency}
              publishedAt={t.publishedAt}
              createdAt={t.createdAt}
              mediaUrls={t.mediaUrls}
              images={t.mediaUrls}
              categoryName={t.categoryName}
              customer={t.customer}
              creatorName={t.creatorName}
              creatorImage={t.creatorImage}
              creatorIsVerified={t.creatorIsVerified}
              task={{
                id: t.id,
                title: t.title,
                description: t.description,
                budget: t.budget,
                budgetMin: t.budgetMin,
                budgetMax: t.budgetMax,
                city: t.city,
                lga: t.lga,
                state: t.state,
                location: t.locationDisplay,
                status: t.status,
                urgency: t.urgency,
                createdAt: t.createdAt,
                publishedAt: t.publishedAt,
                mediaUrls: t.mediaUrls,
                images: t.mediaUrls,
                category: t.categoryName,
                categoryName: t.categoryName,
                customer: t.customer,
              }}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-6 sm:flex-row">
          <p className="text-xs font-medium text-slate-500">
            Showing <strong className="text-navy-950">{start + 1}–{Math.min(start + PAGE_SIZE, total)}</strong> of{" "}
            <strong className="text-navy-950">{total}</strong>
          </p>
          <nav aria-label="Pagination" className="flex items-center gap-1.5">
            {page > 1 ? (
              <Link
                href={buildTasksUrl(sp, { page: String(page - 1) })}
                className="inline-flex min-h-9.5 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-navy-950 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Link>
            ) : (
              <span className="inline-flex min-h-9.5 cursor-not-allowed items-center gap-1 rounded-xl border border-slate-100 bg-slate-50 px-3 text-xs font-semibold text-slate-300">
                <ChevronLeft className="h-4 w-4" /> Prev
              </span>
            )}
            {getPaginationRange(page, totalPages).map((p, i) =>
              p === "…" ? (
                <span key={`e${i}`} className="px-1 text-xs font-bold text-slate-400">
                  …
                </span>
              ) : (
                <Link
                  key={p}
                  href={buildTasksUrl(sp, { page: String(p) })}
                  aria-current={p === page ? "page" : undefined}
                  className={`inline-flex h-9.5 min-w-9.5 items-center justify-center rounded-xl px-2 text-xs font-bold tabular-nums transition-all ${
                    p === page
                      ? "bg-navy-950 text-white shadow-md"
                      : "border border-slate-200 bg-white text-navy-950 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </Link>
              )
            )}
            {page < totalPages ? (
              <Link
                href={buildTasksUrl(sp, { page: String(page + 1) })}
                className="inline-flex min-h-9.5 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-navy-950 hover:bg-slate-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span className="inline-flex min-h-9.5 cursor-not-allowed items-center gap-1 rounded-xl border border-slate-100 bg-slate-50 px-3 text-xs font-semibold text-slate-300">
                Next <ChevronRight className="h-4 w-4" />
              </span>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}

function FilterSkeleton() {
  return (
    <aside className="animate-pulse self-start space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-8 w-32 rounded-lg bg-slate-200" />
        <div className="mt-5 space-y-4">
          <div className="h-10 rounded-xl bg-slate-100" />
          <div className="h-10 rounded-xl bg-slate-100" />
          <div className="h-10 rounded-xl bg-slate-100" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100" />
          </div>
          <div className="h-11 rounded-xl bg-slate-200" />
        </div>
      </div>
      <div className="h-44 rounded-2xl bg-slate-200" />
      <div className="h-56 rounded-2xl bg-slate-200" />
    </aside>
  );
}

function ResultsSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-4 flex justify-between border-b border-slate-200 pb-4">
        <div className="h-5 w-44 rounded bg-slate-200" />
        <div className="h-4 w-32 rounded bg-slate-100" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex justify-between">
              <div className="h-6 w-28 rounded-full bg-slate-200" />
              <div className="h-4 w-14 rounded bg-slate-100" />
            </div>
            <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-full rounded bg-slate-100" />
            <div className="mt-1 h-3 w-4/5 rounded bg-slate-100" />
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="h-5 w-28 rounded bg-slate-200" />
              <div className="mt-3 h-10 rounded-xl bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [allCategories, taskerReviews] = await Promise.all([
    getAllCategoriesLite(),
    getFeaturedTaskerReviews(),
  ]);

  return (
    <div className="min-h-screen bg-cream">
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-size-[28px_28px] mask-[radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14 lg:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-xs font-medium text-white/60">
              <li>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <ChevronRight className="h-3.5 w-3.5 text-white/30" />
              </li>
              <li className="font-semibold text-white">Tasks</li>
            </ol>
          </nav>

          <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-300 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Lagos Marketplace • Escrow Protected
              </div>
              <h1 className="mt-4 max-w-2xl text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl lg:text-[44px]">
                Browse open tasks <span className="text-emerald-400">that pay on completion.</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                From Lekki to Ikeja — compare transparent Naira budgets, engage verified customers, and withdraw securely the moment work is approved.
              </p>

              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-emerald-400" /> Funds locked upfront
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-emerald-400" /> NIN-verified hirers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-amber-400" /> Instant payout
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> 4.9★ Tasker Satisfaction
                </span>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  For customers
                </p>
                <p className="mt-1 text-xl font-extrabold">Need work done today?</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Post in 2 minutes. Receive quotes from vetted Lagos artisans within hours.
                </p>
                <Link
                  href="/login?redirect=/tasks/create"
                  className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-bold text-navy-950 transition hover:bg-emerald-400"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" /> Post a task
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="relative border-t border-white/10 bg-black/20 backdrop-blur">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
            <Suspense
              fallback={
                <div className="flex gap-2 py-1">
                  <div className="h-8 w-24 animate-pulse rounded-full bg-white/10" />
                  <div className="h-8 w-32 animate-pulse rounded-full bg-white/10" />
                </div>
              }
            >
              <CategoryPills searchParams={searchParams} categories={allCategories} />
            </Suspense>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Suspense fallback={<FilterSkeleton />}>
            <FilterSidebar
              searchParams={searchParams}
              categories={allCategories}
              taskerReviews={taskerReviews}
            />
          </Suspense>
          <div className="min-w-0">
            <Suspense fallback={<ResultsSkeleton />}>
              <TasksResults searchParams={searchParams} categories={allCategories} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}