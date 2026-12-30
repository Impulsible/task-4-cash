// src/app/admin/audit-logs/page.tsx
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { bookingEvents, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { History, ShieldAlert } from "lucide-react";

export const metadata = { title: "System Audit Logs | TASK 4 CASH Admin" };

export default async function AdminAuditLogsPage() {
  await requireAdminSession();

  const events = await db
    .select({
      event: bookingEvents,
      actor: users,
    })
    .from(bookingEvents)
    .leftJoin(users, eq(bookingEvents.actorId, users.id))
    .orderBy(desc(bookingEvents.createdAt))
    .limit(100)
    .catch(() => []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          Platform Security & Audit Trail
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Chronological record of escrow freezes, status transitions, and tribunal interventions.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {events.map(({ event, actor }) => (
            <div key={event.id} className="py-3 flex items-start justify-between gap-3 text-xs">
              <div>
                <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                  {event.eventType}
                </span>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {event.description}
                </p>
                <p className="text-[10px] text-slate-400">
                  Actor: {actor?.name || "System Engine"} • Booking: #{event.bookingId.slice(0, 8)}
                </p>
              </div>
              <span className="text-[10px] text-slate-400 shrink-0">
                {new Date(event.createdAt).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}