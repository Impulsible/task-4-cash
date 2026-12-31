"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Search,
  MapPin,
  ArrowRight,
  PlusCircle,
  Briefcase,
  Lock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Wrench,
  Sparkle,
  Truck,
  Zap,
  Pause,
  Play,
  LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  icon: LucideIcon;
  image: string;
  categorySlug: string;
  accentColor: string;
}

/* ─── Authentic Lagos Service Carousel Slides ─── */
export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "cleaning",
    title: "Home & Office Cleaning",
    subtitle:
      "Deep sanitization, post-construction cleanup & fumigation across Lekki, Ikeja & VI.",
    badge: "Domestic Services",
    icon: Sparkle,
    image:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1600&auto=format&fit=crop",
    categorySlug: "home-cleaning",
    accentColor: "from-emerald-500/20 to-brand-500/20",
  },
  {
    id: "electrical",
    title: "AC, Solar & Electrical Repair",
    subtitle:
      "Certified technicians for inverter wiring, split AC refilling & generator overhauls.",
    badge: "Skilled Trades",
    icon: Zap,
    image:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1600&auto=format&fit=crop",
    categorySlug: "electrical-wiring",
    accentColor: "from-amber-500/20 to-gold-500/20",
  },
  {
    id: "dispatch",
    title: "Dispatch Riders & Errands",
    subtitle:
      "Same-day package delivery, grocery sourcing & logistics across Island and Mainland.",
    badge: "Logistics & Delivery",
    icon: Truck,
    image:
      "https://images.unsplash.com/photo-1526367790999-0150786686a2?q=80&w=1600&auto=format&fit=crop",
    categorySlug: "dispatch-errands",
    accentColor: "from-blue-500/20 to-indigo-500/20",
  },
  {
    id: "carpentry",
    title: "Carpentry & POP Ceiling",
    subtitle:
      "Custom kitchen cabinets, wardrobe repairs, POP casting & bespoke woodwork.",
    badge: "Taskers & Woodwork",
    icon: Wrench,
    image:
      "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?q=80&w=1600&auto=format&fit=crop",
    categorySlug: "carpentry-furniture",
    accentColor: "from-orange-500/20 to-amber-500/20",
  },
];

export const LAGOS_LOCATIONS = [
  "Lekki",
  "Ikeja",
  "Victoria Island",
  "Yaba",
  "Surulere",
  "Ajah",
  "Ikoyi",
  "Maryland",
  "Gbagada",
  "Magodo",
];

