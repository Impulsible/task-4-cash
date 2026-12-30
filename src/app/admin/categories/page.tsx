// src/app/admin/categories/page.tsx
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { Layers } from "lucide-react";

export const metadata = { title: "Lagos Service Categories | TASK 4 CASH Admin" };

export default async function AdminCategoriesPage() {
  await requireAdminSession();

  const allCategories = await db.select().from(categories).catch(() => []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">
          Lagos Task Service Categories
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage skill categories across Lagos Mainland, Island, Lekki, and Ikeja.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {allCategories.map((c) => (
            <div key={c.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">{c.name}</h3>
              <p className="text-[11px] text-slate-500 mt-1">{c.description || "Active service category"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}