import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  CreateTaskForm,
  type CategoryItem,
} from "@/components/forms/create-task-form";
import { ShieldCheck, Loader2 } from "lucide-react";

export const instant = false;

export const metadata = {
  title: "Post a Task in Lagos | TASK 4 CASH",
  description:
    "Connect with verified electricians, AC technicians, plumbers, and taskers across Lagos.",
};

interface CreateTaskPageProps {
  searchParams: Promise<{ template?: string }>;
}

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "cat_ac_repair", name: "HVAC & AC Repairs", slug: "ac-repairs" },
  {
    id: "cat_generator",
    name: "Generator Servicing & Electrician",
    slug: "generators",
  },
  { id: "cat_plumbing", name: "Plumbing & Borehole Repairs", slug: "plumbing" },
  { id: "cat_cleaning", name: "House & Deep Cleaning", slug: "cleaning" },
  {
    id: "cat_carpentry",
    name: "Carpentry & Furniture Assembly",
    slug: "carpentry",
  },
  { id: "cat_moving", name: "Moving & Logistics", slug: "moving" },
  { id: "cat_tech", name: "IT, Tech & Remote Services", slug: "tech" },
];

async function CreateTaskContainer({ searchParams }: CreateTaskPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/tasks/create");
  }

  const { template = "" } = await searchParams;

  let categoryList: CategoryItem[] = [];
  try {
    categoryList = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(categories)
      .limit(30);
  } catch (err) {
    console.warn("[CreateTaskPage] Using fallback categories:", err);
  }

  const finalCategories: CategoryItem[] =
    categoryList.length > 0 ? categoryList : DEFAULT_CATEGORIES;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="space-y-2 text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Paystack & Flutterwave Escrow Guaranteed</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black font-heading text-navy-950 dark:text-white tracking-tight">
          Post a Task in Lagos
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          Verified Lagos taskers and pros will send competitive quotes within
          minutes.
        </p>
      </div>

      <CreateTaskForm categories={finalCategories} initialTemplate={template} />
    </div>
  );
}

export default function CreateTaskPage({ searchParams }: CreateTaskPageProps) {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto py-16 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs font-bold text-slate-500">
            Preparing task studio...
          </p>
        </div>
      }
    >
      <CreateTaskContainer searchParams={searchParams} />
    </Suspense>
  );
}
