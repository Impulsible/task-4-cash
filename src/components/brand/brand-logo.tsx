import Link from "next/link";
import { Task4CashLogo } from "./task-4-cash-logo";
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "light" | "dark";
  showTagline?: boolean;
  className?: string;
  onClick?: () => void;
}

const sizeMap = {
  sm: { icon: 32, text: "text-lg", cursive: "text-xl", sub: "text-[9px]", gap: "gap-2" },
  md: { icon: 40, text: "text-xl", cursive: "text-2xl", sub: "text-[10px]", gap: "gap-2.5" },
  lg: { icon: 48, text: "text-2xl", cursive: "text-3xl", sub: "text-xs", gap: "gap-3" },
  xl: { icon: 60, text: "text-3xl", cursive: "text-4xl", sub: "text-xs", gap: "gap-3.5" },
};

export function BrandLogo({
  href = "/",
  size = "md",
  variant = "light",
  showTagline = false,
  className,
  onClick,
}: BrandLogoProps) {
  const { icon, text, cursive, sub, gap } = sizeMap[size];
  const isDark = variant === "dark";

  const content = (
    <div
      className={cn(
        "group inline-flex items-center select-none",
        gap,
        className
      )}
    >
      {/* SVG Icon Emblem */}
      <div className="relative transition-transform duration-300 ease-out group-hover:scale-105 shrink-0">
        <Task4CashLogo
          size={icon}
          variant={isDark ? "monochrome-white" : "full-color"}
        />
      </div>

      {/* Typography with Cursive 'Cash' Accent */}
      <div className="flex flex-col">
        <div className="flex items-baseline leading-none tracking-tight">
          {/* Main "TASK" */}
          <span
            className={cn(
              "font-heading font-black tracking-tight transition-colors",
              text,
              isDark ? "text-white" : "text-navy group-hover:text-slate-900"
            )}
          >
            TASK
          </span>

          {/* Accent Gold "4" */}
          <span className="text-gold font-extrabold mx-0.5 text-base sm:text-lg">
            4
          </span>

          {/* Cursive Brand Accent "Cash" */}
          <span
            className={cn(
              "font-cursive font-normal tracking-wide transition-colors ml-0.5",
              cursive,
              isDark ? "text-emerald-400" : "text-brand"
            )}
          >
            Cash
          </span>
        </div>

        {/* Optional Micro Tagline */}
        {showTagline && (
          <span
            className={cn(
              "font-sans font-medium uppercase tracking-widest mt-1",
              sub,
              isDark ? "text-slate-300" : "text-slate-500"
            )}
          >
            Post • Get Done • Get Paid
          </span>
        )}
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      onClick={onClick}
      className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      aria-label="Task 4 Cash Homepage"
    >
      {content}
    </Link>
  );
}

export default BrandLogo;