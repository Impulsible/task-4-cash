// src/lib/payments/money.ts

/**
 * Universal Naira Formatter
 * Formats 1:1 without arbitrary division or multiplication.
 * Example: 500000 -> ₦500,000
 */
export function formatMoney(
  amount: number | string | null | undefined,
  currency: string = "NGN",
  opts?: { withDecimals?: boolean }
): string {
  if (amount === null || amount === undefined || amount === "") return "₦0";
  const clean = typeof amount === "string" ? amount.replace(/[^0-9.-]+/g, "") : amount;
  const num = Number(clean);
  if (isNaN(num) || num < 0) return "₦0";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currency || "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: opts?.withDecimals ? 2 : 0,
    maximumFractionDigits: opts?.withDecimals ? 2 : 0,
  }).format(num);
}

// Aliases
export const formatNGN = formatMoney;
export const formatNaira = formatMoney;
export const formatCurrency = formatMoney;

/**
 * Normalizes any string/number budget into clean whole Naira
 */
export function normalizeNaira(
  amount: number | string | null | undefined
): number {
  if (amount === null || amount === undefined || amount === "") return 0;
  const clean = typeof amount === "string" ? amount.replace(/[^0-9.-]+/g, "") : amount;
  const num = Number(clean);
  return isNaN(num) || num < 0 ? 0 : Math.round(num);
}

/**
 * Formats single amounts or ranges nicely (e.g. ₦8,000 – ₦15,000 or ₦50,000)
 */
export function formatTaskBudget(
  min: string | number | null | undefined,
  max?: string | number | null | undefined
): string {
  const normMin = normalizeNaira(min);
  const normMax = normalizeNaira(max);

  if (normMax > 0 && normMin > 0 && normMin !== normMax) {
    return `${formatMoney(normMin)} – ${formatMoney(normMax)}`;
  }
  if (normMin > 0) return formatMoney(normMin);
  if (normMax > 0) return formatMoney(normMax);
  return "Negotiable";
}

export const formatBudgetRange = formatTaskBudget;

/**
 * Convert Kobo (minor units) to Naira
 */
export function koboToNaira(kobo: number | string | null | undefined): number {
  const num = Number(kobo || 0);
  return isNaN(num) ? 0 : Math.round(num) / 100;
}

/**
 * Convert Naira to Kobo (minor units)
 */
export function nairaToKobo(naira: number | string | null | undefined): number {
  const num = Number(naira || 0);
  return isNaN(num) ? 0 : Math.round(num * 100);
}

/**
 * Gateway helper for raw payment webhook callbacks (Paystack/Flutterwave)
 */
export function formatKoboToNaira(kobo: number): string {
  return formatMoney(koboToNaira(kobo));
}

/**
 * Single Source of Truth for Escrow Math (10% Admin Fee / 90% Tasker Payout)
 */
export function calculateEscrowSplit(totalNaira: number) {
  const cleanNaira = Math.max(0, normalizeNaira(totalNaira));
  const totalKobo = nairaToKobo(cleanNaira);

  // 10% Platform Commission
  const platformFeeKobo = Math.round(totalKobo * 0.10);
  const platformFeeNaira = koboToNaira(platformFeeKobo);

  // 90% Net Tasker Payout
  const taskerNetKobo = totalKobo - platformFeeKobo;
  const taskerNetNaira = koboToNaira(taskerNetKobo);

  return {
    totalNaira: cleanNaira,
    totalKobo,
    platformFeeNaira,
    platformFeeKobo,
    taskerNetNaira,
    taskerNetKobo,
    formattedTotal: formatMoney(cleanNaira),
    formattedPlatformFee: formatMoney(platformFeeNaira),
    formattedTaskerNet: formatMoney(taskerNetNaira),
  };
}