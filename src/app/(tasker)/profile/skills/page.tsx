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
  ShieldCheck,
  Briefcase,
  Layers,
  ArrowRight,
  User,
} from "lucide-react";

/**
 * Fallback Nigerian artisan & trade categories
 * Used if WORK_CATEGORIES is empty or loading
 */
const DEFAULT_NIGERIAN_CATEGORIES = [
  {
    id: "electrical-solar",
    name: "Electrical & Solar Inverters",
    description: "Inverter setup, battery banks, conduit wiring & generator maintenance.",
    popularSkills: [
      "Solar Inverter Setup",
      "Lithium Battery Wiring",
      "Generator Servicing & Repair",
      "House Electrical Wiring",
      "CCTV Installation",
      "Prepaid Meter Setup",
      "Changeover Switch Installation",
    ],
  },
  {
    id: "plumbing-water",
    name: "Plumbing & Water Systems",
    description: "Borehole pumps, water heaters, drainage unblocking & pipe fitting.",
    popularSkills: [
      "Borehole Pump Repair",
      "Water Heater Installation",
      "PPR Pipe Welding",
      "Overhead Tank Plumbing",
      "Drainage Unblocking",
      "Bathroom & Toilet Fitting",
    ],
  },
  {
    id: "carpentry-woodwork",
    name: "Carpentry & POP Ceiling",
    description: "Custom cabinetry, POP screeding, roofing trusses & door framing.",
    popularSkills: [
      "POP Ceiling & Screeding",
      "Kitchen Cabinet Fabrication",
      "Wardrobe Construction",
      "Roofing Trusses & Framing",
      "Door Hanging & Lock Fitting",
      "Furniture Upholstery",
    ],
  },
  {
    id: "painting-finishing",
    name: "Painting & Wall Finishes",
    description: "Interior/exterior emulsion, stucco designs, wallpaper & epoxy coating.",
    popularSkills: [
      "Interior Wall Screeding",
      "Exterior Texture Painting",
      "Wallpaper Installation",
      "Epoxy Floor Coating",
      "Stucco Marble Effect",
      "POP Cornice Painting",
    ],
  },
  {
    id: "cooling-appliances",
    name: "AC & Cold Storage",
    description: "Inverter AC installation, gas refilling, cold room & washing machines.",
    popularSkills: [
      "AC Installation & Relocation",
      "AC Freon Gas Refilling",
      "Deep Freezer Repair",
      "Washing Machine Diagnostics",
      "Commercial Chiller Servicing",
    ],
  },
  {
    id: "cleaning-fumigation",
    name: "Cleaning & Pest Control",
    description: "Deep post-construction cleaning, fumigation & upholstery washing.",
    popularSkills: [
      "Post-Construction Cleaning",
      "Residential Fumigation",
      "Upholstery & Rug Shampooing",
      "Water Tank Deep Cleaning",
      "Industrial Floor Polishing",
    ],
  },
  {
    id: "auto-mechanics",
    name: "Automotive & Diagnostics",
    description: "OBD-II diagnostics, auto-electrical repairs, rewiring & suspensions.",
    popularSkills: [
      "Auto Electrical Diagnostics",
      "Car Rewiring & AC Repair",
      "Suspension & Brake Overhaul",
      "Panel Beating & Spraying",
      "Car Tracker Installation",
    ],
  },
  {
    id: "events-beauty",
    name: "Events & Beauty Trades",
    description: "Gele styling, bridal makeup, event catering, sound & media coverage.",
    popularSkills: [
      "Bridal Makeup Artistry",
      "Traditional Gele Styling",
      "Small Chops & Catering",
      "Sound & DJ Engineering",
      "Event Photography & Drone",
    ],
  },
];

