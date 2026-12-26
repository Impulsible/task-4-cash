/**
 * Formats a Naira amount accurately 1:1 without dividing or multiplying.
 * Example: 500000 -> ₦500,000
 */
export function formatNGN(
  amount: number | string | null | undefined,
  opts?: { withDecimals?: boolean }
): string {
  if (amount === null || amount === undefined || amount === "") return "₦0";
  
  // Clean out any existing commas or symbols
  const clean = typeof amount === "string" ? amount.replace(/[^0-9.-]+/g, "") : amount;
  const num = Number(clean);
  
  if (isNaN(num) || num < 0) return "₦0";

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: opts?.withDecimals ? 2 : 0,
    maximumFractionDigits: opts?.withDecimals ? 2 : 0,
  }).format(num);
}

// Aliases so all imports work seamlessly across the app
export const formatMoney = formatNGN;
export const formatNaira = formatNGN;
export const formatCurrency = formatNGN;

/**
 * If you ever have raw payment gateway webhook callbacks (Paystack/Flutterwave) 
 * that are explicitly in Kobo, use this dedicated helper only there:
 */
export function formatKoboToNaira(kobo: number): string {
  return formatNGN(kobo / 100);
}