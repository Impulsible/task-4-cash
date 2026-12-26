export interface LocationData {
  locationType?: string | null;
  location_type?: string | null;
  lga?: string | null;
  city?: string | null;
  state?: string | null;
  location?: string | null;
}

/**
 * Formats task locations strictly to LGA and State (or Remote).
 * Physical street addresses and house numbers are strictly excluded.
 */
export function formatTaskLocation(data?: LocationData | null): string {
  if (!data) return "Nigeria";

  // 1. Check for remote/online tasks
  const locType = (data.locationType || data.location_type || "").toLowerCase().trim();
  const rawLocation = (data.location || "").toLowerCase().trim();

  if (
    locType === "remote" ||
    locType === "online" ||
    rawLocation === "remote" ||
    rawLocation === "online" ||
    rawLocation === "remote / online"
  ) {
    return "Remote / Online";
  }

  const lga = (data.lga || "").trim();
  const state = (data.state || "").trim();
  const city = (data.city || "").trim();

  // Helper to format Nigerian states properly
  const formatState = (st: string): string => {
    if (!st) return "";
    const lower = st.toLowerCase();
    if (lower.includes("state") || lower.includes("fct") || lower.includes("abuja")) {
      return st;
    }
    return `${st} State`;
  };

  const stateFormatted = formatState(state);

  // 2. Ideal output: "LGA, State State" (e.g., "Surulere, Lagos State")
  if (lga && stateFormatted) {
    if (lga.toLowerCase() === state.toLowerCase()) {
      return stateFormatted;
    }
    return `${lga}, ${stateFormatted}`;
  }

  // 3. Fallback to City + State
  if (city && stateFormatted && city.toLowerCase() !== state.toLowerCase()) {
    return `${city}, ${stateFormatted}`;
  }

  // 4. Single field fallbacks
  if (lga) return `${lga}, Nigeria`;
  if (stateFormatted) return `${stateFormatted}, Nigeria`;

  // 5. If data.location is already an LGA + State string
  if (data.location && !data.location.toLowerCase().includes("remote")) {
    return data.location.trim();
  }

  return "Nigeria";
}