interface TaskerSkillsPageProps {
  initialSkills?: string[];
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default function TaskerSkillsPage({
  initialSkills = [],
}: TaskerSkillsPageProps) {
  // Normalize categories source
  const categoriesList = useMemo(() => {
    if (Array.isArray(WORK_CATEGORIES) && WORK_CATEGORIES.length > 0) {
      return WORK_CATEGORIES;
    }
    return DEFAULT_NIGERIAN_CATEGORIES;
  }, []);

  const [selectedSkills, setSelectedSkills] = useState<string[]>(initialSkills);
  const [customSkill, setCustomSkill] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");
  const [isPending, startTransition] = useTransition();
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Check if there are unsaved modifications
  const hasChanges = useMemo(() => {
    if (selectedSkills.length !== initialSkills.length) return true;
    const sortedSelected = [...selectedSkills].map((s) => s.toLowerCase().trim()).sort();
    const sortedInitial = [...initialSkills].map((s) => s.toLowerCase().trim()).sort();
    return sortedSelected.some((val, idx) => val !== sortedInitial[idx]);
  }, [selectedSkills, initialSkills]);

  // Profile search index rating based on skills count
  const profileScore = useMemo(() => {
    if (selectedSkills.length === 0) {
      return {
        percent: 10,
        label: "Needs Attention",
        description: "Add skills so Lagos & nationwide clients can discover your profile.",
        color: "text-rose-600 dark:text-rose-400",
        bar: "bg-rose-500",
        bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60",
      };
    }
    if (selectedSkills.length === 1) {
      return {
        percent: 45,
        label: "Basic Visibility",
        description: "Add at least 3 trade tags to qualify for higher-budget client jobs.",
        color: "text-amber-600 dark:text-amber-400",
        bar: "bg-amber-500",
        bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60",
      };
    }
    if (selectedSkills.length < 5) {
      return {
        percent: 80,
        label: "High Match",
        description: "Great coverage! Your profile is actively indexed in client search queries.",
        color: "text-emerald-700 dark:text-emerald-400",
        bar: "bg-emerald-500",
        bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60",
      };
    }
    return {
      percent: 100,
      label: "Optimized Search Index",
      description: "Maximum search exposure. You qualify for high-priority artisan matching.",
      color: "text-emerald-700 dark:text-emerald-300",
      bar: "bg-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800",
    };
  }, [selectedSkills.length]);

  // Filter categories and skills dynamically based on user search and active category tab
  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return categoriesList
      .filter((cat) => {
        if (activeCategoryFilter === "all") return true;
        return cat.id === activeCategoryFilter;
      })
      .map((cat) => {
        if (!q) return cat;

        const categoryMatches =
          cat.name.toLowerCase().includes(q) ||
          (cat.description && cat.description.toLowerCase().includes(q));

        const matchingSkills = (cat.popularSkills || []).filter((s: string) =>
          s.toLowerCase().includes(q),
        );

        if (categoryMatches || matchingSkills.length > 0) {
          return {
            ...cat,
            popularSkills: categoryMatches ? cat.popularSkills : matchingSkills,
          };
        }
        return null;
      })
      .filter(Boolean) as typeof categoriesList;
  }, [categoriesList, searchQuery, activeCategoryFilter]);

  function toggleSkill(skill: string) {
    setStatusMessage(null);
    const normalizedTarget = skill.trim();
    setSelectedSkills((prev) => {
      const exists = prev.some(
        (s) => s.toLowerCase() === normalizedTarget.toLowerCase(),
      );
      if (exists) {
        return prev.filter(
          (s) => s.toLowerCase() !== normalizedTarget.toLowerCase(),
        );
      }
      return [...prev, normalizedTarget];
    });
  }

  function addCustomSkill(e: React.FormEvent) {
    e.preventDefault();
    const clean = customSkill.trim();
    if (!clean) return;

    if (
      selectedSkills.some((s) => s.toLowerCase() === clean.toLowerCase())
    ) {
      setStatusMessage({
        type: "error",
        text: `"${clean}" is already in your selected trade specialties list.`,
      });
      return;
    }

    if (clean.length > 50) {
      setStatusMessage({
        type: "error",
        text: "Skill name cannot exceed 50 characters.",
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
        if (res && typeof res === "object" && "success" in res && res.success) {
          setStatusMessage({
            type: "success",
            text: "Trade specialties and skills successfully published to your public profile!",
          });
        } else {
          const err =
            res && typeof res === "object" && "error" in res
              ? String(res.error)
              : "Failed to update skills. Please verify your connection and try again.";
          setStatusMessage({
            type: "error",
            text: err,
          });
        }
      } catch (error) {
        setStatusMessage({
          type: "error",
          text:
            error instanceof Error
              ? error.message
              : "A network error occurred while publishing your trade skills.",
        });
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 pb-36 sm:pb-40">
      {/* 1. Accessible Breadcrumbs Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <li>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-1.5 py-1 text-slate-600 transition-colors hover:text-slate-900 focus:outline-hidden focus-visible:underline dark:text-slate-400 dark:hover:text-white"
            >
              <Home className="h-4 w-4 shrink-0 text-slate-400" />
              <span>Dashboard</span>
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </li>
          <li>
            <Link
              href="/profile"
              className="inline-flex min-h-11 items-center py-1 text-slate-600 transition-colors hover:text-slate-900 focus:outline-hidden focus-visible:underline dark:text-slate-400 dark:hover:text-white"
            >
              Tasker Profile
            </Link>
          </li>
          <li aria-hidden="true">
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

      {/* 2. Secondary Tab Navigation Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Tasker profile sub-sections"
          className="flex space-x-2 overflow-x-auto pb-px scrollbar-none"
        >
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <User className="h-4 w-4" />
            <span>Profile Overview</span>
          </Link>
          <Link
            href="/profile/skills"
            aria-current="page"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-emerald-600 px-3 py-2.5 text-xs font-black text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
          >
            <Wrench className="h-4 w-4" />
            <span>Trade Skills &amp; Specialties</span>
          </Link>
          <Link
            href="/profile/portfolio"
            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <Briefcase className="h-4 w-4" />
            <span>Work Portfolio</span>
          </Link>
        </nav>
      </div>

      {/* 3. Header & Profile Readiness Index Card */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between border-b border-slate-200/90 pb-6 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl lg:text-3xl dark:text-white">
              Trade Specialties &amp; Skills
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Public Search Index
            </span>
          </div>
          <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Select what you specialize in. Nigerian clients search, filter, and award tasks
            primarily based on these verified tags.
          </p>
        </div>

        {/* Live Profile Match Strength Meter */}
        <div
          role="region"
          aria-label="Skill match meter"
          className={`flex flex-col rounded-2xl border p-4 shadow-2xs sm:min-w-64 ${profileScore.bg}`}
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
              <Zap className="h-4 w-4 fill-amber-500 text-amber-500" />
              Search Visibility Index
            </span>
            <span className={`font-black ${profileScore.color}`}>
              {profileScore.label}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={profileScore.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile skill completion rate"
            className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${profileScore.bar}`}
              style={{ width: `${profileScore.percent}%` }}
            />
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {profileScore.description}
          </p>
        </div>
      </header>

      {/* 4. Notification Alert Banner */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-3 rounded-2xl p-4 text-xs font-semibold shadow-xs transition-all ${
            statusMessage.type === "success"
              ? "border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              : "border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <p className="flex-1 leading-relaxed">{statusMessage.text}</p>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center -mr-2 -mt-2 rounded-xl text-slate-500 hover:text-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-slate-400 dark:hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 5. Selected Skills Active Tray */}
      <section
        aria-labelledby="selected-skills-heading"
        className="rounded-3xl border border-slate-200/90 bg-white p-4.5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2
              id="selected-skills-heading"
              className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100"
            >
              <Wrench className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Selected Specialties ({selectedSkills.length})
            </h2>
          </div>

          {selectedSkills.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedSkills([])}
              className="inline-flex min-h-11 items-center self-start px-2 py-1 text-xs font-bold text-slate-500 transition hover:text-rose-600 focus:outline-hidden focus-visible:underline sm:self-auto dark:text-slate-400 dark:hover:text-rose-400"
            >
              Clear all skills
            </button>
          )}
        </div>

        {/* Selected Chips Container */}
        <div className="mt-3.5 min-h-14 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 sm:p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="flex flex-wrap gap-2">
            {selectedSkills.length > 0 ? (
              selectedSkills.map((skill) => (
                <span
                  key={skill}
                  className="group inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 py-1.5 pl-3 pr-1.5 text-xs font-bold text-white shadow-2xs transition-all hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1 text-white/80 transition-colors hover:bg-emerald-900/60 hover:text-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
                    aria-label={`Remove ${skill} from selected skills`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))
            ) : (
              <p className="flex items-center gap-2 py-2.5 text-xs italic text-slate-500 dark:text-slate-400">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                No skills selected yet. Tap tags from the categories below or type a custom
                specialty.
              </p>
            )}
          </div>
        </div>

        {/* Custom Skill Input Form */}
        <form onSubmit={addCustomSkill} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              placeholder="e.g. Solar Inverter Setup, POP Ceiling, Interlocking Tiles..."
              maxLength={50}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
              aria-label="Custom trade skill"
            />
            {customSkill.length > 0 && (
              <span className="absolute right-3 top-3 text-xs font-medium text-slate-400">
                {50 - customSkill.length} left
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={!customSkill.trim()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold text-white transition hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-900 disabled:cursor-not-allowed disabled:opacity-40 active:scale-98 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            <span>Add Custom Tag</span>
          </button>
        </form>
      </section>

      {/* 6. Search Bar & Category Filter Pills */}
      <section aria-labelledby="browse-skills-heading" className="space-y-4">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="browse-skills-heading"
              className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100"
            >
              Browse Trade Categories
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap any trade skill to instantly toggle it on your profile.
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search skills (e.g. Solar, Plumbing, Wiring, Painting, Cleaning)..."
            className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-10 pr-10 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
            aria-label="Search skills and specialties"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-1 text-slate-400 hover:text-slate-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:text-white"
              aria-label="Clear skill search query"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Quick Sector Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter skills by industry category"
          className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategoryFilter === "all"}
            onClick={() => setActiveCategoryFilter("all")}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              activeCategoryFilter === "all"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>All Sectors</span>
          </button>
          {categoriesList.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategoryFilter === cat.id}
              onClick={() => setActiveCategoryFilter(cat.id)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                activeCategoryFilter === cat.id
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 7. Trade Categories & Skills Bento Grid */}
      <section aria-label="Trade categories list" className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        {filteredCategories.length > 0 ? (
          filteredCategories.map((cat) => {
            const catSkills = cat.popularSkills || [];
            const selectedInCat = catSkills.filter((s: string) =>
              selectedSkills.some(
                (sel) => sel.toLowerCase() === s.toLowerCase(),
              ),
            ).length;

            return (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-4.5 shadow-2xs transition-shadow hover:shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800/80">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {cat.description}
                        </p>
                      )}
                    </div>
                    {selectedInCat > 0 && (
                      <span className="inline-flex shrink-0 items-center rounded-lg bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {selectedInCat} active
                      </span>
                    )}
                  </div>

                  {/* Skills Tag Pills in this Category */}
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {catSkills.map((skill: string) => {
                      const isChecked = selectedSkills.some(
                        (sel) => sel.toLowerCase() === skill.toLowerCase(),
                      );
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          aria-pressed={isChecked}
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition active:scale-95 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                            isChecked
                              ? "bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700"
                              : "border border-slate-200/80 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700"
                          }`}
                        >
                          {isChecked ? (
                            <Check className="h-4 w-4 shrink-0 text-white" />
                          ) : (
                            <Plus className="h-3.5 w-3.5 shrink-0 text-slate-400" />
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
          <div className="col-span-full rounded-3xl border border-dashed border-slate-300 p-8 text-center sm:p-12 dark:border-slate-800">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
              No trade categories or skills match &quot;{searchQuery}&quot;.
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              You can instantly register it as a custom trade tag using the input above!
            </p>
          </div>
        )}
      </section>

      {/* 8. Sticky Bottom Action & Publish Bar */}
      <aside
        aria-label="Skill actions bar"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:bottom-4 sm:mx-auto sm:max-w-4xl sm:rounded-2xl sm:border sm:p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between sm:justify-start sm:gap-3 text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              {selectedSkills.length}{" "}
              {selectedSkills.length === 1 ? "Specialty" : "Specialties"} Selected
            </span>
            {hasChanges ? (
              <span className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                Unsaved modifications
              </span>
            ) : (
              <span className="flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                All changes published
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {hasChanges && (
              <button
                type="button"
                onClick={handleReset}
                disabled={isPending}
                className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50 active:scale-98 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Discard Edits</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={isPending || (!hasChanges && selectedSkills.length > 0)}
              className="inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-emerald-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-98 disabled:pointer-events-none disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>
                {isPending ? "Publishing Tags..." : "Save & Publish Skills"}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}