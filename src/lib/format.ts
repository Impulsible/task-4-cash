// All money stored as integer minor units (kobo). Never use floats.
export function formatNGN(kobo: number, opts?: { withDecimals?: boolean }) {
  const naira = kobo / 100;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: opts?.withDecimals ?? naira % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(naira);
}