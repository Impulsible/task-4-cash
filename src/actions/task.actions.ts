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
const applicationsTable =
  (schema as any).applications ||
  (schema as any).taskApplications ||
  (schema as any).bids ||
  (schema as any).offers;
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
  redirectUrl?: string;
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

/**
 * Automatically repairs and backfills missing notifications and applications
 * for all directly re-hired/assigned tasks across the platform.
 */
export async function autoRepairRehireNotifications(): Promise<void> {
  try {
    const missingNotifsRes = (await db.execute(sql`
      SELECT 
        t.id as "taskId",
        t.title as "taskTitle",
        t.customer_id as "customerId",
        t.assigned_to_id as "taskerId",
        COALESCE(t.budget, t.budget_min, 10000) as "agreedPrice",
        t.created_at as "createdAt",
        COALESCE(u.name, 'A client') as "clientName"
      FROM tasks t
      LEFT JOIN users u ON u.id = t.customer_id
      WHERE t.assigned_to_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM notifications n 
          WHERE n.user_id = t.assigned_to_id 
            AND (
              n.link LIKE '%' || t.id::text || '%' 
              OR n.task_id = t.id 
              OR (n.metadata IS NOT NULL AND n.metadata->>'taskId' = t.id::text)
            )
        )
      LIMIT 100;
    `)) as any;

    const rows = (missingNotifsRes.rows ? missingNotifsRes.rows : missingNotifsRes) as any[];

    if (rows && rows.length > 0) {
      for (const row of rows) {
        const taskId = String(row.taskId);
        const taskerId = String(row.taskerId);
        const customerId = row.customerId ? String(row.customerId) : null;
        const taskTitle = String(row.taskTitle || "Task");
        const clientName = String(row.clientName || "A client");
        const agreedPrice = Number(row.agreedPrice || 10000);
        const notifTitle = `Direct Re-Hire: ${clientName} booked you! 🎉`;
        const notifMessage = `${clientName} directly re-hired you for "${taskTitle}" (${formatNGN(agreedPrice)}). Check your workspace to review requirements.`;
        const notifLink = `/my-tasks/${taskId}`;
        const notifId = crypto.randomUUID();

        // 1. Insert missing notification
        try {
          await db.execute(sql`
            INSERT INTO notifications (
              id,
              user_id,
              actor_id,
              task_id,
              type,
              title,
              message,
              link,
              action_url,
              is_read,
              metadata,
              created_at
            ) VALUES (
              ${notifId}::uuid,
              ${taskerId}::uuid,
              ${customerId ? sql`${customerId}::uuid` : null},
              ${taskId}::uuid,
              'task_assigned',
              ${notifTitle},
              ${notifMessage},
              ${notifLink},
              ${notifLink},
              false,
              ${JSON.stringify({ taskId, taskTitle, clientName, agreedPrice, isDirectRehire: true })}::jsonb,
              NOW()
            );
          `);
        } catch {
          try {
            await db.execute(sql`
              INSERT INTO notifications (
                id,
                user_id,
                type,
                title,
                message,
                link,
                is_read,
                created_at
              ) VALUES (
                ${notifId}::uuid,
                ${taskerId}::uuid,
                'task_assigned',
                ${notifTitle},
                ${notifMessage},
                ${notifLink},
                false,
                NOW()
              );
            `);
          } catch {}
        }

        // 2. Ensure accepted application record exists
        const appId = crypto.randomUUID();
        try {
          await db.execute(sql`
            INSERT INTO applications (
              id,
              task_id,
              tasker_id,
              proposed_price,
              currency,
              proposal,
              status,
              created_at,
              updated_at
            )
            SELECT 
              ${appId}::uuid,
              ${taskId}::uuid,
              ${taskerId}::uuid,
              ${agreedPrice},
              'NGN',
              ${'Direct VIP Re-Hire booking from ' + clientName},
              'accepted',
              NOW(),
              NOW()
            WHERE NOT EXISTS (
              SELECT 1 FROM applications 
              WHERE task_id = ${taskId}::uuid AND tasker_id = ${taskerId}::uuid
            );
          `);
        } catch {}
      }
    }
  } catch (err) {
    console.warn("autoRepairRehireNotifications fallback error:", err);
  }
}