export function HeroSection() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = React.useState<number>(0);
  const [isPaused, setIsPaused] = React.useState<boolean>(false);
  const [searchTerm, setSearchTerm] = React.useState<string>("" );
  const [selectedLocation, setSelectedLocation] = React.useState<string>("Lagos");

  // Autoplay rotation every 5.5 seconds
  React.useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [isPaused]);

  const handleNext = React.useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const handlePrev = React.useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (searchTerm.trim()) query.set("q", searchTerm.trim());
    if (selectedLocation && selectedLocation !== "Lagos") {
      query.set("city", selectedLocation);
    }
    router.push(`/tasks${query.toString() ? `?${query.toString()}` : ""}`);
  };

  const activeSlideData = HERO_SLIDES[currentSlide];

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Task4Cash featured services and trades in Lagos"
      className="relative overflow-hidden bg-navy-950 text-white pt-8 pb-20 sm:pt-14 sm:pb-28 lg:pt-16 lg:pb-32"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* ── Background Carousel Imagery with Smooth Crossfade ── */}
      <div className="absolute inset-0 z-0" aria-hidden="true">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === currentSlide;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${HERO_SLIDES.length}: ${slide.title}`}
              className={cn(
                "absolute inset-0 transition-opacity duration-1000 ease-in-out",
                isActive
                  ? "opacity-100 scale-100"
                  : "opacity-0 scale-105 pointer-events-none"
              )}
            >
              <Image
                src={slide.image}
                alt={slide.title}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-cover object-center brightness-40 filter"
              />
            </div>
          );
        })}

        {/* Ambient Dark Overlay Gradients */}
        <div className="absolute inset-0 bg-linear-to-b from-navy-950/90 via-navy-950/75 to-navy-950/95" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(23,43,58,0)_0%,rgba(10,20,30,0.8)_100%)]" />
      </div>

      {/* ── Main Content Canvas ── */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        {/* Dynamic Service Slide Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold text-emerald-300 shadow-xs backdrop-blur-md">
          <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>
            Verified Task Marketplace in Lagos &bull; {activeSlideData.badge}
          </span>
        </div>

        {/* Main Headline */}
        <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
          Post a task. Get it done.{" "}
          <span className="italic text-gold-400">Get paid.</span>
        </h1>

        {/* Dynamic Rotating Subtitle */}
        <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-slate-200 transition-all duration-300 sm:text-base">
          {activeSlideData.subtitle}
        </p>

        {/* ── Search & Location Pill Bar ── */}
        <div className="mx-auto mt-7 max-w-2xl">
          <form
            role="search"
            onSubmit={handleSearch}
            className="flex flex-col items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/10 sm:flex-row sm:rounded-full"
          >
            {/* Search Input */}
            <div className="flex w-full min-h-11 flex-1 items-center gap-2.5 px-3 py-1.5">
              <label htmlFor="hero-task-search-input" className="sr-only">
                What task do you need done?
              </label>
              <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                id="hero-task-search-input"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="What task do you need done? (e.g. AC Repair, Cleaning)"
                className="w-full bg-transparent text-xs font-medium text-navy-950 placeholder-slate-400 focus:outline-hidden sm:text-sm"
              />
            </div>

            {/* Location Selector */}
            <div className="relative flex w-full min-h-11 items-center gap-1.5 border-t border-slate-200 px-3 py-1.5 text-xs text-slate-600 sm:w-auto sm:border-t-0 sm:border-l">
              <label htmlFor="hero-task-location-select" className="sr-only">
                Filter by Lagos location
              </label>
              <MapPin className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
              <select
                id="hero-task-location-select"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="min-h-11 cursor-pointer appearance-none bg-transparent pr-7 font-bold text-navy-950 focus:outline-hidden"
              >
                <option value="Lagos">All Lagos</option>
                {LAGOS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} className="text-navy-950">
                    {loc}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </div>

            {/* Action Search Button */}
            <button
              type="submit"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-md transition-all hover:bg-brand-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-[0.98] sm:w-auto sm:rounded-full sm:text-sm"
            >
              <span>Find Taskers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* ── High-Impact Action Buttons ── */}
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link
            href={`/login?callbackUrl=${encodeURIComponent("/tasks/create")}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-b from-brand-500 to-brand-600 px-8 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand-900/30 transition-all hover:from-brand-600 hover:to-brand-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-[0.98] sm:w-auto"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Post a Task — Free</span>
          </Link>

          <Link
            href="/become-a-tasker"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-gold-400/40 bg-gold-400/10 px-7 py-3.5 text-sm font-bold text-gold-300 backdrop-blur-sm transition-all hover:bg-gold-400/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gold-400 active:scale-[0.98] sm:w-auto"
          >
            <Briefcase className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span>Earn as a Tasker</span>
          </Link>
        </div>

        {/* ── Carousel Slide Navigation & Indicators ── */}
        <div className="mt-8 flex items-center justify-center gap-2">
          {/* Accessible Autoplay Toggle */}
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? "Resume slide rotation" : "Pause slide rotation"}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-95"
          >
            {isPaused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous service slide"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Slide Category Pills with 44px tap targets */}
          <div
            role="tablist"
            aria-label="Service categories"
            className="flex items-center gap-1.5"
          >
            {HERO_SLIDES.map((slide, index) => {
              const isActive = index === currentSlide;
              const Icon = slide.icon;

              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  id={`hero-slide-pill-${slide.id}`}
                  aria-selected={isActive}
                  aria-label={`Show ${slide.title}`}
                  onClick={() => setCurrentSlide(index)}
                  className="inline-flex min-h-11 items-center justify-center focus-visible:outline-hidden"
                >
                  <span
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-200",
                      isActive
                        ? "bg-white text-navy-950 shadow-xs"
                        : "bg-white/10 text-slate-300 hover:bg-white/20"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5",
                        isActive ? "text-brand-600" : "text-slate-400"
                      )}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">
                      {slide.title.split(" ")[0]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next service slide"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-400 active:scale-95"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* ── Trust Safeguards Row ── */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-300 sm:mt-10 sm:gap-10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden="true" />
            <span>NIN &amp; Phone Verified Taskers</span>
          </div>

          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-brand-400" aria-hidden="true" />
            <span>100% Escrow Milestone Protection</span>
          </div>

          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold-400" aria-hidden="true" />
            <span>Zero Upfront Risk</span>
          </div>
        </div>
      </div>

      {/* ── Downside Curved Slope / Wave Divider ── */}
      <div
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 w-full overflow-hidden leading-none text-cream fill-current dark:text-navy-950"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 90"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="relative block h-8 w-full sm:h-14 lg:h-20"
        >
          <path d="M0,0 C480,90 960,90 1440,0 L1440,90 L0,90 Z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}