/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { uploadMediaToBucket } from "@/lib/storage";

const tasksTable = schema.tasks;
const notifications = (schema as any).notifications;
const bidsTable =
  (schema as any).bids ||
  (schema as any).offers ||
  (schema as any).taskOffers ||
  (schema as any).proposals;

export type ActionResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  taskId?: string;
  redirectTo?: string;
};

interface ColumnMeta {
  columnName: string;
  dataType: string;
  udtName: string;
  isNullable: boolean;
  hasDefault: boolean;
}

let cachedTasksColumns: ColumnMeta[] | null = null;

/**
 * Universal Next.js 15 & 16 Safe Revalidation Helper
 */
function safeRevalidateTag(tag: string): void {
  try {
    (revalidateTag as any)(tag, "default");
  } catch {
    try {
      (revalidateTag as any)(tag);
    } catch {}
  }
}

async function getTasksTableMeta(): Promise<ColumnMeta[]> {
  if (cachedTasksColumns && cachedTasksColumns.length > 0) {
    return cachedTasksColumns;
  }
  try {
    const res = (await db.execute(sql`
      SELECT 
        column_name as "columnName", 
        data_type as "dataType", 
        udt_name as "udtName",
        is_nullable = 'YES' as "isNullable",
        column_default IS NOT NULL as "hasDefault"
      FROM information_schema.columns 
      WHERE table_name = 'tasks'
        AND table_schema NOT IN ('pg_catalog', 'information_schema');
    `)) as any;
    const rows = (res.rows ? res.rows : res) as any[];
    if (rows && rows.length > 0) {
      cachedTasksColumns = rows.map((r) => ({
        columnName: String(r.columnName || r.column_name),
        dataType: String(r.dataType || r.data_type),
        udtName: String(r.udtName || r.udt_name),
        isNullable: Boolean(r.isNullable ?? r.is_nullable),
        hasDefault: Boolean(r.hasDefault ?? r.has_default),
      }));
      return cachedTasksColumns;
    }
  } catch (err) {
    console.warn("Could not inspect information_schema for tasks:", err);
  }
  return [];
}

/**
 * Automatically repairs any corrupted media_urls rows in the tasks table.
 */
async function autoRepairMediaUrls(): Promise<void> {
  try {
    await db.execute(sql`
      UPDATE tasks 
      SET media_urls = '[]'::jsonb 
      WHERE media_urls IS NULL 
         OR media_urls = '{}'::jsonb 
         OR media_urls::text = 'null'
         OR media_urls::text = '{}';
    `);
  } catch {}
}

function getField(
  source: FormData | Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    if (source instanceof FormData) {
      const val = source.get(key);
      if (typeof val === "string" && val.trim()) return val.trim();
    } else if (source && typeof source === "object") {
      const val = (source as any)[key];
      if (val != null && String(val).trim()) return String(val).trim();
    }
  }
  return "";
}

/**
 * Formats Naira amounts to NGN currency string (1:1 whole Naira).
 */
function formatNGN(naira: number, opts?: { withDecimals?: boolean }): string {
  if (naira == null || isNaN(naira) || naira < 0) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: opts?.withDecimals ? 2 : 0,
    maximumFractionDigits: opts?.withDecimals ? 2 : 0,
  }).format(naira);
}

/**
 * Universal Whole-Naira Currency Parser (1:1 with user input)
 */
function parseCurrencyNumber(val: unknown): number {
  if (val == null) return 0;

  if (typeof val === "number") {
    if (isNaN(val) || val <= 0) return 0;
    return Math.round(val);
  }

  let str = String(val).trim().toLowerCase();
  if (!str) return 0;

  const hasK = str.endsWith("k") || str.includes("k");
  const hasM = str.endsWith("m") || str.includes("m");

  str = str.replace(/[₦$£€,\s]/g, "");

  if (hasK) {
    const base = parseFloat(str.replace(/k/g, ""));
    return isNaN(base) || base <= 0 ? 0 : Math.round(base * 1000);
  }

  if (hasM) {
    const base = parseFloat(str.replace(/m/g, ""));
    return isNaN(base) || base <= 0 ? 0 : Math.round(base * 1000000);
  }

  const num = parseFloat(str);
  if (isNaN(num) || num <= 0) return 0;

  return Math.round(num);
}

/**
 * Multi-layer authentication resolver.
 */
