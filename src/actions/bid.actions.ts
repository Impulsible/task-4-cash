"use server";

import { revalidatePath } from "next/cache";
import crypto from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";

export interface BidActionResult {
  success: boolean;
  error?: string;
  bidId?: string;
  offerId?: string;
  message?: string;
}

type Row = Record<string, unknown>;

function toRows(result: unknown): Row[] {
  if (Array.isArray(result)) return result as Row[];
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as { rows?: unknown }).rows;
    if (Array.isArray(rows)) return rows as Row[];
  }
  return [];
}

async function getExistingColumns(tableName: string): Promise<Set<string>> {
  try {
    const res = await db.execute(
      sql`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ${tableName}`
    );
    return new Set<string>(toRows(res).map((r) => String(r.column_name)));
  } catch {
    return new Set<string>();
  }
}

async function findBidsTable(): Promise<string | null> {
  try {
    const res = await db.execute(
      sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
    );
    const names = toRows(res).map((r) => String(r.table_name));

    const preferred = [
      "bids",
      "quotes",
      "offers",
      "proposals",
      "task_bids",
      "task_quotes",
      "task_offers",
      "applications",
    ];
    for (const p of preferred) {
      if (names.includes(p)) return p;
    }

    const fuzzy = names.find((n) => /bid|quote|offer|proposal/i.test(n));
    return fuzzy ?? null;
  } catch {
    return null;
  }
}

function pickColumn(existing: Set<string>, candidates: string[]): string | null {
  for (const c of candidates) {
    if (existing.has(c)) return c;
  }
  return null;
}

const AMOUNT_COLS = ["amount", "price", "bid_amount", "quote_amount", "offered_price", "total", "fee"];
const MSG_COLS = ["message", "proposal", "cover_letter", "pitch", "notes", "comment", "details", "description"];
const TASKER_COLS = ["tasker_id", "user_id", "provider_id", "freelancer_id", "author_id", "applicant_id"];
const TASK_FK_COLS = ["task_id", "job_id"];

export async function findUserBidForTask(
  tableName: string,
  taskId: string,
  userId: string
): Promise<{ id: string; amountNaira: number; message: string; status: string } | null> {
  try {
    const res = await db.execute(
      sql`SELECT * FROM ${sql.raw(`"${tableName}"`)} WHERE task_id = ${taskId} LIMIT 100`
    );
    const all = toRows(res);
    const cols = await getExistingColumns(tableName);
    const taskerCol = pickColumn(cols, TASKER_COLS);
    const amountCol = pickColumn(cols, AMOUNT_COLS);
    const msgCol = pickColumn(cols, MSG_COLS);

    const mine = all.find((r) => {
      if (taskerCol && r[taskerCol] != null) {
        return String(r[taskerCol]) === String(userId);
      }
      return false;
    });

    if (!mine) return null;

    const rawAmt = Number(amountCol ? mine[amountCol] ?? 0 : 0);
    const status = String(mine.status ?? "pending");
    if (status === "withdrawn") return null;

    return {
      id: String(mine.id),
      amountNaira: Math.round(rawAmt / 100),
      message: String(msgCol ? mine[msgCol] ?? "" : ""),
      status,
    };
  } catch {
    return null;
  }
}

export async function createBidAction(formData: FormData): Promise<BidActionResult> {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Please log in as a tasker to send a quote." };
  }

  const taskId = (formData.get("taskId") as string)?.trim();
  const rawAmount = Number(formData.get("amount"));
  const message = (formData.get("message") as string)?.trim();

  if (!taskId) return { success: false, error: "Task ID is missing." };
  if (!rawAmount || rawAmount < 1000) {
    return { success: false, error: "Minimum quote is ₦1,000." };
  }
  if (!message || message.length < 10) {
    return { success: false, error: "Please write a short pitch (at least 10 characters) explaining what is included." };
  }

  try {
    const taskRes = await db.execute(sql`SELECT * FROM tasks WHERE id = ${taskId} LIMIT 1`);
    const task = toRows(taskRes)[0];
    if (!task) return { success: false, error: "This task no longer exists." };
    if (task.status !== "open") return { success: false, error: "This task is no longer accepting quotes." };
    if (String(task.customer_id) === user.id) {
      return { success: false, error: "You cannot quote on your own task." };
    }

    const tableName = await findBidsTable();
    if (!tableName) {
      return {
        success: false,
        error: "No bids or quotes table was found in your database.",
      };
    }

    const existingMine = await findUserBidForTask(tableName, taskId, user.id);
    if (existingMine) {
      const fd = new FormData();
      fd.append("bidId", existingMine.id);
      fd.append("taskId", taskId);
      fd.append("amount", String(rawAmount));
      fd.append("message", message);
      return updateBidAction(fd);
    }

    const cols = await getExistingColumns(tableName);
    const amountCol = pickColumn(cols, AMOUNT_COLS);
    const msgCol = pickColumn(cols, MSG_COLS);
    const taskerCol = pickColumn(cols, TASKER_COLS);
    const taskCol = pickColumn(cols, TASK_FK_COLS) ?? "task_id";

    const bidId = crypto.randomUUID();
    const values: Record<string, unknown> = {
      id: bidId,
      [taskCol]: taskId,
      [taskerCol ?? "tasker_id"]: user.id,
    };
    if (amountCol) values[amountCol] = Math.round(rawAmount * 100);
    if (msgCol) values[msgCol] = message;
    if (cols.has("status")) values.status = "pending";
    if (cols.has("created_at")) values.created_at = new Date();
    if (cols.has("updated_at")) values.updated_at = new Date();

    if (!cols.has("id")) delete values.id;

    const entries = Object.entries(values);
    const colSql = entries.map(([k]) => sql.raw(`"${k}"`));
    const valSql = entries.map(([, v]) => sql`${v}`);

    await db.execute(
      sql`INSERT INTO ${sql.raw(`"${tableName}"`)} (${sql.join(colSql, sql`, `)}) VALUES (${sql.join(valSql, sql`, `)})`
    );

    revalidatePath(`/tasks/${taskId}`);
    return { success: true, bidId, offerId: bidId, message: "Your quote has been sent to the customer!" };
  } catch (err: unknown) {
    console.error("[createBidAction Error]:", err);
    const msg = err instanceof Error ? err.message : "Failed to submit quote.";
    return { success: false, error: msg };
  }
}

