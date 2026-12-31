"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  MapPin,
  Search,
  PlusCircle,
  Briefcase,
  Lock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Pause,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface LagosSlide {
  id: string;
  trade: string;
  tagline: string;
  location: string;
  startingPrice: string;
  image: string;
  alt: string;
}

export const LAGOS_SLIDES: LagosSlide[] = [
  {
    id: "slide-cleaning",
    trade: "Home & Office Cleaning",
    tagline: "Deep cleaning, fumigation & post-construction care",
    location: "Lekki Phase 1, Lagos",
    startingPrice: "From ₦15,000",
    image:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=80",
    alt: "Verified professional home cleaner delivering service in Lagos",
  },
  {
    id: "slide-electrical",
    trade: "Electrical & AC Repairs",
    tagline: "Inverter setup, generator servicing & AC diagnostics",
    location: "Ikeja GRA, Lagos",
    startingPrice: "From ₦20,000",
    image:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80",
    alt: "Certified electrician fixing AC and inverter systems in Ikeja",
  },
  {
    id: "slide-dispatch",
    trade: "Express Dispatch & Errands",
    tagline: "Same-day package delivery & bulk market shopping",
    location: "Victoria Island, Lagos",
    startingPrice: "From ₦5,000",
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1000&q=80",
    alt: "Dispatch rider delivering orders across Victoria Island",
  },
  {
    id: "slide-carpentry",
    trade: "Carpentry & Woodwork",
    tagline: "Custom wardrobes, kitchen fittings & furniture repair",
    location: "Yaba / Surulere, Lagos",
    startingPrice: "From ₦25,000",
    image:
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=80",
    alt: "Skilled Lagos carpenter assembling custom wardrobe fittings",
  },
];

export const LAGOS_DISTRICTS = [
  "All Lagos Metro",
  "Lekki & Ikoyi",
  "Victoria Island",
  "Ikeja & Maryland",
  "Yaba & Surulere",
  "Ajah & Sangotedo",
  "Magodo & Gbagada",
  "Festac & Amuwo",
];