async function getAuthenticatedUserId(
  payload?: FormData | Record<string, unknown>,
): Promise<string | null> {
  let session: any = null;

  try {
    const authModule = (await import("@/lib/auth")) as any;
    if (typeof authModule.auth === "function") {
      session = await authModule.auth();
    } else if (typeof authModule.default === "function") {
      session = await authModule.default();
    } else if (typeof authModule.getServerSession === "function") {
      session = await authModule.getServerSession();
    }
  } catch {}

  if (!session) {
    try {
      const sessionModule = (await import("@/lib/auth/session")) as any;
      const candidateFns = [
        "auth",
        "getCurrentUser",
        "getSession",
        "getServerSession",
        "getUser",
        "requireAuth",
        "currentUser",
        "session",
      ];
      for (const fn of candidateFns) {
        if (typeof sessionModule[fn] === "function") {
          try {
            const res = await sessionModule[fn]();
            if (res) {
              session = res;
              break;
            }
          } catch {}
        }
      }
    } catch {}
  }

  if (!session) {
    try {
      const nextAuthModule = (await import("next-auth")) as any;
      if (typeof nextAuthModule.auth === "function") {
        session = await nextAuthModule.auth();
      }
    } catch {}
  }

  let candidateId: string | null = null;
  let candidateEmail: string | null = null;

  if (session) {
    const user = session.user || session;
    if (user && typeof user === "object") {
      candidateId =
        user.id ||
        user.userId ||
        user.sub ||
        user._id ||
        session.userId ||
        session.id ||
        null;

      candidateEmail = user.email || session.email || null;
    }
  }

  // NextAuth JWT Token resolution
  if (!candidateId && !candidateEmail) {
    try {
      const { getToken } = await import("next-auth/jwt");
      const { cookies, headers } = await import("next/headers");
      const cookieStore = await cookies();
      const headerStore = await headers();

      const cookieHeader = cookieStore
        .getAll()
        .map((c) => `${c.name}=${c.value}`)
        .join("; ");

      const fakeReq = {
        headers: {
          cookie: cookieHeader,
          ...Object.fromEntries(headerStore.entries()),
        },
        cookies: Object.fromEntries(
          cookieStore.getAll().map((c) => [c.name, c.value]),
        ),
      };

      const token = await getToken({
        req: fakeReq as any,
        secret:
          process.env.AUTH_SECRET ||
          process.env.NEXTAUTH_SECRET ||
          "default_secret",
      });

      if (token) {
        if (token.id) candidateId = String(token.id);
        else if (token.sub) candidateId = String(token.sub);
        else if (token.userId) candidateId = String(token.userId);

        if (token.email) candidateEmail = String(token.email);
      }
    } catch {}
  }

  // Database session token check
  if (!candidateId && !candidateEmail) {
    try {
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();
      const token =
        cookieStore.get("authjs.session-token")?.value ||
        cookieStore.get("__Secure-authjs.session-token")?.value ||
        cookieStore.get("next-auth.session-token")?.value ||
        cookieStore.get("__Secure-next-auth.session-token")?.value ||
        cookieStore.get("session_token")?.value ||
        cookieStore.get("session")?.value;

      if (token) {
        try {
          const rawSess = (await db.execute(sql`
            SELECT user_id as uid, "userId" as uid2 FROM sessions 
            WHERE session_token = ${token} OR "sessionToken" = ${token} 
            LIMIT 1;
          `)) as any;
          const res = rawSess.rows ? rawSess.rows[0] : rawSess[0];
          const found = res?.uid || res?.uid2;
          if (found) candidateId = String(found);
        } catch {}
      }
    } catch {}
  }

  // Payload parameter checks
  if (payload) {
    const pId = getField(
      payload,
      "userId",
      "customerId",
      "posterId",
      "user_id",
      "customer_id",
    );
    if (pId) {
      try {
        const rawCheck = (await db.execute(
          sql`SELECT id FROM users WHERE id = ${pId} LIMIT 1;`,
        )) as any;
        const row = rawCheck.rows ? rawCheck.rows[0] : rawCheck[0];
        if (row?.id) return String(row.id);
      } catch {}
    }

    const pEmail = getField(payload, "userEmail", "email", "customerEmail");
    if (pEmail && !candidateEmail) {
      candidateEmail = pEmail;
    }
  }

  // Resolve candidate email to User ID in database
  if (
    candidateEmail &&
    typeof candidateEmail === "string" &&
    candidateEmail.trim()
  ) {
    const cleanEmail = candidateEmail.toLowerCase().trim();
    try {
      const usersTable = (schema as any).users;
      if (usersTable) {
        const [u] = await db
          .select({ id: usersTable.id })
          .from(usersTable)
          .where(eq(usersTable.email, cleanEmail))
          .limit(1);

        if (u?.id) return String(u.id);
      }
    } catch {}

    try {
      const raw = (await db.execute(
        sql`SELECT id FROM users WHERE LOWER(email) = ${cleanEmail} LIMIT 1;`,
      )) as any;
      const row = raw.rows ? raw.rows[0] : raw[0];
      if (row?.id) return String(row.id);
    } catch {}
  }

  if (candidateId && typeof candidateId === "string" && candidateId.trim()) {
    const cId = candidateId.trim();
    try {
      const rawCheck = (await db.execute(
        sql`SELECT id FROM users WHERE id = ${cId} LIMIT 1;`,
      )) as any;
      const row = rawCheck.rows ? rawCheck.rows[0] : rawCheck[0];
      if (row?.id) return String(row.id);
    } catch {}
    return cId;
  }

  return null;
}

/**
 * Resolves category slug or UUID safely.
 */
async function resolveCategoryId(
  rawCategory?: string | null,
): Promise<string | null> {
  if (!rawCategory) {
    try {
      const firstCat = (await db.execute(
        sql`SELECT id FROM categories LIMIT 1;`,
      )) as any;
      const r = firstCat.rows ? firstCat.rows[0] : firstCat[0];
      if (r?.id) return String(r.id);
    } catch {}
    return null;
  }

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      rawCategory,
    );

  if (isUuid) {
    try {
      const check = (await db.execute(
        sql`SELECT id FROM categories WHERE id = ${rawCategory} LIMIT 1;`,
      )) as any;
      const row = check.rows ? check.rows[0] : check[0];
      if (row?.id) return String(row.id);
    } catch {}
  }

  try {
    const categoriesTable = (schema as any).categories;
    if (categoriesTable) {
      const [cat] = await db
        .select({ id: categoriesTable.id })
        .from(categoriesTable)
        .where(
          sql`LOWER(${categoriesTable.slug}) = LOWER(${rawCategory}) OR LOWER(${categoriesTable.name}) = LOWER(${rawCategory})`,
        )
        .limit(1);
      if (cat?.id) return String(cat.id);
    }
  } catch {}

  try {
    const catQuery = (await db.execute(sql`
      SELECT id FROM categories 
      WHERE LOWER(slug) = LOWER(${rawCategory}) 
         OR LOWER(name) = LOWER(${rawCategory})
      LIMIT 1;
    `)) as any;
    const r = catQuery.rows ? catQuery.rows[0] : catQuery[0];
    if (r?.id) return String(r.id);
  } catch {}

  try {
    const catQueryLike = (await db.execute(sql`
      SELECT id FROM categories 
      WHERE slug ILIKE ${"%" + rawCategory + "%"} 
         OR name ILIKE ${"%" + rawCategory + "%"}
      LIMIT 1;
    `)) as any;
    const r = catQueryLike.rows ? catQueryLike.rows[0] : catQueryLike[0];
    if (r?.id) return String(r.id);
  } catch {}

  try {
    const fallbackCat = (await db.execute(
      sql`SELECT id FROM categories LIMIT 1;`,
    )) as any;
    const r = fallbackCat.rows ? fallbackCat.rows[0] : fallbackCat[0];
    if (r?.id) return String(r.id);
  } catch {}

  return null;
}

