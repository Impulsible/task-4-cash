"use client";

import * as React from "react";

export type LogoSize = "sm" | "md" | "lg" | "xl" | number | string;

export interface Task4CashLogoProps extends React.SVGProps<SVGSVGElement> {
  size?: LogoSize;
  className?: string;
  title?: string;
  showText?: boolean;
  variant?: "full-color" | "monochrome-white" | "monochrome-navy";
}

const SIZE_MAP: Record<string, { px: number; textSize: string }> = {
  sm: { px: 28, textSize: "text-base" },
  md: { px: 36, textSize: "text-lg sm:text-xl" },
  lg: { px: 44, textSize: "text-xl sm:text-2xl" },
  xl: { px: 56, textSize: "text-2xl sm:text-3xl" },
};

export function Task4CashLogo({
  size = "md",
  className = "",
  title = "Task 4 Cash Logo",
  showText = true,
  variant = "full-color",
  ...props
}: Task4CashLogoProps) {
  // Resolve size to clean pixel number
  let numericSize = 36;
  let textClass = "text-lg sm:text-xl";

  if (typeof size === "number") {
    numericSize = size;
  } else if (typeof size === "string" && SIZE_MAP[size]) {
    numericSize = SIZE_MAP[size].px;
    textClass = SIZE_MAP[size].textSize;
  } else if (typeof size === "string" && !isNaN(parseInt(size, 10))) {
    numericSize = parseInt(size, 10);
  }

  // Unique IDs ensure multiple SVG instances on the same page don't conflict
  const id = React.useId().replace(/:/g, "_");
  const navyGradId = `logo_navy_${id}`;
  const emeraldGradId = `logo_emerald_${id}`;
  const amberGradId = `logo_amber_${id}`;

  const isMonoWhite = variant === "monochrome-white";
  const isMonoNavy = variant === "monochrome-navy";

  const navyFill = isMonoWhite
    ? "#FFFFFF"
    : isMonoNavy
      ? "#172B3A"
      : `url(#${navyGradId})`;

  const emeraldFill = isMonoWhite
    ? "rgba(255,255,255,0.85)"
    : isMonoNavy
      ? "#087F5B"
      : `url(#${emeraldGradId})`;

  const amberFill = isMonoWhite
    ? "rgba(255,255,255,0.95)"
    : isMonoNavy
      ? "#F4A340"
      : `url(#${amberGradId})`;

  const brandTextColor = isMonoWhite
    ? "text-white"
    : isMonoNavy
      ? "text-navy-950"
      : "text-navy-900 dark:text-white";

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}
    >
      {/* Brand SVG Mark with locked pixel dimensions */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={numericSize}
        height={numericSize}
        viewBox="0 0 512 512"
        fill="none"
        role="img"
        aria-labelledby={`task4cash-logo-title-${id}`}
        className="shrink-0 block"
        style={{
          width: `${numericSize}px`,
          height: `${numericSize}px`,
          maxWidth: `${numericSize}px`,
          maxHeight: `${numericSize}px`,
        }}
        {...props}
      >
        <title id={`task4cash-logo-title-${id}`}>{title}</title>

        {variant === "full-color" && (
          <defs>
            <linearGradient
              id={navyGradId}
              x1="130"
              y1="120"
              x2="300"
              y2="440"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#172B3A" />
              <stop offset="100%" stopColor="#0E1A23" />
            </linearGradient>

            <linearGradient
              id={emeraldGradId}
              x1="180"
              y1="250"
              x2="410"
              y2="390"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#087F5B" />
              <stop offset="100%" stopColor="#04563E" />
            </linearGradient>

            <linearGradient
              id={amberGradId}
              x1="170"
              y1="80"
              x2="390"
              y2="430"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F4A340" />
              <stop offset="100%" stopColor="#D97F1E" />
            </linearGradient>

            {/* Soft drop-shadow filter */}
            <filter
              id={`shadow_${id}`}
              x="-10%"
              y="-10%"
              width="120%"
              height="120%"
              filterUnits="userSpaceOnUse"
            >
              <feDropShadow
                dx="0"
                dy="4"
                stdDeviation="6"
                floodColor="#172B3A"
                floodOpacity="0.12"
              />
            </filter>
          </defs>
        )}

        <g filter={variant === "full-color" ? `url(#shadow_${id})` : undefined}>
          {/* Main Solid 'T' Foundation Pillar */}
          <path
            d="M119 111
               C119 93 133 79 151 79
               H371
               C389 79 401 93 397 111
               L390 139
               C387 151 377 159 365 159
               H278
               L213 399
               C209 414 198 424 183 424
               H118
               C101 424 91 411 96 395
               L160 159
               H117
               C99 159 89 145 94 128
               Z"
            fill={navyFill}
          />

          {/* Dynamic Emerald Task Verification Check */}
          <path
            d="M222 250
               C235 238 254 238 267 249
               L306 283
               L400 193
               C417 176 439 177 452 191
               C465 205 462 226 447 240
               L326 357
               C313 370 292 370 279 358
               L220 305
               C205 291 207 264 222 250
               Z"
            fill={emeraldFill}
          />

          {/* Amber Orbit Velocity Arc (Top) */}
          <path
            d="M178 72
               C235 18 336 10 402 39
               C438 55 462 88 459 128
               L453 164
               C448 130 429 103 398 84
               C341 48 263 45 178 72
               Z"
            fill={amberFill}
          />

          {/* Amber Orbit Velocity Arc (Bottom) */}
          <path
            d="M438 271
               C414 355 351 425 272 461
               C208 491 133 487 84 451
               C56 430 42 399 49 367
               C64 405 96 427 137 438
               C246 467 362 397 438 271
               Z"
            fill={amberFill}
          />

          {/* Speed / Cash Momentum Bars */}
          <g fill={emeraldFill}>
            <rect x="24" y="192" width="132" height="22" rx="11" />
            <rect x="42" y="231" width="128" height="22" rx="11" />
            <rect x="12" y="270" width="132" height="22" rx="11" />
          </g>
        </g>
      </svg>

      {/* Styled Brand Name Typography */}
      {showText && (
        <span
          className={`inline-flex items-baseline tracking-tight font-black leading-none ${textClass}`}
        >
          <span className={brandTextColor}>TASK</span>
          <span className="text-amber-500 mx-0.5">4</span>
          <span className="text-emerald-600">CASH</span>
        </span>
      )}
    </div>
  );
}

export default Task4CashLogo;
