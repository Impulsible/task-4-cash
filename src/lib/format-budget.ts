/**
 * Formats task budget in Naira (₦).
 * If min === max, displays a single figure (e.g. ₦10,000).
 * If min !== max, displays a real range (e.g. ₦8,000 – ₦15,000).
 */
export function formatDisplayBudget(minVal?: number | null, maxVal?: number | null): string {
  if (!minVal && !maxVal) return "Open to Quotes";

  // Auto-detect Kobo (stored as * 100 in DB) vs raw Naira
  const parseNaira = (val?: number | null) => {
    if (!val) return 0;
    // If value is stored in kobo (e.g. 1,000,000 kobo for ₦10,000)
    return val >= 50000 ? Math.round(val / 100) : val;
  };

  const min = parseNaira(minVal);
  const max = parseNaira(maxVal || minVal);

  // Single figure if min equals max or max is not specified
  if (min === max || !max || max <= min) {
    return `₦${min.toLocaleString("en-NG")}`;
  }

  // Real range
  return `₦${min.toLocaleString("en-NG")} – ₦${max.toLocaleString("en-NG")}`;
}