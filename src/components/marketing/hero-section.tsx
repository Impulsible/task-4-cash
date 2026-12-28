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
  Wrench,
  Sparkle,
  Truck,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ─── Authentic Lagos Service Carousel Slides ─── */
const HERO_SLIDES = [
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
    badge: "taskers & Woodwork",
    icon: Wrench,
    image:
      "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?q=80&w=1600&auto=format&fit=crop",
    categorySlug: "carpentry-furniture",
    accentColor: "from-orange-500/20 to-amber-500/20",
  },
];

const LAGOS_LOCATIONS = [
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
  const [currentSlide, setCurrentSlide] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedLocation, setSelectedLocation] = React.useState("Lagos");

  // Autoplay rotation every 5.5 seconds
  React.useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [isPaused]);

  const handleNext = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handlePrev = () => {
    setCurrentSlide(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
    );
  };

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
      className="relative overflow-hidden bg-navy-950 text-white pt-8 pb-20 sm:pt-14 sm:pb-28 lg:pt-16 lg:pb-32"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* ── Background Carousel Imagery with Smooth Crossfade ── */}
      <div className="absolute inset-0 z-0">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === currentSlide;
          return (
            <div
              key={slide.id}
              className={cn(
                "absolute inset-0 transition-opacity duration-1000 ease-in-out",
                isActive
                  ? "opacity-100 scale-100"
                  : "opacity-0 scale-105 pointer-events-none",
              )}
            >
              <Image
                src={slide.image}
                alt={slide.title}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-cover object-center brightness-35 filter"
              />
            </div>
          );
        })}

        {/* Ambient Dark Overlay Gradients */}
        <div className="absolute inset-0 bg-linear-to-b from-navy-950/90 via-navy-950/75 to-navy-950/95" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(23,43,58,0)_0%,rgba(10,20,30,0.8)_100%)]" />
      </div>

      {/* ── Main Content Canvas ── */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Dynamic Service Slide Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold text-emerald-300 shadow-xs backdrop-blur-md animate-in fade-in duration-300">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>
            Verified Task Marketplace in Lagos &bull; {activeSlideData.badge}
          </span>
        </div>

        {/* Main Headline */}
        <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-white">
          Post a task. Get it done.{" "}
          <span className="font-cursive italic text-gold-400">Get paid.</span>
        </h1>

        {/* Dynamic Rotating Subtitle */}
        <p className="mx-auto mt-3 max-w-2xl text-xs sm:text-base leading-relaxed text-slate-200 transition-all duration-300">
          {activeSlideData.subtitle}
        </p>

        {/* ── Glovo-Style Search & Location Pill Bar ── */}
        <div className="mx-auto mt-7 max-w-2xl">
          <form
            onSubmit={handleSearch}
            className="flex flex-col sm:flex-row items-center gap-2 rounded-2xl sm:rounded-full bg-white p-2 shadow-2xl ring-1 ring-black/10"
          >
            {/* Search Input */}
            <div className="flex flex-1 items-center gap-2.5 w-full px-3 py-1.5">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="What task do you need done? (e.g. AC Repair, Cleaning)"
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-navy-950 placeholder-slate-400 focus:outline-hidden"
              />
            </div>

            {/* Location Selector */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto border-t sm:border-t-0 sm:border-l border-slate-200 px-3 py-1.5 text-xs text-slate-600">
              <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="bg-transparent font-bold text-navy-950 focus:outline-hidden cursor-pointer"
              >
                <option value="Lagos">All Lagos</option>
                {LAGOS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} className="text-navy-950">
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Action Search Button */}
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-brand-600 hover:bg-brand-700 px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md transition-all active:scale-[0.98]"
            >
              <span>Find Taskers</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* ── High-Impact Action Buttons ── */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/login?redirect=/tasks/create"
            className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-linear-to-b from-brand-500 to-brand-600 px-8 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand-900/30 transition hover:from-brand-600 hover:to-brand-700 active:scale-[0.98]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Post a Task — Free</span>
          </Link>

          <Link
            href="/register?role=tasker"
            className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-gold-500/40 bg-gold-500/10 px-7 py-3.5 text-sm font-bold text-gold-300 backdrop-blur-xs transition hover:bg-gold-500/20 active:scale-[0.98]"
          >
            <Briefcase className="h-4 w-4 text-gold-400" />
            <span>Earn as a Tasker</span>
          </Link>
        </div>

        {/* ── Carousel Slide Navigation & Indicators ── */}
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-xs transition hover:bg-white/25 active:scale-95"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Slide Category Pills */}
          <div className="flex items-center gap-1.5">
            {HERO_SLIDES.map((slide, index) => {
              const isActive = index === currentSlide;
              const Icon = slide.icon;

              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setCurrentSlide(index)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all duration-200",
                    isActive
                      ? "bg-white text-navy-950 shadow-xs"
                      : "bg-white/10 text-slate-300 hover:bg-white/20",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3 w-3",
                      isActive ? "text-brand-600" : "text-slate-400",
                    )}
                  />
                  <span className="hidden sm:inline">
                    {slide.title.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-xs transition hover:bg-white/25 active:scale-95"
            aria-label="Next slide"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* ── Trust Safeguards Row ── */}
        <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-semibold text-slate-300">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-400" />
            <span>NIN & Phone Verified Taskers</span>
          </div>

          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-brand-400" />
            <span>100% Escrow Milestone Protection</span>
          </div>

          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold-400" />
            <span>Zero Upfront Risk</span>
          </div>
        </div>
      </div>

      {/* ── Downside Curved Slope / Wave Divider ── */}
      <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-20">
        <svg
          viewBox="0 0 1440 90"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="relative block w-full h-8 sm:h-14 lg:h-20 text-cream fill-current"
        >
          <path d="M0,0 C480,90 960,90 1440,0 L1440,90 L0,90 Z" />
        </svg>
      </div>
    </section>
  );
}