export async function syncRehireNotificationsAction(): Promise<ActionResponse<{ synced: boolean }>> {
  try {
    await autoRepairRehireNotifications();
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("notifications");
    return { success: true, data: { synced: true } };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to sync notifications" };
  }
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
      const jwtModule = (await import("next-auth/jwt")) as any;
      const decode = jwtModule.decode;
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();

      const cookieNames = [
        "authjs.session-token",
        "__Secure-authjs.session-token",
        "next-auth.session-token",
        "__Secure-next-auth.session-token",
      ];

      const cookieName = cookieNames.find((name) => cookieStore.get(name));
      const rawToken = cookieName ? cookieStore.get(cookieName)?.value : null;

      if (cookieName && rawToken) {
        const token = await decode({
          token: rawToken,
          secret:
            process.env.AUTH_SECRET ||
            process.env.NEXTAUTH_SECRET ||
            "default_secret",
          salt: cookieName,
        });

        if (token) {
          if (token.id) candidateId = String(token.id);
          else if (token.sub) candidateId = String(token.sub);
          else if (token.userId) candidateId = String(token.userId);

          if (token.email) candidateEmail = String(token.email);
        }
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
 * Extracts and uploads media files with strict deduplication by fingerprint.
 */
async function extractAndUploadMedia(
  source: FormData | Record<string, unknown>,
  taskId?: string,
  userId?: string,
): Promise<string[]> {
  const rawFiles: File[] = [];
  const rawUrlStrings: string[] = [];
  const seenFileFingerprints = new Set<string>();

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
          const fingerprint = `${val.name}_${val.size}_${val.lastModified}`;
          if (!seenFileFingerprints.has(fingerprint)) {
            seenFileFingerprints.add(fingerprint);
            rawFiles.push(val);
          }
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
                  if (typeof p === "string" && p.trim())
                    rawUrlStrings.push(p.trim());
                  else if (p && typeof p === "object") {
                    const u =
                      (p as any).url ||
                      (p as any).secure_url ||
                      (p as any).src ||
                      (p as any).fileUrl;
                    if (u) rawUrlStrings.push(String(u));
                  }
                }
                continue;
              }
            } catch {}
          }
          if (trimmed.includes(",") && !trimmed.startsWith("data:")) {
            rawUrlStrings.push(
              ...trimmed
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            );
            continue;
          }
          rawUrlStrings.push(trimmed);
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
            if (item instanceof File && item.size > 0) {
              const fingerprint = `${item.name}_${item.size}_${item.lastModified}`;
              if (!seenFileFingerprints.has(fingerprint)) {
                seenFileFingerprints.add(fingerprint);
                rawFiles.push(item);
              }
            } else if (typeof item === "string" && item.trim()) {
              rawUrlStrings.push(item.trim());
            } else if (item && typeof item === "object") {
              const u =
                (item as any).url ||
                (item as any).secure_url ||
                (item as any).src ||
                (item as any).fileUrl;
              if (u) rawUrlStrings.push(String(u));
            }
          }
        } else if (val instanceof File && val.size > 0) {
          const fingerprint = `${val.name}_${val.size}_${val.lastModified}`;
          if (!seenFileFingerprints.has(fingerprint)) {
            seenFileFingerprints.add(fingerprint);
            rawFiles.push(val);
          }
        } else if (typeof val === "string" && val.trim()) {
          rawUrlStrings.push(val.trim());
        }
      }
    }
  }

  const cleanUrls: string[] = [];

  for (const item of rawUrlStrings) {
    if (!item) continue;
    const trimmed = item.replace(/^["'](.*)["']$/, "$1").trim();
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
      trimmed.startsWith("/uploads/") ||
      trimmed.startsWith("data:")
    ) {
      cleanUrls.push(trimmed);
    }
  }

  for (const file of rawFiles) {
    try {
      const uploadedUrl = await uploadMediaToBucket(file, taskId, userId);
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
 */
async function saveTaskMediaUrls(
  taskId: string,
  mediaUrls: string[],
): Promise<void> {
  if (!taskId) return;

  const safeArray = Array.isArray(mediaUrls) ? mediaUrls.filter(Boolean) : [];
  const jsonArrayStr = JSON.stringify(safeArray);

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

  if (safeArray.length > 0) {
    try {
      await db.execute(
        sql`DELETE FROM task_images WHERE task_id = ${taskId}::uuid;`,
      );
    } catch {
      try {
        await db.execute(
          sql`DELETE FROM task_images WHERE task_id = ${taskId};`,
        );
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
 * Helper to resolve dynamic Nigerian Location and eliminate duplicate location strings.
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
      taskType: "remote" as const,
      state: "Remote",
      lga: "Remote",
      city: "Remote",
      address: null,
      location: "Remote / Online",
    };
  }

  const rawStateInput = getField(payload, "state", "stateName") || "Lagos";
  const rawLgaInput = getField(payload, "lga", "area", "city") || "Ikeja";

  const stripStateWord = (val: string) => val.replace(/\bstate\b/gi, "").trim();

  const cleanState = rawStateInput.trim().replace(/\s+/g, " ") || "Lagos";
  const cleanLga = rawLgaInput.trim().replace(/\s+/g, " ") || "Ikeja";

  const normState = stripStateWord(cleanState) || cleanState;
  const normLga = stripStateWord(cleanLga) || cleanLga;

  let location = "Lagos, Nigeria";

  if (
    (!normLga || normLga.toLowerCase() === "lagos") &&
    (!normState || normState.toLowerCase() === "lagos")
  ) {
    location = "Lagos, Nigeria";
  } else if (normLga.toLowerCase() === normState.toLowerCase()) {
    location = `${normLga}, Nigeria`;
  } else if (normLga && normState) {
    location = `${normLga}, ${normState}`;
  } else if (normLga) {
    location = `${normLga}, Nigeria`;
  } else if (normState) {
    location = `${normState}, Nigeria`;
  }

  return {
    locationType: "physical",
    taskType: "physical" as const,
    state: normState || cleanState,
    lga: normLga || cleanLga,
    city: normLga || cleanLga,
    address: null,
    location,
  };
}

/**
 * Helper to resolve exact 1:1 Budget ranges vs Fixed without kobo distortion.
 */
function resolveTaskBudget(payload: FormData | Record<string, unknown>) {
  const budgetType = getField(payload, "budgetType", "budget_type") || "fixed";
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
    budgetMax: parsedMax > 0 ? parsedMax : parsedMin > 0 ? parsedMin : null,
  };
}

export async function createTaskAction(
  arg1: FormData | Record<string, unknown> | ActionResponse | null,
  arg2?: FormData | Record<string, unknown> | null,
): Promise<ActionResponse<{ taskId: string }>> {
  try {
    await autoRepairMediaUrls();
    await autoRepairRehireNotifications();

    const payload = (arg2 && !(arg2 instanceof Event) ? arg2 : arg1) as
      FormData | Record<string, unknown>;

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

    // Direct Re-Hire Tasker Parameter
    const directTaskerId = getField(
      payload,
      "directTaskerId",
      "direct_tasker_id",
      "taskerId",
      "assignedToId",
      "assigned_to_id",
    );
    const isDirectRehire = Boolean(directTaskerId);
    const initialStatus = isDirectRehire ? "assigned" : "open";

    const loc = resolveTaskLocation(payload);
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

    const mediaUrls = await extractAndUploadMedia(payload, newId, customerId);
    const mediaUrlsJsonStr = JSON.stringify(mediaUrls);

    let insertSucceeded = false;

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
        status: initialStatus,
        isUrgent,
        dueDate,
        mediaUrls: mediaUrls as any,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      if (resolvedCategoryId) {
        insertData.categoryId = resolvedCategoryId;
      }
      if (isDirectRehire && directTaskerId) {
        insertData.assignedToId = directTaskerId;
      }

      await db.insert(tasksTable).values(insertData);
      insertSucceeded = true;
    } catch (insertError: any) {
      console.warn("Standard insert fallback:", insertError?.message);
    }

    if (!insertSucceeded) {
      try {
        await db.execute(sql`
          INSERT INTO tasks (
            id,
            customer_id,
            assigned_to_id,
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
            ${isDirectRehire ? sql`${directTaskerId}::uuid` : null},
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
            ${initialStatus},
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
            assigned_to_id,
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
            ${isDirectRehire ? directTaskerId : null},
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
            ${initialStatus},
            ${mediaUrlsJsonStr}::jsonb,
            NOW(),
            NOW()
          );
        `);
        insertSucceeded = true;
      }
    }

    await saveTaskMediaUrls(newId, mediaUrls);

    // ── VIP DIRECT RE-HIRE NOTIFICATION & ACCEPTED APPLICATION ──
    if (isDirectRehire && directTaskerId) {
      const bidId = crypto.randomUUID();
      const agreedPrice = bgt.budget || bgt.budgetMin || 10000;

      // Fetch customer name for clean notifications & proposal description
      let clientName = "A client";
      try {
        const usersTable = (schema as any).users;
        if (usersTable) {
          const [u] = await db
            .select({ name: usersTable.name })
            .from(usersTable)
            .where(eq(usersTable.id, customerId))
            .limit(1);
          if (u?.name && String(u.name).trim()) clientName = String(u.name).trim();
        }
      } catch {
        try {
          const rawUser = (await db.execute(sql`
            SELECT name FROM users WHERE id = ${customerId}::uuid OR id = ${customerId} LIMIT 1;
          `)) as any;
          const u = rawUser.rows ? rawUser.rows[0] : rawUser[0];
          if (u?.name && String(u.name).trim()) clientName = String(u.name).trim();
        } catch {}
      }

      // 1. Insert auto-accepted application into primary applications table
      let appInserted = false;
      if (applicationsTable) {
        try {
          await db.insert(applicationsTable).values({
            id: bidId,
            taskId: newId,
            taskerId: directTaskerId,
            applicantId: directTaskerId,
            workerId: directTaskerId,
            proposedPrice: agreedPrice.toString(),
            amount: agreedPrice.toString(),
            currency: "NGN",
            proposal: `Direct VIP Re-Hire booking from ${clientName}.`,
            message: `Direct VIP Re-Hire booking from ${clientName}.`,
            status: "accepted",
            createdAt: new Date(),
            updatedAt: new Date(),
          } as any);
          appInserted = true;
        } catch (appErr) {
          console.warn("Drizzle application insert error:", appErr);
        }
      }

      if (!appInserted) {
        try {
          await db.execute(sql`
            INSERT INTO applications (
              id,
              task_id,
              tasker_id,
              proposed_price,
              currency,
              proposal,
              status,
              created_at,
              updated_at
            ) VALUES (
              ${bidId}::uuid,
              ${newId}::uuid,
              ${directTaskerId}::uuid,
              ${agreedPrice},
              'NGN',
              ${'Direct VIP Re-Hire booking from ' + clientName},
              'accepted',
              NOW(),
              NOW()
            )
            ON CONFLICT DO NOTHING;
          `);
          appInserted = true;
        } catch {}
      }

      // Legacy mirror into task_applications & bids
      try {
        await db.execute(sql`
          INSERT INTO task_applications (
            id,
            task_id,
            applicant_id,
            tasker_id,
            proposed_price,
            proposal,
            status,
            created_at,
            updated_at
          ) VALUES (
            ${bidId}::uuid,
            ${newId}::uuid,
            ${directTaskerId}::uuid,
            ${directTaskerId}::uuid,
            ${agreedPrice},
            ${'Direct VIP Re-Hire booking from ' + clientName},
            'accepted',
            NOW(),
            NOW()
          )
          ON CONFLICT DO NOTHING;
        `);
      } catch {}

      try {
        await db.execute(sql`
          INSERT INTO bids (
            id,
            task_id,
            tasker_id,
            amount,
            message,
            status,
            created_at,
            updated_at
          ) VALUES (
            ${bidId}::uuid,
            ${newId}::uuid,
            ${directTaskerId}::uuid,
            ${agreedPrice},
            ${'Direct VIP Re-Hire booking from ' + clientName},
            'accepted',
            NOW(),
            NOW()
          )
          ON CONFLICT DO NOTHING;
        `);
      } catch {}

      // 2. Dispatch VIP In-App Notification to Tasker
      const notifId = crypto.randomUUID();
      const notifTitle = `Direct Re-Hire: ${clientName} booked you! 🎉`;
      const notifMessage = `${clientName} directly re-hired you for "${title}" (${formatNGN(agreedPrice)}). Check your workspace to review requirements.`;
      const notifLink = `/my-tasks/${newId}`;

      let notifCreated = false;
      if (notifications) {
        try {
          await db.insert(notifications).values({
            id: notifId,
            userId: directTaskerId,
            actorId: customerId,
            taskId: newId,
            type: "task_assigned",
            title: notifTitle,
            message: notifMessage,
            content: notifMessage,
            body: notifMessage,
            link: notifLink,
            actionUrl: notifLink,
            isRead: false,
            metadata: {
              taskId: newId,
              taskTitle: title,
              clientName,
              agreedPrice,
              isDirectRehire: true,
            },
            createdAt: new Date(),
          } as any);
          notifCreated = true;
        } catch (notifErr) {
          console.warn("Drizzle direct booking notification insert fallback:", notifErr);
        }
      }

      if (!notifCreated) {
        try {
          await db.execute(sql`
            INSERT INTO notifications (
              id,
              user_id,
              actor_id,
              task_id,
              type,
              title,
              message,
              link,
              action_url,
              is_read,
              metadata,
              created_at
            ) VALUES (
              ${notifId}::uuid,
              ${directTaskerId}::uuid,
              ${customerId}::uuid,
              ${newId}::uuid,
              'task_assigned',
              ${notifTitle},
              ${notifMessage},
              ${notifLink},
              ${notifLink},
              false,
              ${JSON.stringify({ taskId: newId, taskTitle: title, clientName, agreedPrice, isDirectRehire: true })}::jsonb,
              NOW()
            );
          `);
          notifCreated = true;
        } catch {
          try {
            await db.execute(sql`
              INSERT INTO notifications (
                id,
                user_id,
                type,
                title,
                message,
                link,
                is_read,
                metadata,
                created_at
              ) VALUES (
                ${notifId}::uuid,
                ${directTaskerId}::uuid,
                'task_assigned',
                ${notifTitle},
                ${notifMessage},
                ${notifLink},
                false,
                ${JSON.stringify({ taskId: newId, taskTitle: title, clientName, agreedPrice, isDirectRehire: true })}::jsonb,
                NOW()
              );
            `);
            notifCreated = true;
          } catch {
            try {
              await db.execute(sql`
                INSERT INTO notifications (
                  id,
                  user_id,
                  title,
                  message,
                  link,
                  is_read,
                  created_at
                ) VALUES (
                  ${notifId}::uuid,
                  ${directTaskerId}::uuid,
                  ${notifTitle},
                  ${notifMessage},
                  ${notifLink},
                  false,
                  NOW()
                );
              `);
              notifCreated = true;
            } catch {}
          }
        }
      }
    }

    revalidatePath("/tasks");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/tasker/tasks");
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    revalidatePath("/notifications");
    revalidatePath(`/tasks/${newId}`);
    revalidatePath(`/my-tasks/${newId}`);
    safeRevalidateTag("tasks");
    safeRevalidateTag("my-tasks");
    safeRevalidateTag("notifications");
    safeRevalidateTag("tasker-dashboard");

    const destination = `/my-tasks/${newId}`;

    return {
      success: true,
      taskId: newId,
      redirectTo: destination,
      redirectUrl: destination,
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
    await autoRepairRehireNotifications();

    let targetTaskId = "";
    let payload: FormData | Record<string, unknown> = {};

    if (typeof arg1 === "string") {
      targetTaskId = arg1;
      payload = (arg3 || arg2 || {}) as FormData | Record<string, unknown>;
    } else if (typeof arg2 === "string") {
      targetTaskId = arg2;
      payload = (arg3 || arg1 || {}) as FormData | Record<string, unknown>;
    } else if (arg1 && typeof arg1 === "object") {
      payload = (arg2 && arg2 instanceof FormData ? arg2 : arg1) as
        FormData | Record<string, unknown>;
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

    const isUrgentRaw = getField(payload, "isUrgent", "is_urgent", "urgent");
    const isUrgent =
      isUrgentRaw === "true" || isUrgentRaw === "on" || isUrgentRaw === "1";
    const dueDateRaw = getField(payload, "dueDate", "due_date", "deadline");
    const dueDate = dueDateRaw ? new Date(dueDateRaw) : null;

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
          dueDate,
          isUrgent,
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
            due_date = ${dueDate ? dueDate.toISOString() : null},
            is_urgent = ${isUrgent},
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
            due_date = ${dueDate ? dueDate.toISOString() : null},
            is_urgent = ${isUrgent},
            media_urls = ${mediaUrlsJsonStr}::jsonb,
            updated_at = NOW()
          WHERE id = ${targetTaskId};
        `);
      }
    }

    await saveTaskMediaUrls(targetTaskId, mediaUrls);

    revalidatePath("/tasks");
    revalidatePath("/tasker/dashboard");
    revalidatePath(`/tasks/${targetTaskId}`);
    revalidatePath(`/my-tasks/${targetTaskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    revalidatePath("/notifications");
    safeRevalidateTag("tasks");
    safeRevalidateTag("my-tasks");
    safeRevalidateTag("notifications");
    safeRevalidateTag("tasker-dashboard");

    return {
      success: true,
      taskId: targetTaskId,
      redirectTo: `/my-tasks/${targetTaskId}`,
      redirectUrl: `/my-tasks/${targetTaskId}`,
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

export async function publishTaskAction(
  taskId: string,
): Promise<ActionResponse<{ published: boolean }>> {
  try {
    const customerId = await getAuthenticatedUserId();
    if (!customerId) {
      return {
        success: false,
        error: "You must be signed in to publish this task.",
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

    await db
      .update(tasksTable)
      .set({ status: "open", updatedAt: new Date() } as any)
      .where(eq(tasksTable.id, taskId));

    revalidatePath("/tasks");
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("my-tasks");

    return { success: true, data: { published: true } };
  } catch (error: any) {
    console.error("publishTaskAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to publish task.",
    };
  }
}

export async function deleteDraftAction(
  taskId: string,
): Promise<ActionResponse<{ deleted: boolean }>> {
  try {
    const customerId = await getAuthenticatedUserId();
    if (!customerId) {
      return {
        success: false,
        error: "You must be signed in to delete this draft.",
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

    await db.delete(tasksTable).where(eq(tasksTable.id, taskId));

    try {
      await db.execute(
        sql`DELETE FROM media_bucket WHERE task_id = ${taskId}::uuid;`,
      );
    } catch {}

    revalidatePath("/tasks");
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");

    return { success: true, data: { deleted: true } };
  } catch (error: any) {
    console.error("deleteDraftAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to delete draft.",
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
    revalidatePath("/tasker/dashboard");
    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("tasker-dashboard");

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
      await db.execute(
        sql`DELETE FROM media_bucket WHERE task_id = ${taskId}::uuid;`,
      );
    } catch {
      try {
        await db.execute(
          sql`DELETE FROM media_bucket WHERE task_id = ${taskId};`,
        );
      } catch {}
    }

    try {
      await db.execute(
        sql`DELETE FROM task_images WHERE task_id = ${taskId}::uuid;`,
      );
    } catch {
      try {
        await db.execute(
          sql`DELETE FROM task_images WHERE task_id = ${taskId};`,
        );
      } catch {}
    }

    revalidatePath("/tasks");
    revalidatePath("/tasker/dashboard");
    revalidatePath("/dashboard");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("tasker-dashboard");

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

    const amountRaw = getField(
      formData,
      "amount",
      "price",
      "bidAmount",
      "proposedPrice",
    );
    const message = getField(
      formData,
      "message",
      "coverLetter",
      "details",
      "proposal",
    );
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

    // Fetch tasker's Name and Image for Personalized Notifications
    let taskerName = "A Tasker";
    let taskerImage: string | null = null;
    try {
      const userRows = (await db.execute(sql`
        SELECT name, image FROM users WHERE id = ${taskerId}::uuid OR id = ${taskerId} LIMIT 1;
      `)) as any;
      const u = userRows.rows ? userRows.rows[0] : userRows[0];
      if (u?.name && String(u.name).trim()) taskerName = String(u.name).trim();
      if (u?.image && String(u.image).trim())
        taskerImage = String(u.image).trim();
    } catch {
      try {
        const usersTable = (schema as any).users;
        if (usersTable) {
          const [u] = await db
            .select({ name: usersTable.name, image: usersTable.image })
            .from(usersTable)
            .where(eq(usersTable.id, taskerId))
            .limit(1);
          if (u?.name && String(u.name).trim())
            taskerName = String(u.name).trim();
          if (u?.image && String(u.image).trim())
            taskerImage = String(u.image).trim();
        }
      } catch {}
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

    // Automatic Dual-Role Enrollment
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

    let createdBidId = crypto.randomUUID();

    // 1. Insert into applications / bids table
    if (applicationsTable) {
      try {
        const [newBid] = await db
          .insert(applicationsTable)
          .values({
            id: createdBidId,
            taskId,
            taskerId,
            applicantId: taskerId,
            workerId: taskerId,
            proposedPrice: amount.toString(),
            amount: amount.toString(),
            currency: "NGN",
            proposal: message,
            message,
            estimatedDuration: estimatedDuration || null,
            status: "pending",
            createdAt: new Date(),
            updatedAt: new Date(),
          } as any)
          .returning({ id: (applicationsTable as any).id });

        createdBidId = newBid?.id || createdBidId;
      } catch (insertBidErr: any) {
        await db.execute(sql`
          INSERT INTO applications (
            id,
            task_id,
            tasker_id,
            proposed_price,
            currency,
            proposal,
            estimated_duration,
            status,
            created_at,
            updated_at
          ) VALUES (
            ${createdBidId}::uuid,
            ${taskId}::uuid,
            ${taskerId}::uuid,
            ${amount},
            'NGN',
            ${message},
            ${estimatedDuration || null},
            'pending',
            NOW(),
            NOW()
          );
        `);
      }
    }

    // 2. Sync into task_applications & bids for legacy schemas
    try {
      await db.execute(sql`
        INSERT INTO task_applications (
          id,
          task_id,
          applicant_id,
          tasker_id,
          proposed_price,
          proposal,
          estimated_duration,
          status,
          created_at,
          updated_at
        ) VALUES (
          ${createdBidId}::uuid,
          ${taskId}::uuid,
          ${taskerId}::uuid,
          ${taskerId}::uuid,
          ${amount},
          ${message},
          ${estimatedDuration || null},
          'pending',
          NOW(),
          NOW()
        );
      `);
    } catch {}

    try {
      await db.execute(sql`
        INSERT INTO bids (
          id,
          task_id,
          tasker_id,
          amount,
          message,
          estimated_duration,
          status,
          created_at,
          updated_at
        ) VALUES (
          ${createdBidId}::uuid,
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
    } catch {}

    // 3. Dispatch Notification with tasker's Name & Details to Task Creator
    if (notifications) {
      const notifTitle = `New Quote from ${taskerName}`;
      const notifMessage = `${taskerName} submitted an offer of ${formatNGN(amount)} on "${task.title}". Click to review their proposal.`;
      const notifLink = `/my-tasks/${taskId}`;
      const notifId = crypto.randomUUID();

      try {
        await db.insert(notifications).values({
          id: notifId,
          userId: task.customerId,
          actorId: taskerId,
          taskId: taskId,
          type: "quote",
          title: notifTitle,
          message: notifMessage,
          content: notifMessage,
          body: notifMessage,
          link: notifLink,
          actionUrl: notifLink,
          isRead: false,
          metadata: {
            taskerId: taskerId,
            taskerName,
            taskerImage,
            taskId,
            taskTitle: task.title,
            proposedPrice: amount,
          },
          createdAt: new Date(),
        } as any);
      } catch {
        try {
          await db.execute(sql`
            INSERT INTO notifications (
              id,
              user_id,
              actor_id,
              task_id,
              type,
              title,
              message,
              link,
              action_url,
              is_read,
              metadata,
              created_at
            ) VALUES (
              ${notifId}::uuid,
              ${task.customerId}::uuid,
              ${taskerId}::uuid,
              ${taskId}::uuid,
              'quote',
              ${notifTitle},
              ${notifMessage},
              ${notifLink},
              ${notifLink},
              false,
              ${JSON.stringify({
                taskerId: taskerId,
                taskerName,
                taskerImage,
                taskId,
                taskTitle: task.title,
                proposedPrice: amount,
              })}::jsonb,
              NOW()
            );
          `);
        } catch {
          try {
            await db.execute(sql`
              INSERT INTO notifications (
                id,
                user_id,
                type,
                title,
                message,
                link,
                is_read,
                created_at
              ) VALUES (
                ${notifId}::uuid,
                ${task.customerId}::uuid,
                'quote',
                ${notifTitle},
                ${notifMessage},
                ${notifLink},
                false,
                NOW()
              );
            `);
          } catch {}
        }
      }
    }

    revalidatePath(`/tasks/${taskId}`);
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath("/tasker/dashboard");
    revalidatePath("/tasks");
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    safeRevalidateTag("tasks");
    safeRevalidateTag("bids");
    safeRevalidateTag("taskers");
    safeRevalidateTag("notifications");
    safeRevalidateTag("tasker-dashboard");

    return { success: true, data: { bidId: createdBidId } };
  } catch (error: any) {
    console.error("createBidAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to submit offer.",
    };
  }
}

export const makeOfferAction = createBidAction;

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

    if (applicationsTable) {
      const [bid] = await db
        .select({
          id: (applicationsTable as any).id,
          taskId: (applicationsTable as any).taskId,
          taskerId:
            (applicationsTable as any).taskerId ||
            (applicationsTable as any).applicantId ||
            (applicationsTable as any).workerId,
          amount:
            (applicationsTable as any).proposedPrice ||
            (applicationsTable as any).amount,
          status: (applicationsTable as any).status,
        })
        .from(applicationsTable)
        .where(eq((applicationsTable as any).id, bidId))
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

    if (applicationsTable) {
      await db
        .update(applicationsTable)
        .set({ status: "accepted", updatedAt: new Date() } as any)
        .where(eq((applicationsTable as any).id, bidId));

      await db
        .update(applicationsTable)
        .set({ status: "rejected", updatedAt: new Date() } as any)
        .where(
          and(
            eq((applicationsTable as any).taskId, task.id),
            sql`${(applicationsTable as any).id} != ${bidId}`,
          ),
        );
    }

    // Sync task_applications and applications status
    try {
      await db.execute(sql`
        UPDATE applications 
        SET status = 'accepted', updated_at = NOW() 
        WHERE (id = ${bidId}::uuid OR task_id = ${task.id}::uuid)
          AND tasker_id = ${bidWorkerId}::uuid;
      `);
      await db.execute(sql`
        UPDATE applications 
        SET status = 'rejected', updated_at = NOW() 
        WHERE task_id = ${task.id}::uuid AND id != ${bidId}::uuid;
      `);
    } catch {}

    try {
      await db.execute(sql`
        UPDATE task_applications 
        SET status = 'accepted', updated_at = NOW() 
        WHERE (id = ${bidId}::uuid OR task_id = ${task.id}::uuid)
          AND (applicant_id = ${bidWorkerId}::uuid OR tasker_id = ${bidWorkerId}::uuid);
      `);
      await db.execute(sql`
        UPDATE task_applications 
        SET status = 'rejected', updated_at = NOW() 
        WHERE task_id = ${task.id}::uuid AND id != ${bidId}::uuid;
      `);
    } catch {}

    await db
      .update(tasksTable)
      .set({
        status: "assigned",
        assignedToId: bidWorkerId,
        updatedAt: new Date(),
      } as any)
      .where(eq(tasksTable.id, task.id));

    if (notifications && bidWorkerId) {
      const notifId = crypto.randomUUID();
      const notifTitle = "Quote Accepted! You're Hired 🎉";
      const notifMessage = `Your quote for "${task.title}" was accepted. Escrow is funded.`;
      const notifLink = `/my-tasks/${task.id}`;

      try {
        await db.insert(notifications).values({
          id: notifId,
          userId: bidWorkerId,
          actorId: customerId,
          taskId: task.id,
          type: "task_assigned",
          title: notifTitle,
          message: notifMessage,
          content: notifMessage,
          body: notifMessage,
          link: notifLink,
          actionUrl: notifLink,
          isRead: false,
          metadata: {
            taskId: task.id,
            taskTitle: task.title,
            customerId,
          },
          createdAt: new Date(),
        } as any);
      } catch {
        try {
          await db.execute(sql`
            INSERT INTO notifications (
              id,
              user_id,
              actor_id,
              task_id,
              type,
              title,
              message,
              link,
              action_url,
              is_read,
              created_at
            ) VALUES (
              ${notifId}::uuid,
              ${bidWorkerId}::uuid,
              ${customerId}::uuid,
              ${task.id}::uuid,
              'task_assigned',
              ${notifTitle},
              ${notifMessage},
              ${notifLink},
              ${notifLink},
              false,
              NOW()
            );
          `);
        } catch {}
      }
    }

    revalidatePath(`/tasks/${task.id}`);
    revalidatePath(`/my-tasks/${task.id}`);
    revalidatePath("/tasker/dashboard");
    revalidatePath("/dashboard");
    revalidatePath("/notifications");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("bids");
    safeRevalidateTag("notifications");
    safeRevalidateTag("tasker-dashboard");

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
    if (applicationsTable) {
      try {
        const [acceptedBid] = await db
          .select({
            taskerId:
              (applicationsTable as any).taskerId ||
              (applicationsTable as any).applicantId ||
              (applicationsTable as any).workerId,
          })
          .from(applicationsTable)
          .where(
            and(
              eq((applicationsTable as any).taskId, taskId),
              eq((applicationsTable as any).status, "accepted"),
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
    revalidatePath(`/my-tasks/${taskId}`);
    revalidatePath("/tasker/dashboard");
    revalidatePath("/dashboard");
    revalidatePath("/notifications");
    revalidatePath("/my-tasks");
    safeRevalidateTag("tasks");
    safeRevalidateTag("notifications");
    safeRevalidateTag("tasker-dashboard");

    return { success: true, data: { status: newStatus } };
  } catch (error: any) {
    console.error("updateTaskStatusAction Error:", error);
    return {
      success: false,
      error: error?.message || "Failed to update task status.",
    };
  }
}