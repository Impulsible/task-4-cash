"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { ShieldCheck, Pause, Play } from "lucide-react";
import { Task4CashLogo } from "@/components/brand/task-4-cash-logo";

interface SlideData {
  id: number;
  image: string;
  alt: string;
  statement: string;
  category: string;
  badge: string;
}

const SLIDES: readonly SlideData[] = [
  {
    id: 1,
    image:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=85",
    alt: "Verified Technical and HVAC Services in Lagos",
    statement:
      "100% ESCROW-SECURED TASK PAYMENTS. FUNDS REMAIN SAFELY LOCKED IN VAULT ESCROW UNTIL YOU INSPECT AND APPROVE THE COMPLETED JOB.",
    category: "FINANCIAL INTEGRITY & ZERO UPFRONT RISK",
    badge: "Escrow Protection Active",
  },
  {
    id: 2,
    image:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=85",
    alt: "Verified Electrical and Solar Installations in Lagos",
    statement:
      "GOVERNMENT-ISSUED NIN AND BVN IDENTITY VERIFICATION REQUIRED FOR EVERY PROFESSIONAL BEFORE ON-SITE OR REMOTE TASK ACCESS.",
    category: "SAFETY & TRUST COMPLIANCE",
    badge: "NIN/BVN Identity Verified",
  },
  {
    id: 3,
    image:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1600&q=85",
    alt: "Lagos Urban Commerce and On-Demand Services",
    statement:
      "INSTANT DOUBLE-ENTRY LEDGER SETTLEMENTS AND DIRECT PAYOUTS TO ALL NIGERIAN COMMERCIAL BANKS THE MOMENT WORK IS CONFIRMED.",
    category: "SAME-DAY SETTLEMENT GUARANTEE",
    badge: "Direct NUBAN Payouts",
  },
] as const;

export function AuthCarousel() {
  const [current, setCurrent] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  // Auto-advance slides every 6.5s when playing and not hovered/focused
  useEffect(() => {
    if (isPlaying && !isHovered) {
      timerRef.current = setInterval(nextSlide, 6500);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, isHovered, nextSlide]);

  // Handle keyboard navigation across indicators
  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIdx = (index + 1) % SLIDES.length;
      setCurrent(nextIdx);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIdx = (index - 1 + SLIDES.length) % SLIDES.length;
      setCurrent(prevIdx);
    }
  };

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Task4Cash Trust and Security Highlights"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsHovered(true)}
      onBlurCapture={() => setIsHovered(false)}
      className="relative w-full h-full min-h-135 flex flex-col justify-between p-6 sm:p-10 xl:p-14 text-white overflow-hidden bg-slate-950 select-none"
    >
      {/* Background Images with smooth cross-fade */}
      {SLIDES.map((slide, index) => {
        const isActive = index === current;
        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${index + 1} of ${SLIDES.length}: ${slide.category}`}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100 z-0" : "opacity-0 -z-10 pointer-events-none"
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              className="object-cover object-center filter grayscale-20 contrast-105"
              sizes="(min-width: 1024px) 50vw, 100vw"
              priority={index === 0}
            />
            {/* Moody Dark Film Gradient Overlay for high-contrast legible typography */}
            <div className="absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/75 to-slate-950/50" />
            <div className="absolute inset-0 bg-radial from-transparent via-slate-950/30 to-slate-950/90" />
          </div>
        );
      })}

      {/* Top Status Telemetry */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-300">
            Lagos Task &amp; Service Network
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider bg-emerald-950/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-emerald-500/30 text-emerald-300 shadow-sm">
            <span
              className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
              aria-hidden="true"
            />
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>{SLIDES[current].badge}</span>
          </span>

          {/* Autoplay Pause / Play Toggle (WCAG 2.2.2) */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? "Pause autoplay carousel" : "Start autoplay carousel"}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Center Platform Feature Statement */}
      <div
        className="relative z-20 my-auto text-center space-y-6 max-w-lg mx-auto px-4 py-8"
        aria-live="polite"
      >
        {/* Brand Vector Emblem */}
        <div className="inline-flex items-center gap-3 justify-center">
          <Task4CashLogo
            size={42}
            showText={false}
            variant="monochrome-white"
          />
          <span className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase font-heading">
            TASK <span className="text-amber-400">4</span> CASH
            <span className="text-emerald-400">.</span>
          </span>
        </div>

        {/* Factual Operational Statement */}
        <div className="min-h-24 sm:min-h-20 flex items-center justify-center">
          <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase leading-relaxed text-slate-100">
            {SLIDES[current].statement}
          </p>
        </div>

        {/* Category Label */}
        <p className="text-xs font-bold tracking-widest uppercase text-emerald-400">
          {SLIDES[current].category}
        </p>

        {/* Interactive 3-Dash Carousel Indicators with 44x44px Touch Targets */}
        <div
          role="tablist"
          aria-label="Carousel slide navigation"
          className="flex items-center justify-center gap-1 pt-2"
        >
          {SLIDES.map((slide, idx) => {
            const isSelected = idx === current;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                id={`carousel-tab-${idx}`}
                aria-selected={isSelected}
                aria-controls={`carousel-slide-${idx}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setCurrent(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                aria-label={`Go to slide ${idx + 1}: ${slide.category}`}
                className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 group"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isSelected
                      ? "w-10 sm:w-12 bg-white shadow-sm shadow-white/30"
                      : "w-6 sm:w-8 bg-white/30 group-hover:bg-white/60"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Lagos Service Coverage Footprint */}
      <footer className="relative z-20 flex flex-wrap items-center justify-between gap-y-2 text-xs font-semibold text-slate-400 tracking-wider uppercase border-t border-white/10 pt-4">
        <span>Lekki • Ikeja • VI</span>
        <span>Yaba • Surulere</span>
        <span>Ajah • Magodo</span>
      </footer>
    </section>
  );
}