"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Task4CashLogo } from "@/components/brand/task-4-cash-logo";

const SLIDES = [
  {
    id: 1,
    image:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1600&q=85",
    alt: "Verified Technical & HVAC Services in Lagos",
    statement:
      "100% ESCROW-SECURED TASK PAYMENTS. FUNDS REMAIN SAFELY LOCKED IN VAULT ESCROW UNTIL YOU INSPECT AND APPROVE THE COMPLETED JOB.",
    category: "FINANCIAL INTEGRITY & ZERO UPFRONT RISK",
  },
  {
    id: 2,
    image:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=85",
    alt: "Verified Electrical & Solar Installations in Lagos",
    statement:
      "GOVERNMENT-ISSUED NIN AND BVN IDENTITY VERIFICATION REQUIRED FOR EVERY PROFESSIONAL BEFORE ON-SITE OR REMOTE TASK ACCESS.",
    category: "SAFETY & TRUST COMPLIANCE",
  },
  {
    id: 3,
    image:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1600&q=85",
    alt: "Lagos Urban Commerce and On-Demand Services",
    statement:
      "INSTANT DOUBLE-ENTRY LEDGER SETTLEMENTS AND DIRECT PAYOUTS TO ALL NIGERIAN COMMERCIAL BANKS THE MOMENT WORK IS CONFIRMED.",
    category: "SAME-DAY SETTLEMENT GUARANTEE",
  },
];

export function AuthCarousel() {
  const [current, setCurrent] = useState(0);

  // Auto-advance slides every 6.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-10 xl:p-14 text-white overflow-hidden bg-slate-950 select-none">
      {/* Background Images with smooth cross-fade */}
      {SLIDES.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            index === current
              ? "opacity-100 z-0"
              : "opacity-0 -z-10 pointer-events-none"
          }`}
        >
          <Image
            src={slide.image}
            alt={slide.alt}
            fill
            className="object-cover object-center filter grayscale-20 contrast-105"
            sizes="50vw"
            priority={index === 0}
          />
          {/* Moody Dark Film Gradient Overlay */}
          <div className="absolute inset-0 bg-linear-to-t from-black/95 via-slate-900/65 to-black/45" />
        </div>
      ))}

      {/* Top Status Telemetry */}
      <div className="relative z-20 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-widest text-white/80">
          Lagos Task &amp; Service Network
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest bg-white/10 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 text-emerald-300">
          ● Escrow Protection Active
        </span>
      </div>

      {/* Center & Lower Platform Feature Statement */}
      <div className="relative z-20 my-auto text-center space-y-6 max-w-lg mx-auto px-4">
        {/* Brand Vector Emblem (showText={false} prevents duplicate text) */}
        <div className="inline-flex items-center gap-3 justify-center">
          <Task4CashLogo
            size={42}
            showText={false}
            variant="monochrome-white"
          />
          <span className="text-2xl font-black font-heading tracking-tight text-white uppercase">
            TASK <span className="text-amber-400">4</span> CASH
            <span className="text-emerald-400">.</span>
          </span>
        </div>

        {/* Factual Operational Statement */}
        <div className="min-h-24 flex items-center justify-center">
          <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase leading-relaxed text-white/90">
            {SLIDES[current].statement}
          </p>
        </div>

        {/* Category Label */}
        <p className="text-[11px] font-bold tracking-widest uppercase text-emerald-400">
          {SLIDES[current].category}
        </p>

        {/* Interactive 3-Dash Carousel Indicators */}
        <div className="flex items-center justify-center gap-2.5 pt-3">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrent(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === current
                  ? "w-12 bg-white"
                  : "w-8 bg-white/30 hover:bg-white/60"
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Service Coverage Locations */}
      <div className="relative z-20 flex items-center justify-between text-[11px] font-medium text-white/60 tracking-wider uppercase border-t border-white/10 pt-4">
        <span>Lekki • Ikeja • VI</span>
        <span>Yaba • Surulere</span>
        <span>Ajah • Magodo</span>
      </div>
    </div>
  );
}