/**
 * Extracts and uploads media files and string URLs to storage.
 */
async function extractAndUploadMedia(
  source: FormData | Record<string, unknown>,
  taskId?: string,
  userId?: string,
): Promise<string[]> {
  const rawItems: (File | string)[] = [];

  if (source instanceof FormData) {
    for (const [key, val] of source.entries()) {
      const lower = key.toLowerCase();
      const isMediaKey =
        lower.includes("file") ||
        lower.includes("image") ||
        lower.includes("photo") ||
        lower.includes("media") ||
        lower.includes("attach") ||
        lower.includes("upload") ||
        lower.includes("picture") ||
        lower.includes("doc");

      if (isMediaKey) {
        if (val instanceof File && val.size > 0) {
          rawItems.push(val);
        } else if (typeof val === "string" && val.trim()) {
          const trimmed = val.trim();
          if (
            trimmed === "" ||
            trimmed === "null" ||
            trimmed === "undefined" ||
            trimmed === "[]" ||
            trimmed === "{}"
          ) {
            continue;
          }
          if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
            try {
              const parsed = JSON.parse(trimmed);
              if (Array.isArray(parsed)) {
                for (const p of parsed) {
                  if (typeof p === "string" && p.trim()) rawItems.push(p.trim());
                  else if (p && typeof p === "object") {
                    const u =
                      (p as any).url ||
                      (p as any).secure_url ||
                      (p as any).src ||
                      (p as any).fileUrl;
                    if (u) rawItems.push(String(u));
                  }
                }
                continue;
              }
            } catch {}
          }
          if (trimmed.includes(",") && !trimmed.startsWith("data:")) {
            rawItems.push(
              ...trimmed
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            );
            continue;
          }
          rawItems.push(trimmed);
        }
      }
    }
  } else if (typeof source === "object" && source !== null) {
    for (const [key, val] of Object.entries(source)) {
      const lower = key.toLowerCase();
      const isMediaKey =
        lower.includes("file") ||
        lower.includes("image") ||
        lower.includes("photo") ||
        lower.includes("media") ||
        lower.includes("attach") ||
        lower.includes("upload") ||
        lower.includes("picture") ||
        lower.includes("doc");

      if (isMediaKey && val != null) {
        if (Array.isArray(val)) {
          for (const item of val) {
            if (item instanceof File || typeof item === "string") {
              rawItems.push(item);
            } else if (item && typeof item === "object") {
              const u =
                (item as any).url ||
                (item as any).secure_url ||
                (item as any).src ||
                (item as any).fileUrl;
              if (u) rawItems.push(String(u));
            }
          }
        } else if (val instanceof File || typeof val === "string") {
          rawItems.push(val);
        }
      }
    }
  }

  const cleanUrls: string[] = [];
  for (const item of rawItems) {
    if (!item) continue;
    if (typeof item === "string") {
      let trimmed = item.trim();
      trimmed = trimmed.replace(/^["'](.*)["']$/, "$1").trim();
      if (
        !trimmed ||
        trimmed === "null" ||
        trimmed === "undefined" ||
        trimmed === "{}" ||
        trimmed === "[]"
      ) {
        continue;
      }
      if (
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("/api/media/") ||
        trimmed.startsWith("/uploads/")
      ) {
        cleanUrls.push(trimmed);
        continue;
      }
    }
    try {
      const uploadedUrl = await uploadMediaToBucket(item, taskId, userId);
      if (uploadedUrl && typeof uploadedUrl === "string") {
        cleanUrls.push(uploadedUrl);
      }
    } catch (err) {
      console.error("Bucket upload error:", err);
    }
  }

  return Array.from(new Set(cleanUrls.filter(Boolean)));
}

/**
 * Universal safe media persistence.
 * Saves to both tasks.media_urls (JSONB) and the task_images table (uuid, sort_order, url).
 */
async function saveTaskMediaUrls(
  taskId: string,
  mediaUrls: string[],
): Promise<void> {
  if (!taskId) return;

  const safeArray = Array.isArray(mediaUrls) ? mediaUrls.filter(Boolean) : [];
  const jsonArrayStr = JSON.stringify(safeArray);

  // 1. PostgreSQL jsonb update on tasks table
  try {
    await db.execute(sql`
      UPDATE tasks 
      SET media_urls = ${jsonArrayStr}::jsonb,
          updated_at = NOW()
      WHERE id = ${taskId}::uuid;
    `);
  } catch {
    try {
      await db.execute(sql`
        UPDATE tasks 
        SET media_urls = ${jsonArrayStr}::jsonb,
            updated_at = NOW()
        WHERE id = ${taskId};
      `);
    } catch {
      try {
        await db
          .update(tasksTable)
          .set({ mediaUrls: safeArray as any } as any)
          .where(eq(tasksTable.id, taskId));
      } catch {}
    }
  }

  // 2. Sync images with the task_images table (Schema: id uuid, task_id uuid, url text, sort_order int, created_at timestamptz)
  if (safeArray.length > 0) {
    try {
      await db.execute(sql`DELETE FROM task_images WHERE task_id = ${taskId}::uuid;`);
    } catch {
      try {
        await db.execute(sql`DELETE FROM task_images WHERE task_id = ${taskId};`);
      } catch {}
    }

    for (let i = 0; i < safeArray.length; i++) {
      const url = safeArray[i];
      const imgId = crypto.randomUUID();
      try {
        await db.execute(sql`
          INSERT INTO task_images (id, task_id, url, sort_order, created_at)
          VALUES (
            ${imgId}::uuid,
            ${taskId}::uuid,
            ${url},
            ${i},
            NOW()
          );
        `);
      } catch {
        try {
          await db.execute(sql`
            INSERT INTO task_images (id, task_id, url, sort_order, created_at)
            VALUES (
              ${imgId},
              ${taskId},
              ${url},
              ${i},
              NOW()
            );
          `);
        } catch (err) {
          console.warn("Could not insert into task_images:", err);
        }
      }
    }
  }

  // 3. Link media_bucket items to taskId
  try {
    for (const url of safeArray) {
      if (url.includes("/api/media/")) {
        const parts = url.split("/api/media/");
        const mediaId = parts[1]?.split("?")[0]?.split("/")[0];
        if (mediaId) {
          await db.execute(sql`
            UPDATE media_bucket 
            SET task_id = ${taskId} 
            WHERE id = ${mediaId} AND (task_id IS NULL OR task_id = '');
          `);
        }
      }
    }
  } catch {}
}

/**
 * Helper to resolve dynamic Nigerian Location.
 * SAFETY RULE: Physical street addresses are strictly sanitized and never stored publicly.
 */
function resolveTaskLocation(payload: FormData | Record<string, unknown>) {
  const rawLocType =
    getField(payload, "locationType", "location_type", "taskType", "type") ||
    "on_site";
  const isRemote =
    rawLocType.toLowerCase().includes("remote") ||
    rawLocType.toLowerCase().includes("online");

  if (isRemote) {
    return {
      locationType: "remote",
      taskType: "remote",
      state: "Remote",
      lga: "Remote",
      city: "Remote",
      address: null,
      location: "Remote / Online",
    };
  }

  const rawState = getField(payload, "state", "stateName") || "Lagos";
  const rawLga = getField(payload, "lga", "area", "city") || "Ikeja";
  const rawCity = rawLga;

  const stateFormatted =
    rawState.toLowerCase().includes("state") ||
    rawState.toLowerCase().includes("fct") ||
    rawState.toLowerCase().includes("abuja")
      ? rawState
      : `${rawState} State`;

  const location =
    rawLga && rawState
      ? `${rawLga}, ${stateFormatted}`
      : rawState
      ? `${stateFormatted}, Nigeria`
      : "Nigeria";

  return {
    locationType: "physical",
    taskType: "in_person",
    state: rawState,
    lga: rawLga,
    city: rawCity,
    address: null,
    location,
  };
}

/**
 * Helper to resolve exact 1:1 Budget ranges vs Fixed without kobo distortion.
 */
function resolveTaskBudget(payload: FormData | Record<string, unknown>) {
  const budgetType =
    getField(payload, "budgetType", "budget_type") || "fixed";
  const budgetRaw = getField(
    payload,
    "budget",
    "amount",
    "price",
    "fixedBudget",
    "fixed_budget",
  );
  const budgetMinRaw = getField(
    payload,
    "budgetMin",
    "budget_min",
    "minBudget",
    "min_budget",
  );
  const budgetMaxRaw = getField(
    payload,
    "budgetMax",
    "budget_max",
    "maxBudget",
    "max_budget",
  );

  const parsedFixed = parseCurrencyNumber(budgetRaw);
  let parsedMin = parseCurrencyNumber(budgetMinRaw);
  let parsedMax = parseCurrencyNumber(budgetMaxRaw);

  if (budgetType === "range") {
    if (parsedMin > 0 && parsedMax > 0 && parsedMin > parsedMax) {
      const temp = parsedMin;
      parsedMin = parsedMax;
      parsedMax = temp;
    } else if (parsedMin > 0 && parsedMax <= 0) {
      parsedMax = parsedMin;
    } else if (parsedMax > 0 && parsedMin <= 0) {
      parsedMin = parsedMax;
    }
  } else {
    const finalFixed = parsedFixed || parsedMin || parsedMax;
    parsedMin = finalFixed;
    parsedMax = finalFixed;
  }

  const finalBudget = parsedMin > 0 ? parsedMin : parsedMax;

  return {
    budgetType:
      parsedMin > 0 && parsedMax > 0 && parsedMin !== parsedMax
        ? "range"
        : budgetType,
    budget: finalBudget > 0 ? finalBudget : null,
    budgetMin: parsedMin > 0 ? parsedMin : null,
    budgetMax:
      parsedMax > 0 ? parsedMax : parsedMin > 0 ? parsedMin : null,
  };
}

export async function createTaskAction(
  arg1: FormData | Record<string, unknown> | ActionResponse | null,
  arg2?: FormData | Record<string, unknown> | null,
): Promise<ActionResponse<{ taskId: string }>> {
  try {
    await autoRepairMediaUrls();

    const payload = (arg2 && !(arg2 instanceof Event) ? arg2 : arg1) as
      | FormData
      | Record<string, unknown>;

    if (!payload || typeof payload !== "object") {
      return { success: false, error: "Invalid form data submission." };
    }

    const customerId = await getAuthenticatedUserId(payload);
    if (!customerId) {
      return {
        success: false,
        error:
          "You must be signed in to create a task. Please sign in or refresh your session.",
      };
    }

    const title = getField(payload, "title", "taskTitle", "name");
    const description = getField(
      payload,
      "description",
      "details",
      "taskDescription",
      "content",
    );
    const rawCategory = getField(
      payload,
      "categoryId",
      "category_id",
      "category",
      "categorySlug",
      "categoryName",
    );

    // 1. Location Resolution
    const loc = resolveTaskLocation(payload);

    // 2. Budget Resolution
    const bgt = resolveTaskBudget(payload);

    const isUrgent =
      getField(payload, "isUrgent", "is_urgent", "urgent") === "true" ||
      getField(payload, "isUrgent", "is_urgent", "urgent") === "on";
    const dueDateRaw = getField(payload, "dueDate", "due_date", "deadline");
    const dueDate = dueDateRaw ? new Date(dueDateRaw) : null;

    const fieldErrors: Record<string, string[]> = {};
    if (!title || title.length < 5) {
      fieldErrors.title = ["Title must be at least 5 characters long."];
    }
    if (!description || description.length < 10) {
      fieldErrors.description = [
        "Description must be at least 10 characters long.",
      ];
    }
    if (!bgt.budget && !bgt.budgetMin) {
      fieldErrors.budget = ["Please enter a valid budget amount."];
    }

    if (Object.keys(fieldErrors).length > 0) {
      const firstErrorMessage =
        Object.values(fieldErrors).flat()[0] || "Please check the form inputs.";
      return { success: false, error: firstErrorMessage, fieldErrors };
    }

    const resolvedCategoryId = await resolveCategoryId(rawCategory);
    const newId = crypto.randomUUID();

    // 3. Extract and upload media
    const mediaUrls = await extractAndUploadMedia(payload, newId, customerId);
    const mediaUrlsJsonStr = JSON.stringify(mediaUrls);

    let insertSucceeded = false;

    // 4. Standard Drizzle Insert with mediaUrls
    try {
      const insertData: any = {
        id: newId,
        customerId,
        title,
        description,
        location: loc.location,
        city: loc.city,
        state: loc.state,
        lga: loc.lga,
        address: loc.address,
        locationType: loc.locationType,
        type: loc.taskType,
        budget: bgt.budget,
        budgetMin: bgt.budgetMin,
        budgetMax: bgt.budgetMax,
        budgetType: bgt.budgetType,
        currency: "NGN",
        status: "open",
        isUrgent,
        dueDate,
        mediaUrls: mediaUrls as any,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      if (resolvedCategoryId) {
        insertData.categoryId = resolvedCategoryId;
      }

      await db.insert(tasksTable).values(insertData);
      insertSucceeded = true;
    } catch (insertError: any) {
      console.warn("Standard insert fallback:", insertError?.message);
    }

    // 5. Direct SQL Insert fallback with media_urls JSONB
    if (!insertSucceeded) {
      try {
        await db.execute(sql`
          INSERT INTO tasks (
            id,
            customer_id,
            title,
            description,
            category_id,
            location,
            city,
            state,
            lga,
            address,
            location_type,
            type,
            budget,
            budget_min,
            budget_max,
            budget_type,
            currency,
            is_urgent,
            status,
            due_date,
            media_urls,
            created_at,
            updated_at
          ) VALUES (
            ${newId}::uuid,
            ${customerId}::uuid,
            ${title},
            ${description},
            ${resolvedCategoryId ? sql`${resolvedCategoryId}::uuid` : null},
            ${loc.location},
            ${loc.city},
            ${loc.state},
            ${loc.lga},
            ${loc.address},
            ${loc.locationType},
            ${loc.taskType},
            ${bgt.budget},
            ${bgt.budgetMin},
            ${bgt.budgetMax},
            ${bgt.budgetType},
            'NGN',
            ${isUrgent},
            'open',
            ${dueDate ? dueDate.toISOString() : null},
            ${mediaUrlsJsonStr}::jsonb,
            NOW(),
            NOW()
          );
        `);
        insertSucceeded = true;
      } catch (sqlErr: any) {
        await db.execute(sql`
          INSERT INTO tasks (
            id,
            customer_id,
            title,
            description,
            category_id,
            location,
            city,
            type,
            budget,
            budget_min,
            budget_max,
            currency,
            status,
            media_urls,
            created_at,
            updated_at
          ) VALUES (
            ${newId},
            ${customerId},
            ${title},
            ${description},
            ${resolvedCategoryId},
            ${loc.location},
            ${loc.city},
            ${loc.taskType},
            ${bgt.budget},
            ${bgt.budgetMin},
            ${bgt.budgetMax},
            'NGN',
            'open',
            ${mediaUrlsJsonStr}::jsonb,
            NOW(),
            NOW()
          );
        `);
        insertSucceeded = true;
      }
    }

    // 6. Ensure media is synchronized across tasks.media_urls and task_images
    await saveTaskMediaUrls(newId, mediaUrls);

    // Revalidate paths and cache tags
    revalidatePath("/tasks");
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    revalidatePath(`/tasks/${newId}`);
    safeRevalidateTag("tasks");
    safeRevalidateTag("my-tasks");

    return {
      success: true,
      taskId: newId,
      redirectTo: `/tasks/${newId}`,
      data: { taskId: newId },
    };
  } catch (error: any) {
    console.error("createTaskAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to post task. Please try again.",
    };
  }
}

export async function updateTaskAction(
  arg1: string | FormData | Record<string, unknown> | ActionResponse | null,
  arg2?: ActionResponse | FormData | Record<string, unknown> | string | null,
  arg3?: FormData | Record<string, unknown> | null,
): Promise<ActionResponse<{ taskId: string }>> {
  try {
    await autoRepairMediaUrls();

    let targetTaskId = "";
    let payload: FormData | Record<string, unknown> = {};

    if (typeof arg1 === "string") {
      targetTaskId = arg1;
      payload = (arg3 || arg2 || {}) as FormData | Record<string, unknown>;
    } else if (typeof arg2 === "string") {
      targetTaskId = arg2;
      payload = (arg3 || arg1 || {}) as FormData | Record<string, unknown>;
    } else if (arg1 && typeof arg1 === "object") {
      payload = (
        arg2 && arg2 instanceof FormData ? arg2 : arg1
      ) as FormData | Record<string, unknown>;
      targetTaskId = getField(payload, "id", "taskId", "task_id");
      if (!targetTaskId && arg1 && !(arg1 instanceof FormData)) {
        targetTaskId = getField(
          arg1 as Record<string, unknown>,
          "id",
          "taskId",
          "task_id",
        );
      }
    }

    if (!targetTaskId) {
      return { success: false, error: "Task ID is required for editing." };
    }

    const customerId = await getAuthenticatedUserId(payload);
    if (!customerId) {
      return {
        success: false,
        error: "You must be signed in to edit this task.",
      };
    }

    const [existingTask] = await db
      .select({
        id: tasksTable.id,
        customerId: tasksTable.customerId,
        status: tasksTable.status,
      })
      .from(tasksTable)
      .where(eq(tasksTable.id, targetTaskId))
      .limit(1);

    if (!existingTask) {
      return { success: false, error: "Task not found." };
    }

    if (existingTask.customerId !== customerId) {
      return {
        success: false,
        error: "Unauthorized: You do not own this task.",
      };
    }

    const title = getField(payload, "title");
    const description = getField(payload, "description");
    const rawCategory = getField(
      payload,
      "categoryId",
      "category_id",
      "category",
    );

    const loc = resolveTaskLocation(payload);
    const bgt = resolveTaskBudget(payload);
    const resolvedCategoryId = await resolveCategoryId(rawCategory);

    const mediaUrls = await extractAndUploadMedia(
      payload,
      targetTaskId,
      customerId,
    );
    const mediaUrlsJsonStr = JSON.stringify(mediaUrls);

    try {
      await db
        .update(tasksTable)
        .set({
          title,
          description,
          categoryId: resolvedCategoryId,
          location: loc.location,
          city: loc.city,
          state: loc.state,
          lga: loc.lga,
          address: loc.address,
          locationType: loc.locationType,
          type: loc.taskType,
          budget: bgt.budget,
          budgetMin: bgt.budgetMin,
          budgetMax: bgt.budgetMax,
          budgetType: bgt.budgetType,
          mediaUrls: mediaUrls as any,
          updatedAt: new Date(),
        } as any)
        .where(eq(tasksTable.id, targetTaskId));
    } catch (updateError: any) {
      try {
        await db.execute(sql`
          UPDATE tasks SET
            title = ${title},
            description = ${description},
            category_id = ${resolvedCategoryId ? sql`${resolvedCategoryId}::uuid` : null},
            location = ${loc.location},
            city = ${loc.city},
            state = ${loc.state},
            lga = ${loc.lga},
            address = ${loc.address},
            location_type = ${loc.locationType},
            type = ${loc.taskType},
            budget = ${bgt.budget},
            budget_min = ${bgt.budgetMin},
            budget_max = ${bgt.budgetMax},
            budget_type = ${bgt.budgetType},
            media_urls = ${mediaUrlsJsonStr}::jsonb,
            updated_at = NOW()
          WHERE id = ${targetTaskId}::uuid;
        `);
      } catch {
        await db.execute(sql`
          UPDATE tasks SET
            title = ${title},
            description = ${description},
            location = ${loc.location},
            budget = ${bgt.budget},
            budget_min = ${bgt.budgetMin},
            budget_max = ${bgt.budgetMax},
            media_urls = ${mediaUrlsJsonStr}::jsonb,
            updated_at = NOW()
          WHERE id = ${targetTaskId};
        `);
      }
    }

    await saveTaskMediaUrls(targetTaskId, mediaUrls);

    revalidatePath("/tasks");
    revalidatePath(`/tasks/${targetTaskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("my-tasks");

    return {
      success: true,
      taskId: targetTaskId,
      redirectTo: `/tasks/${targetTaskId}`,
      data: { taskId: targetTaskId },
    };
  } catch (error: any) {
    console.error("updateTaskAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to update task.",
    };
  }
}

export async function cancelTaskAction(
  arg: string | { taskId: string } | FormData | Record<string, unknown>,
): Promise<ActionResponse<{ cancelled: boolean }>> {
  try {
    let taskId = "";
    if (typeof arg === "string") {
      taskId = arg;
    } else if (arg instanceof FormData) {
      taskId = getField(arg, "taskId", "id", "task_id");
    } else if (arg && typeof arg === "object") {
      taskId = getField(arg as any, "taskId", "id", "task_id");
    }

    if (!taskId) {
      return { success: false, error: "Task ID is required to cancel a task." };
    }

    const customerId = await getAuthenticatedUserId();
    if (!customerId) {
      return {
        success: false,
        error: "You must be signed in to cancel this task.",
      };
    }

    const [task] = await db
      .select({
        id: tasksTable.id,
        customerId: tasksTable.customerId,
        status: tasksTable.status,
      })
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found." };
    }

    if (task.customerId !== customerId) {
      return {
        success: false,
        error: "Unauthorized: You do not own this task.",
      };
    }

    if (task.status === "completed" || task.status === "in_progress") {
      return {
        success: false,
        error: "Cannot cancel a task that is already in progress or completed.",
      };
    }

    await db
      .update(tasksTable)
      .set({ status: "cancelled", updatedAt: new Date() } as any)
      .where(eq(tasksTable.id, taskId));

    revalidatePath("/tasks");
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");

    return { success: true, data: { cancelled: true } };
  } catch (error: any) {
    console.error("cancelTaskAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to cancel task.",
    };
  }
}

export async function deleteTaskAction(
  arg: string | { taskId: string } | FormData | Record<string, unknown>,
): Promise<ActionResponse<{ deleted: boolean }>> {
  try {
    let taskId = "";
    if (typeof arg === "string") {
      taskId = arg;
    } else if (arg instanceof FormData) {
      taskId = getField(arg, "taskId", "id", "task_id");
    } else if (arg && typeof arg === "object") {
      taskId = getField(arg as any, "taskId", "id", "task_id");
    }

    if (!taskId) {
      return { success: false, error: "Task ID is required." };
    }

    const customerId = await getAuthenticatedUserId();
    if (!customerId) {
      return {
        success: false,
        error: "You must be signed in to delete this task.",
      };
    }

    const [task] = await db
      .select({
        id: tasksTable.id,
        customerId: tasksTable.customerId,
        status: tasksTable.status,
      })
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found." };
    }

    if (task.customerId !== customerId) {
      return {
        success: false,
        error: "Unauthorized: You do not own this task.",
      };
    }

    if (bidsTable) {
      try {
        await db.delete(bidsTable).where(eq((bidsTable as any).taskId, taskId));
      } catch {}
    }

    await db.delete(tasksTable).where(eq(tasksTable.id, taskId));

    try {
      await db.execute(sql`DELETE FROM media_bucket WHERE task_id = ${taskId}::uuid;`);
    } catch {
      try {
        await db.execute(sql`DELETE FROM media_bucket WHERE task_id = ${taskId};`);
      } catch {}
    }

    try {
      await db.execute(sql`DELETE FROM task_images WHERE task_id = ${taskId}::uuid;`);
    } catch {
      try {
        await db.execute(sql`DELETE FROM task_images WHERE task_id = ${taskId};`);
      } catch {}
    }

    revalidatePath("/tasks");
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");

    return { success: true, data: { deleted: true } };
  } catch (error: any) {
    console.error("deleteTaskAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to delete task.",
    };
  }
}

export async function createBidAction(
  arg1: string | FormData | Record<string, unknown> | ActionResponse | null,
  arg2?: ActionResponse | FormData | Record<string, unknown> | null,
  arg3?: FormData | Record<string, unknown> | null,
): Promise<ActionResponse<{ bidId: string }>> {
  try {
    let taskId = "";
    let formData: FormData | Record<string, unknown> = {};

    if (typeof arg1 === "string") {
      taskId = arg1;
      formData = (arg3 || arg2 || {}) as FormData | Record<string, unknown>;
    } else if (arg1 instanceof FormData) {
      formData = arg1;
      taskId = getField(formData, "taskId", "task_id");
    } else if (arg2 instanceof FormData) {
      formData = arg2;
      taskId = getField(formData, "taskId", "task_id");
    }

    const taskerId = await getAuthenticatedUserId(formData);
    if (!taskerId) {
      return { success: false, error: "You must be signed in to place a bid." };
    }

    const amountRaw = getField(formData, "amount", "price", "bidAmount");
    const message = getField(formData, "message", "coverLetter", "details");
    const estimatedDuration = getField(
      formData,
      "estimatedDuration",
      "duration",
      "timeline",
    );

    const amount = parseCurrencyNumber(amountRaw);
    if (amount <= 0) {
      return { success: false, error: "Please enter a valid bid amount." };
    }

    if (!message || message.length < 10) {
      return {
        success: false,
        error: "Please write an offer message of at least 10 characters.",
      };
    }

    const [task] = await db
      .select({
        id: tasksTable.id,
        customerId: tasksTable.customerId,
        status: tasksTable.status,
        title: tasksTable.title,
      })
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found." };
    }

    // Platform Dual-Role Protection: Users cannot bid on their own tasks
    if (task.customerId === taskerId) {
      return {
        success: false,
        error: "You cannot bid or work on a task you posted yourself.",
      };
    }

    if (task.status !== "open") {
      return {
        success: false,
        error: "This task is no longer open for offers.",
      };
    }

    // Duplicate Bid Protection
    if (bidsTable) {
      try {
        const existingBids = await db
          .select({ id: (bidsTable as any).id })
          .from(bidsTable)
          .where(
            and(
              eq((bidsTable as any).taskId, taskId),
              eq((bidsTable as any).taskerId, taskerId),
            ),
          )
          .limit(1);

        if (existingBids && existingBids.length > 0) {
          return {
            success: false,
            error: "You have already submitted an offer on this task.",
          };
        }
      } catch {}
    }

    // Automatic Dual-Role Enrollment: Ensure bidder has a registered tasker profile
    try {
      const profilesTable = (schema as any).profiles;
      const taskerProfilesTable =
        (schema as any).taskerProfiles || (schema as any).tasker_profiles;

      if (profilesTable) {
        await db
          .insert(profilesTable)
          .values({
            userId: taskerId,
            isTasker: true,
            updatedAt: new Date(),
          } as any)
          .onConflictDoUpdate({
            target: profilesTable.userId,
            set: { isTasker: true, updatedAt: new Date() } as any,
          });
      }

      if (taskerProfilesTable) {
        await db
          .insert(taskerProfilesTable)
          .values({
            userId: taskerId,
            isVerified: false,
            hourlyRate: 15000,
            currency: "NGN",
          } as any)
          .onConflictDoNothing();
      }
    } catch (enrollErr) {
      console.warn("Auto-enroll tasker profile fallback:", enrollErr);
    }

    let createdBidId = `bid_${Date.now()}`;

    if (bidsTable) {
      try {
        const [newBid] = await db
          .insert(bidsTable)
          .values({
            taskId,
            taskerId,
            workerId: taskerId,
            amount: amount.toString(),
            message,
            estimatedDuration: estimatedDuration || null,
            status: "pending",
          } as any)
          .returning({ id: (bidsTable as any).id });

        createdBidId = newBid?.id || createdBidId;
      } catch (insertBidErr: any) {
        await db.execute(sql`
          INSERT INTO bids (
            task_id,
            tasker_id,
            amount,
            message,
            estimated_duration,
            status,
            created_at,
            updated_at
          ) VALUES (
            ${taskId}::uuid,
            ${taskerId}::uuid,
            ${amount},
            ${message},
            ${estimatedDuration || null},
            'pending',
            NOW(),
            NOW()
          );
        `);
      }
    }

    if (notifications) {
      try {
        await db.insert(notifications).values({
          userId: task.customerId,
          type: "bid_received",
          title: "New Offer Received",
          body: `A tasker submitted an offer of ${formatNGN(amount)} on "${task.title}".`,
          isRead: false,
        } as any);
      } catch {}
    }

    revalidatePath(`/tasks/${taskId}`);
    safeRevalidateTag("tasks");
    safeRevalidateTag("bids");
    safeRevalidateTag("taskers");

    return { success: true, data: { bidId: createdBidId } };
  } catch (error: any) {
    console.error("createBidAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to submit offer.",
    };
  }
}

export async function acceptBidAction(
  bidId: string,
): Promise<ActionResponse<{ success: boolean }>> {
  try {
    const customerId = await getAuthenticatedUserId();
    if (!customerId) {
      return { success: false, error: "You must be signed in." };
    }

    let bidTaskId = "";
    let bidWorkerId = "";
    let bidAmount = "0";

    if (bidsTable) {
      const [bid] = await db
        .select({
          id: (bidsTable as any).id,
          taskId: (bidsTable as any).taskId,
          taskerId: (bidsTable as any).taskerId || (bidsTable as any).workerId,
          amount: (bidsTable as any).amount,
          status: (bidsTable as any).status,
        })
        .from(bidsTable)
        .where(eq((bidsTable as any).id, bidId))
        .limit(1);

      if (bid) {
        bidTaskId = bid.taskId;
        bidWorkerId = bid.taskerId;
        bidAmount = bid.amount;
      }
    }

    if (!bidTaskId) {
      return { success: false, error: "Offer not found." };
    }

    const [task] = await db
      .select({
        id: tasksTable.id,
        customerId: tasksTable.customerId,
        status: tasksTable.status,
        title: tasksTable.title,
      })
      .from(tasksTable)
      .where(eq(tasksTable.id, bidTaskId))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found." };
    }

    if (task.customerId !== customerId) {
      return {
        success: false,
        error: "Unauthorized: You do not own this task.",
      };
    }

    if (bidsTable) {
      await db
        .update(bidsTable)
        .set({ status: "accepted", updatedAt: new Date() } as any)
        .where(eq((bidsTable as any).id, bidId));

      await db
        .update(bidsTable)
        .set({ status: "rejected", updatedAt: new Date() } as any)
        .where(
          and(
            eq((bidsTable as any).taskId, task.id),
            sql`${(bidsTable as any).id} != ${bidId}`,
          ),
        );
    }

    await db
      .update(tasksTable)
      .set({
        status: "assigned",
        updatedAt: new Date(),
      } as any)
      .where(eq(tasksTable.id, task.id));

    if (notifications && bidWorkerId) {
      try {
        await db.insert(notifications).values({
          userId: bidWorkerId,
          type: "bid_accepted",
          title: "Offer Accepted!",
          body: `Your offer of ${formatNGN(parseFloat(bidAmount))} on "${task.title}" was accepted.`,
          isRead: false,
        } as any);
      } catch {}
    }

    revalidatePath(`/tasks/${task.id}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("bids");

    return { success: true, data: { success: true } };
  } catch (error: any) {
    console.error("acceptBidAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to accept offer.",
    };
  }
}

export async function updateTaskStatusAction(
  taskId: string,
  newStatus: "in_progress" | "completed" | "cancelled" | "open",
): Promise<ActionResponse<{ status: string }>> {
  try {
    const customerId = await getAuthenticatedUserId();
    if (!customerId) {
      return { success: false, error: "You must be signed in." };
    }

    const [task] = await db
      .select({
        id: tasksTable.id,
        customerId: tasksTable.customerId,
        status: tasksTable.status,
      })
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .limit(1);

    if (!task) {
      return { success: false, error: "Task not found." };
    }

    const isCustomer = task.customerId === customerId;

    let isAssignedWorker = false;
    if (bidsTable) {
      try {
        const [acceptedBid] = await db
          .select({
            taskerId:
              (bidsTable as any).taskerId || (bidsTable as any).workerId,
          })
          .from(bidsTable)
          .where(
            and(
              eq((bidsTable as any).taskId, taskId),
              eq((bidsTable as any).status, "accepted"),
            ),
          )
          .limit(1);
        if (acceptedBid && acceptedBid.taskerId === customerId) {
          isAssignedWorker = true;
        }
      } catch {}
    }

    if (!isCustomer && !isAssignedWorker) {
      return { success: false, error: "Unauthorized to update task status." };
    }

    await db
      .update(tasksTable)
      .set({ status: newStatus, updatedAt: new Date() } as any)
      .where(eq(tasksTable.id, taskId));

    revalidatePath(`/tasks/${taskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");

    return { success: true, data: { status: newStatus } };
  } catch (error: any) {
    console.error("updateTaskStatusAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to update task status.",
    };
  }
}