export async function updateBidAction(formData: FormData): Promise<BidActionResult> {
  const user = await getCurrentUser();
  if (!user || !user.id) {
    return { success: false, error: "Please log in to update your quote." };
  }

  const bidId = (formData.get("bidId") as string)?.trim();
  const taskId = (formData.get("taskId") as string)?.trim();
  const rawAmount = Number(formData.get("amount"));
  const message = (formData.get("message") as string)?.trim();

  if (!bidId || !taskId) return { success: false, error: "Missing bid reference." };
  if (!rawAmount || rawAmount < 1000) return { success: false, error: "Minimum quote is ₦1,000." };
  if (!message || message.length < 10) return { success: false, error: "Message must be at least 10 characters." };

  try {
    const tableName = await findBidsTable();
    if (!tableName) return { success: false, error: "Bidding table not found." };

    const cols = await getExistingColumns(tableName);
    const taskerCol = pickColumn(cols, TASKER_COLS);
    const amountCol = pickColumn(cols, AMOUNT_COLS);
    const msgCol = pickColumn(cols, MSG_COLS);

    const rowsRes = await db.execute(
      sql`SELECT * FROM ${sql.raw(`"${tableName}"`)} WHERE id = ${bidId} LIMIT 1`
    );
    const existing: Row | undefined = toRows(rowsRes)[0];
    if (!existing) return { success: false, error: "Bid not found." };
    if (taskerCol && String(existing[taskerCol]) !== user.id) {
      return { success: false, error: "You can only edit your own quote." };
    }
    if (String(existing.status) === "accepted") {
      return { success: false, error: "Accepted quotes cannot be modified." };
    }

    const pairs: { col: string; val: unknown }[] = [];
    if (amountCol) pairs.push({ col: amountCol, val: Math.round(rawAmount * 100) });
    if (msgCol) pairs.push({ col: msgCol, val: message });
    if (cols.has("updated_at")) pairs.push({ col: "updated_at", val: new Date() });

    if (pairs.length > 0) {
      const setSql = pairs.map((p) => sql`${sql.raw(`"${p.col}"`)} = ${sql`${p.val}`}`);
      await db.execute(
        sql`UPDATE ${sql.raw(`"${tableName}"`)} SET ${sql.join(setSql, sql`, `)} WHERE id = ${bidId}`
      );
    }

    revalidatePath(`/tasks/${taskId}`);
    return { success: true, bidId, offerId: bidId, message: "Your quote has been updated." };
  } catch (err: unknown) {
    console.error("[updateBidAction Error]:", err);
    return { success: false, error: "Failed to update quote. Please try again." };
  }
}

export async function withdrawBidAction(bidIdOrTaskId: string, taskIdArg?: string): Promise<BidActionResult> {
  const user = await getCurrentUser();
  if (!user || !user.id) return { success: false, error: "Please log in." };

  try {
    const tableName = await findBidsTable();
    if (!tableName) return { success: false, error: "Bidding table not found." };

    const cols = await getExistingColumns(tableName);
    const taskerCol = pickColumn(cols, TASKER_COLS);

    let bidId = bidIdOrTaskId;
    let taskId = taskIdArg || bidIdOrTaskId;

    const taskerFilter = taskerCol
      ? sql`AND ${sql.raw(`"${taskerCol}"`)} = ${user.id}`
      : sql``;

    if (taskIdArg) {
      const res = await db.execute(
        sql`SELECT * FROM ${sql.raw(`"${tableName}"`)} WHERE id = ${bidId} ${taskerFilter} LIMIT 1`
      );
      const found = toRows(res)[0];
      if (!found) return { success: false, error: "You do not have a bid to withdraw here." };
    } else {
      const mine = await findUserBidForTask(tableName, bidIdOrTaskId, user.id);
      if (!mine) return { success: false, error: "No active bid found." };
      bidId = mine.id;
      taskId = bidIdOrTaskId;
    }

    if (cols.has("status")) {
      try {
        await db.execute(
          sql`UPDATE ${sql.raw(`"${tableName}"`)} SET status = 'withdrawn' ${cols.has("updated_at") ? sql`, updated_at = NOW()` : sql``} WHERE id = ${bidId}`
        );
      } catch {
        await db.execute(
          sql`DELETE FROM ${sql.raw(`"${tableName}"`)} WHERE id = ${bidId}`
        );
      }
    } else {
      await db.execute(
        sql`DELETE FROM ${sql.raw(`"${tableName}"`)} WHERE id = ${bidId}`
      );
    }

    revalidatePath(`/tasks/${taskId}`);
    return { success: true, bidId, offerId: bidId, message: "Your quote has been withdrawn." };
  } catch (err: unknown) {
    console.error("[withdrawBidAction Error]:", err);
    return { success: false, error: "Failed to withdraw quote." };
  }
}