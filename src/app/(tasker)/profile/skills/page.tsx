// src/app/(tasker)/profile/skills/page.tsx
"use client";

import * as React from "react";
import { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import { WORK_CATEGORIES } from "@/config/categories";
import { updateSkillsAction } from "@/modules/profile/actions";
import {
  Check,
  Plus,
  X,
  Sparkles,
  Loader2,
  Search,
  ChevronRight,
  Home,
  Wrench,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Zap,
} from "lucide-react";

interface TaskerSkillsPageProps {
  initialSkills?: string[];
}

export default function TaskerSkillsPage({
  initialSkills = [],
}: TaskerSkillsPageProps) {
  const [selectedSkills, setSelectedSkills] = useState<string[]>(initialSkills);
  const [customSkill, setCustomSkill] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Check if there are unsaved modifications
  const hasChanges = useMemo(() => {
    if (selectedSkills.length !== initialSkills.length) return true;
    const sortedSelected = [...selectedSkills].sort();
    const sortedInitial = [...initialSkills].sort();
    return sortedSelected.some((val, idx) => val !== sortedInitial[idx]);
  }, [selectedSkills, initialSkills]);

  // Profile strength rating based on skills count
  const profileScore = useMemo(() => {
    if (selectedSkills.length === 0)
      return {
        percent: 0,
        label: "Needs attention",
        color: "text-rose-500",
        bar: "bg-rose-500",
      };
    if (selectedSkills.length === 1)
      return {
        percent: 50,
        label: "Intermediate",
        color: "text-amber-500",
        bar: "bg-amber-500",
      };
    if (selectedSkills.length < 4)
      return {
        percent: 85,
        label: "Strong",
        color: "text-emerald-500",
        bar: "bg-emerald-500",
      };
    return {
      percent: 100,
      label: "Optimized",
      color: "text-emerald-600 dark:text-emerald-400",
      bar: "bg-emerald-600",
    };
  }, [selectedSkills.length]);

  // Filter categories and skills dynamically based on user search
  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return WORK_CATEGORIES;

    return WORK_CATEGORIES.map((cat) => {
      const categoryMatches =
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q);
      const matchingSkills = cat.popularSkills.filter((s) =>
        s.toLowerCase().includes(q),
      );

      if (categoryMatches || matchingSkills.length > 0) {
        return {
          ...cat,
          popularSkills: categoryMatches ? cat.popularSkills : matchingSkills,
        };
      }
      return null;
    }).filter(Boolean) as typeof WORK_CATEGORIES;
  }, [searchQuery]);

  function toggleSkill(skill: string) {
    setStatusMessage(null);
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  }

  function addCustomSkill(e: React.FormEvent) {
    e.preventDefault();
    const clean = customSkill.trim();
    if (!clean) return;

    if (selectedSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setStatusMessage({
        type: "error",
        text: `"${clean}" is already in your selected skills list.`,
      });
      return;
    }

    setSelectedSkills((prev) => [...prev, clean]);
    setCustomSkill("");
    setStatusMessage(null);
  }

  function handleReset() {
    setSelectedSkills(initialSkills);
    setStatusMessage(null);
  }

  function handleSave() {
    setStatusMessage(null);
    startTransition(async () => {
      try {
        const res = await updateSkillsAction(selectedSkills);
        if (res?.success) {
          setStatusMessage({
            type: "success",
            text: "Skills and trade specialties successfully published to your profile!",
          });
          setTimeout(() => setStatusMessage(null), 5000);
        } else {
          setStatusMessage({
            type: "error",
            text:
              (res as { error?: string })?.error ||
              "Failed to update skills. Please try again.",
          });
        }
      } catch {
        setStatusMessage({
          type: "error",
          text: "A network error occurred while saving your skills.",
        });
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-32 sm:pb-36">
      {/* 1. Accessible Breadcrumbs Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <li>
            <Link
              href="/dashboard"
              className="flex items-center gap-1 transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Dashboard</span>
            </Link>
          </li>
          <li>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li>
            <Link
              href="/profile"
              className="transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              Tasker Profile
            </Link>
          </li>
          <li>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li
            aria-current="page"
            className="font-semibold text-slate-900 dark:text-white"
          >
            Trade Skills
          </li>
        </ol>
      </nav>

      {/* 2. Header and Profile Readiness Meter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-6 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl lg:text-3xl dark:text-white">
              Trade Specialties &amp; Skills
            </h1>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              Public Profile
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Choose what you specialize in. Clients search and filter taskers
            primarily by these verified tags.
          </p>
        </div>

        {/* Live Profile Match Strength Meter */}
        <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 sm:min-w-56">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
              Skill Match Index
            </span>
            <span className={`font-black ${profileScore.color}`}>
              {profileScore.label}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-500 rounded-full ${profileScore.bar}`}
              style={{ width: `${profileScore.percent}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-slate-400">
            {selectedSkills.length < 2
              ? "Add at least 2 skills to reach optimal search visibility"
              : `${selectedSkills.length} skills indexed for client search`}
          </p>
        </div>
      </div>

      {/* 3. Status Notification Banner */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-3 rounded-2xl p-4 text-xs font-semibold transition-all ${
            statusMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
              : "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <p className="flex-1">{statusMessage.text}</p>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4. Active Selected Skills Box (Tray) */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4.5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5 text-emerald-600" />
              Selected Specialties ({selectedSkills.length})
            </h2>
          </div>

          {selectedSkills.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedSkills([])}
              className="self-start sm:self-auto text-[11px] font-bold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Chips Container */}
        <div className="mt-3.5 min-h-12 rounded-2xl bg-slate-50/60 p-3 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-wrap gap-2">
            {selectedSkills.length > 0 ? (
              selectedSkills.map((skill) => (
                <span
                  key={skill}
                  className="group inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-all active:scale-95"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="rounded-full p-0.5 hover:bg-emerald-700/80 transition-colors focus:outline-hidden focus-visible:ring-1 focus-visible:ring-white"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            ) : (
              <p className="py-2 text-xs italic text-slate-400 dark:text-slate-500">
                No skills selected yet. Tap tags from the categories below or
                type a custom specialty.
              </p>
            )}
          </div>
        </div>

        {/* Custom Skill Input Form */}
        <form
          onSubmit={addCustomSkill}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              placeholder="e.g. Solar Inverter Setup, POP Ceiling, Tile Laying..."
              maxLength={40}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {customSkill && (
              <span className="absolute right-3 top-2.5 text-[10px] text-slate-400">
                {40 - customSkill.length} left
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={!customSkill.trim()}
            className="inline-flex min-h-9.5 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-40 active:scale-98 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Custom</span>
          </button>
        </form>
      </section>

      {/* 5. Search Bar for Fast Exploration */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Browse Trade Categories
          </h2>
          <span className="text-[11px] text-slate-400">
            Tap to toggle skills on or off
          </span>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search skills (e.g. Plumbing, Wiring, Painting, Cleaning)..."
            className="w-full rounded-2xl border border-slate-200/90 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 6. Predefined Categories Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        {filteredCategories.length > 0 ? (
          filteredCategories.map((cat) => {
            const selectedInCat = cat.popularSkills.filter((s) =>
              selectedSkills.includes(s),
            ).length;

            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-4.5 sm:p-5 shadow-2xs transition-shadow hover:shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {cat.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {cat.description}
                      </p>
                    </div>
                    {selectedInCat > 0 && (
                      <span className="inline-flex shrink-0 items-center rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {selectedInCat} active
                      </span>
                    )}
                  </div>

                  {/* Skills Tags inside Category */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5 sm:gap-2">
                    {cat.popularSkills.map((skill) => {
                      const isChecked = selectedSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          aria-pressed={isChecked}
                          className={`inline-flex min-h-8.5 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
                            isChecked
                              ? "bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700"
                              : "bg-slate-100/80 text-slate-700 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
                          }`}
                        >
                          {isChecked ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Plus className="h-3 w-3 text-slate-400" />
                          )}
                          <span>{skill}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              No categories or skills match &quot;{searchQuery}&quot;.
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              You can still add it as a custom skill above!
            </p>
          </div>
        )}
      </div>

      {/* 7. Floating / Sticky Bottom Save Bar */}
      <aside
        aria-label="Actions bar"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:bottom-4 sm:mx-auto sm:max-w-4xl sm:rounded-2xl sm:border sm:p-4"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between sm:justify-start sm:gap-3 text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              {selectedSkills.length}{" "}
              {selectedSkills.length === 1 ? "Skill" : "Skills"} Selected
            </span>
            {hasChanges ? (
              <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400 text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                Unsaved edits
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">All saved</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {hasChanges && (
              <button
                type="button"
                onClick={handleReset}
                disabled={isPending}
                className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 active:scale-98"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Discard</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={isPending || (!hasChanges && selectedSkills.length > 0)}
              className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>
                {isPending ? "Publishing..." : "Save & Publish Skills"}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