export function HeroCarousel() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = React.useState<number>(0);
  const [isPaused, setIsPaused] = React.useState<boolean>(false);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [selectedDistrict, setSelectedDistrict] = React.useState<string>("All Lagos Metro");

  const nextSlide = React.useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % LAGOS_SLIDES.length);
  }, []);

  const prevSlide = React.useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + LAGOS_SLIDES.length) % LAGOS_SLIDES.length);
  }, []);

  // Autoplay with pause preservation
  React.useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 5500);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedDistrict !== "All Lagos Metro") {
      params.set("location", selectedDistrict);
    }
    router.push(`/tasks${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const activeSlideData = LAGOS_SLIDES[currentSlide];

  return (
    <section
      aria-label="Marketplace introduction and featured services"
      className="relative overflow-hidden bg-navy-950 pt-8 pb-16 text-white sm:pt-14 sm:pb-24 lg:pt-16 lg:pb-32"
    >
      {/* ── 1. Top Border Glow ── */}
      <div
        className="absolute top-0 right-0 left-0 h-px bg-linear-to-r from-transparent via-brand-500/40 to-transparent"
        aria-hidden="true"
      />

      {/* ── 2. Ambient Glow ── */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl sm:h-128 sm:w-lg" />
        <div className="absolute top-1/3 right-10 h-72 w-72 rounded-full bg-gold-400/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* ── LEFT COLUMN: VALUE PROPOSITION & SEARCH ── */}
          <div className="text-center lg:col-span-7 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/15 px-3.5 py-1 text-xs font-bold text-emerald-300 backdrop-blur-md">
              <ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden="true" />
              <span>Verified Task Marketplace in Lagos</span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl sm:leading-[1.12]">
              Post a task. <br className="hidden sm:inline" />
              Get it done.{" "}
              <span className="bg-linear-to-r from-emerald-400 via-emerald-300 to-gold-400 bg-clip-text text-transparent">
                Get paid.
              </span>
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base lg:text-lg">
              Connect with vetted taskers, domestic pros, and freelancers across Lagos. Compare offers, hire with confidence, and pay securely through traceable escrow protection.
            </p>

            {/* 1. SEARCH CARD */}
            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className="mt-6 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row sm:items-center sm:gap-2"
            >
              <div className="relative flex flex-1 items-center">
                <label htmlFor="hero-search-task-query" className="sr-only">
                  What task do you need done?
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="hero-search-task-query"
                  type="search"
                  placeholder="What task do you need done? (e.g. AC fix, cleaning)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-11 w-full rounded-xl bg-transparent py-2.5 pr-3 pl-10 text-xs font-medium text-navy-950 placeholder-slate-400 focus:outline-hidden sm:text-sm"
                />
              </div>

              <div className="relative flex items-center border-t border-slate-200 pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                <label htmlFor="hero-search-district-select" className="sr-only">
                  Select Lagos district
                </label>
                <MapPin
                  className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-brand-600"
                  aria-hidden="true"
                />
                <select
                  id="hero-search-district-select"
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="min-h-11 w-full appearance-none rounded-xl bg-slate-50 py-2.5 pr-9 pl-9 text-xs font-bold text-slate-800 focus:outline-hidden sm:w-auto sm:bg-transparent sm:pr-8 sm:pl-9"
                >
                  {LAGOS_DISTRICTS.map((district) => (
                    <option key={district} value={district} className="text-navy-950">
                      {district}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-[0.98] sm:text-sm"
              >
                <span>Find Help</span>
              </button>
            </form>

            {/* 2 & 3. ACTION BUTTONS */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:max-w-md">
              <Link
                href="/tasks/create"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-bold text-white shadow-lg shadow-brand-600/20 transition-all hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-[0.98] sm:px-5 sm:text-sm"
              >
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Post a Task</span>
              </Link>

              <Link
                href="/become-a-tasker"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-gold-400/50 bg-gold-400/10 px-3 py-2.5 text-xs font-bold text-gold-300 transition-all hover:bg-gold-400/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold-400 active:scale-[0.98] sm:px-5 sm:text-sm"
              >
                <Briefcase className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                <span className="truncate">Earn as a Tasker</span>
              </Link>
            </div>

            {/* TRUST PILLARS */}
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-5 text-left sm:mt-8 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-400 sm:h-5 sm:w-5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-white">ID Verification</p>
                  <p className="text-xs text-slate-400">NIN &amp; identity checks</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-400 sm:h-5 sm:w-5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-white">Escrow Safeguard</p>
                  <p className="text-xs text-slate-400">Funds released on approval</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400 sm:h-5 sm:w-5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-white">Verified Reviews</p>
                  <p className="text-xs text-slate-400">Ratings on finished work</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN: MULTI-IMAGE CAROUSEL SLIDER ── */}
          <div
            className="relative lg:col-span-5"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label="Featured trade services across Lagos"
              className="relative mx-auto w-full max-w-md lg:max-w-none"
            >
              <div className="relative h-80 w-full overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl sm:h-112 lg:h-128">
                {LAGOS_SLIDES.map((slide, index) => {
                  const isActive = index === currentSlide;
                  return (
                    <div
                      key={slide.id}
                      role="group"
                      aria-roledescription="slide"
                      aria-label={`${index + 1} of ${LAGOS_SLIDES.length}: ${slide.trade}`}
                      aria-hidden={!isActive}
                      className={cn(
                        "absolute inset-0 transition-opacity duration-700 ease-in-out",
                        isActive
                          ? "z-10 opacity-100"
                          : "pointer-events-none z-0 opacity-0"
                      )}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.alt}
                        fill
                        priority={index === 0}
                        className="object-cover object-center brightness-95"
                        sizes="(max-width: 768px) 100vw, 550px"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-navy-950 via-navy-950/30 to-transparent" />
                    </div>
                  );
                })}

                {/* Location Badge */}
                <div className="absolute top-3.5 left-3.5 z-20">
                  <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-navy-950/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                    <MapPin className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                    <span>{activeSlideData.location}</span>
                  </div>
                </div>

                {/* Top Controls: Pause + Prev / Next */}
                <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPaused((prev) => !prev)}
                    aria-label={isPaused ? "Resume slide rotation" : "Pause slide rotation"}
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-navy-950/70 text-white backdrop-blur-md transition-colors hover:bg-brand-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400"
                  >
                    {isPaused ? (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous service slide"
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-navy-950/70 text-white backdrop-blur-md transition-colors hover:bg-brand-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next service slide"
                    className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-navy-950/70 text-white backdrop-blur-md transition-colors hover:bg-brand-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Bottom Slide Info Card */}
                <div className="absolute right-3.5 bottom-3.5 left-3.5 z-20">
                  <div className="rounded-2xl border border-white/15 bg-navy-950/90 p-3.5 backdrop-blur-md sm:p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-400">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Verified Trade</span>
                      </span>
                      <span className="font-heading text-xs font-extrabold text-gold-400 sm:text-sm">
                        {activeSlideData.startingPrice}
                      </span>
                    </div>

                    <h3 className="mt-1 font-heading text-sm font-bold text-white sm:text-base">
                      {activeSlideData.trade}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-300 line-clamp-1">
                      {activeSlideData.tagline}
                    </p>

                    {/* Slide progress track */}
                    <div
                      role="tablist"
                      aria-label="Slide indicators"
                      className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2"
                    >
                      {LAGOS_SLIDES.map((slide, idx) => {
                        const isCurrent = idx === currentSlide;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            id={`hero-slide-tab-${idx}`}
                            aria-selected={isCurrent}
                            aria-label={`Go to slide ${idx + 1}: ${slide.trade}`}
                            onClick={() => setCurrentSlide(idx)}
                            className="group flex min-h-11 flex-1 items-center focus-visible:outline-hidden"
                          >
                            <span
                              className={cn(
                                "h-1.5 w-full rounded-full transition-all duration-300",
                                isCurrent
                                  ? "bg-brand-500 shadow-xs"
                                  : "bg-white/25 group-hover:bg-white/50"
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. BOTTOM CURVED WAVE DIVIDER (Curves smoothly into cream / dark background) ── */}
      <div
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 translate-y-px text-cream fill-current dark:text-navy-950"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-full preserve-3d sm:h-12"
        >
          <path
            d="M0 48H1440V12C1200 42 960 48 720 30C480 12 240 38 0 12V48Z"
            fill="currentColor"
          />
        </svg>
      </div>
    </section>
  );
}