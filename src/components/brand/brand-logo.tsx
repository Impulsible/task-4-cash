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
  sm: {
    icon: 28,
    text: "text-base sm:text-lg",
    cursive: "text-lg sm:text-xl",
    sub: "text-xs",
    gap: "gap-2",
  },
  md: {
    icon: 36,
    text: "text-lg sm:text-xl",
    cursive: "text-xl sm:text-2xl",
    sub: "text-xs",
    gap: "gap-2.5",
  },
  lg: {
    icon: 44,
    text: "text-xl sm:text-2xl",
    cursive: "text-2xl sm:text-3xl",
    sub: "text-xs",
    gap: "gap-3",
  },
  xl: {
    icon: 54,
    text: "text-2xl sm:text-3xl",
    cursive: "text-3xl sm:text-4xl",
    sub: "text-xs",
    gap: "gap-3.5",
  },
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
        "group inline-flex items-center select-none shrink-0",
        gap,
        className
      )}
    >
      {/* SVG Icon Emblem (showText={false} PREVENTS DUPLICATE TYPOGRAPHY) */}
      <div className="relative transition-transform duration-300 ease-out group-hover:scale-105 shrink-0">
        <Task4CashLogo
          size={icon}
          showText={false}
          variant={isDark ? "monochrome-white" : "full-color"}
        />
      </div>

      {/* Typography Header & Brand Accent */}
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline leading-none tracking-tight">
          {/* Main "TASK" */}
          <span
            className={cn(
              "font-heading font-black tracking-tight transition-colors",
              text,
              isDark ? "text-white" : "text-navy-950 dark:text-white"
            )}
          >
            TASK
          </span>

          {/* Accent Gold "4" */}
          <span className="text-amber-500 font-black mx-0.5 text-base sm:text-lg">
            4
          </span>

          {/* Cursive Brand Accent "Cash" */}
          <span
            className={cn(
              "font-cursive font-bold tracking-wide transition-colors ml-0.5",
              cursive,
              isDark ? "text-emerald-400" : "text-emerald-600 dark:text-emerald-400"
            )}
          >
            Cash
          </span>
        </div>

        {/* High-Legibility Micro Tagline */}
        {showTagline && (
          <span
            className={cn(
              "font-sans font-bold uppercase tracking-widest mt-1 text-left",
              sub,
              isDark ? "text-slate-300" : "text-slate-500 dark:text-slate-400"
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
      className="inline-flex min-h-11 items-center rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950 shrink-0"
      aria-label="Task4Cash Homepage"
    >
      {content}
    </Link>
  );
}

export default BrandLogo;