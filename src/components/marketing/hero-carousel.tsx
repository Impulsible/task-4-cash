/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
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
  Sparkles,
} from "lucide-react";

const LAGOS_SLIDES = [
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

const LAGOS_DISTRICTS = [
  "All Lagos Metro",
  "Lekki & Ikoyi",
  "Victoria Island",
  "Ikeja & Maryland",
  "Yaba & Surulere",
  "Ajah & Sangotedo",
  "Magodo & Gbagada",
  "Festac & Amuwo",
];

const emptySubscribe = () => () => {};
function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export function HeroCarousel() {
  const router = useRouter();
  const isMounted = useIsMounted();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("All Lagos Metro");

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % LAGOS_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide(
      (prev) => (prev - 1 + LAGOS_SLIDES.length) % LAGOS_SLIDES.length,
    );
  }, []);

  useEffect(() => {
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
    if (selectedDistrict !== "All Lagos Metro")
      params.set("location", selectedDistrict);
    router.push(`/tasks${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const activeSlideData = LAGOS_SLIDES[currentSlide];

  return (
    <section className="relative overflow-hidden bg-navy pt-8 pb-16 text-white sm:pt-14 sm:pb-24 lg:pt-16 lg:pb-32">
      {/* ── 1. CLEAN TOP BORDER (No weird white gap) ── */}
      <div className="absolute top-0 right-0 left-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent" />

      {/* ── 2. AMBIENT GLOW ── */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 h-100 w-140 rounded-full bg-brand/20 blur-[130px]" />
        <div className="absolute top-1/3 right-10 h-72 w-72 rounded-full bg-gold/15 blur-[110px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* ── LEFT COLUMN ── */}
          <div className="text-center lg:col-span-7 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/15 px-3.5 py-1 text-xs font-bold text-emerald-300 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" />
              <span>Verified Task Marketplace in Lagos</span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl sm:leading-[1.12]">
              Post a task. <br className="hidden sm:inline" />
              Get it done.{" "}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 via-emerald-300 to-gold">
                Get paid.
              </span>
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base lg:text-lg">
              Connect with vetted taskers, domestic pros, and freelancers across
              Lagos. Compare offers, hire with confidence, and pay securely
              through traceable escrow protection.
            </p>

            {/* 1. SEARCH CARD */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-6 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row sm:items-center sm:gap-2"
            >
              <div className="relative flex flex-1 items-center">
                <Search className="absolute left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="What task do you need done? (e.g. AC fix, cleaning)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl bg-transparent py-2.5 pr-3 pl-10 text-xs sm:text-sm font-medium text-navy placeholder-slate-400 focus:outline-none"
                />
              </div>

              <div className="relative flex items-center border-t border-slate-200 pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                <MapPin className="absolute left-2.5 h-3.5 w-3.5 text-brand sm:left-4" />
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full appearance-none rounded-xl bg-slate-50 py-2 pr-8 pl-8 text-xs font-bold text-slate-800 focus:outline-none sm:w-auto sm:bg-transparent sm:py-2.5 sm:pr-8 sm:pl-10"
                >
                  {LAGOS_DISTRICTS.map((district) => (
                    <option
                      key={district}
                      value={district}
                      className="text-navy"
                    >
                      {district}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-800 active:scale-[0.98]"
              >
                <span>Find Help</span>
              </button>
            </form>

            {/* 2 & 3. ACTION BUTTONS: 2-COLUMN SIDE-BY-SIDE ON MOBILE */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:max-w-md">
              <Link
                href="/tasks/create"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-brand px-3 sm:px-5 py-2.5 sm:py-3.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-brand/20 transition-all hover:bg-emerald-800 active:scale-[0.98]"
              >
                <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">Post a Task</span>
              </Link>

              <Link
                href="/register?role=tasker"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-gold/50 bg-gold/10 px-3 sm:px-5 py-2.5 sm:py-3.5 text-xs sm:text-sm font-bold text-gold transition-all hover:bg-gold/20 active:scale-[0.98]"
              >
                <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-gold" />
                <span className="truncate">Earn as a Tasker</span>
              </Link>
            </div>

            {/* TRUST PILLARS */}
            <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-2.5 border-t border-slate-800/80 pt-5 text-left sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-brand mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-white">
                    ID Verification
                  </p>
                  <p className="text-[11px] text-slate-400">
                    NIN &amp; identity checks
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-brand mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-white">
                    Escrow Safeguard
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Funds released on approval
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-brand mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-white">
                    Verified Reviews
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Ratings on finished work
                  </p>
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
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="relative h-80 sm:h-110 lg:h-125 w-full overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
                {LAGOS_SLIDES.map((slide, index) => {
                  const isActive = index === currentSlide;
                  return (
                    <div
                      key={slide.id}
                      className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                        isActive
                          ? "opacity-100 z-10"
                          : "opacity-0 z-0 pointer-events-none"
                      }`}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.alt}
                        fill
                        priority={index === 0}
                        className="object-cover object-center brightness-95"
                        sizes="(max-width: 768px) 100vw, 550px"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/30 to-transparent" />
                    </div>
                  );
                })}

                <div className="absolute top-3.5 left-3.5 z-20">
                  <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-navy/85 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                    <MapPin className="h-3 w-3 text-brand" />
                    <span>{activeSlideData.location}</span>
                  </div>
                </div>

                <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
                  <button
                    onClick={prevSlide}
                    aria-label="Previous service slide"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-navy/70 text-white backdrop-blur-md transition-colors hover:bg-brand"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={nextSlide}
                    aria-label="Next service slide"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-navy/70 text-white backdrop-blur-md transition-colors hover:bg-brand"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="absolute right-3.5 bottom-3.5 left-3.5 z-20">
                  <div className="rounded-2xl border border-white/15 bg-navy/90 p-3 sm:p-4 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <Sparkles className="h-3 w-3" />
                        Verified Trade
                      </span>
                      <span className="font-heading text-xs sm:text-sm font-extrabold text-gold">
                        {activeSlideData.startingPrice}
                      </span>
                    </div>

                    <h3 className="mt-0.5 font-heading text-sm sm:text-base font-bold text-white">
                      {activeSlideData.trade}
                    </h3>
                    <p className="text-[11px] text-slate-300 line-clamp-1">
                      {activeSlideData.tagline}
                    </p>

                    <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/10 pt-2">
                      {LAGOS_SLIDES.map((slide, idx) => (
                        <button
                          key={slide.id}
                          onClick={() => setCurrentSlide(idx)}
                          className={`h-1 flex-1 rounded-full transition-all ${
                            idx === currentSlide
                              ? "bg-brand"
                              : "bg-white/25 hover:bg-white/40"
                          }`}
                          aria-label={`Go to ${slide.trade}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. BOTTOM CURVED WAVE DIVIDER (Curves smoothly into cream background) ── */}
      <div className="absolute right-0 bottom-0 left-0 translate-y-px text-cream fill-current pointer-events-none z-20">
        <svg
          viewBox="0 0 1440 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-6 sm:h-12 preserve-3d"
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
