export interface CompletionStep {
  id: string;
  title: string;
  description: string;
  weight: number;
  isComplete: boolean;
  href: string;
}

export interface ProfileCompletionReport {
  score: number; // 0 - 100
  isFullyComplete: boolean;
  role: "tasker" | "client";
  verificationStatus: {
    isPhoneVerified: boolean;
    isPaymentVerified: boolean;
    isIdentityVerified: boolean;
    tier: "none" | "tier_1_contact" | "tier_2_payment" | "tier_3_nin";
    badgeText: string;
  };
  steps: CompletionStep[];
  nextIncompleteStep: CompletionStep | null;
}

export interface UniversalProfileData {
  // Common identity
  id?: string | null;
  name?: string | null;
  image?: string | null;
  phone?: string | null;
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  addressLine1?: string | null;

  // Role flags
  isTasker?: boolean | null;
  isCustomer?: boolean | null;
  role?: "tasker" | "client" | "customer" | "admin" | string | null;

  // Verification telemetry
  isPhoneVerified?: boolean | null;
  isPaymentVerified?: boolean | null;
  isIdentityVerified?: boolean | null;
  isVerified?: boolean | null; // legacy or tasker generic
  customerVerificationTier?: string | null;

  // Tasker-specific data
  headline?: string | null;
  hourlyRate?: number | string | null;
  skills?: string[] | unknown | null;
  portfolio?: unknown[] | unknown | null;
  yearsExperience?: number | null;

  // Client-specific data
  completedHiresCount?: number | null;
  totalSpent?: number | null;
}

/**
 * Helper to safely parse skills from raw string or jsonb
 */
function parseSkills(skills: unknown): string[] {
  if (Array.isArray(skills)) {
    return skills.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof skills === "string") {
    try {
      const parsed = JSON.parse(skills);
      if (Array.isArray(parsed)) {
        return parsed.map((s) => String(s).trim()).filter(Boolean);
      }
    } catch {
      // Fallback delimiter split
    }
    return skills.split(/[,;|]/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

/**
 * Helper to safely parse portfolio entries
 */
function parsePortfolio(portfolio: unknown): unknown[] {
  if (Array.isArray(portfolio)) return portfolio;
  if (typeof portfolio === "string") {
    try {
      const parsed = JSON.parse(portfolio);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Calculates profile completion and trust tier for TASKERS (Artisans & Professionals)
 */
export function calculateTaskerProfileCompletion(
  data: UniversalProfileData
): ProfileCompletionReport {
  const hasAvatar = Boolean(data.image && data.image.trim().length > 0);
  const hasIdentity = Boolean(
    data.name &&
      data.name.trim().length > 0 &&
      data.headline &&
      data.headline.trim().length > 0
  );
  const hasBio = Boolean(data.bio && data.bio.trim().length >= 30);
  const hasLocation = Boolean(
    data.state &&
      data.state.trim().length > 0 &&
      data.city &&
      data.city.trim().length > 0
  );
  const hasRate = Boolean(Number(data.hourlyRate) > 0);

  const skills = parseSkills(data.skills);
  const hasSkills = skills.length >= 2;

  const portfolio = parsePortfolio(data.portfolio);
  const hasPortfolio = portfolio.length >= 1;

  const hasPhoneVerified = Boolean(data.isPhoneVerified || (data.phone && data.phone.length > 9));
  const hasIdentityVerified = Boolean(data.isVerified || data.isIdentityVerified);

  const steps: CompletionStep[] = [
    {
      id: "photo",
      title: "Add Profile Photo",
      description: "Upload a clear headshot photo to build instant client trust.",
      weight: 15,
      isComplete: hasAvatar,
      href: "/profile",
    },
    {
      id: "headline",
      title: "Name & Professional Headline",
      description: "State your primary trade and specialty headline.",
      weight: 15,
      isComplete: hasIdentity,
      href: "/profile",
    },
    {
      id: "bio",
      title: "Write About / Bio (30+ characters)",
      description: "Describe your work experience and turnaround time.",
      weight: 15,
      isComplete: hasBio,
      href: "/profile",
    },
    {
      id: "location_rate",
      title: "State, City & Base Hourly Rate",
      description: "Set your active Nigerian service territory and starting rate.",
      weight: 15,
      isComplete: hasLocation && hasRate,
      href: "/profile",
    },
    {
      id: "skills",
      title: "Trade Skills & Specialties (Min 2)",
      description: "Select your verified categories and specific skill tags.",
      weight: 15,
      isComplete: hasSkills,
      href: "/profile/skills",
    },
    {
      id: "portfolio",
      title: "Past Work / Portfolio Projects",
      description: "Upload at least 1 completed job photo or proof of work.",
      weight: 15,
      isComplete: hasPortfolio,
      href: "/profile/portfolio",
    },
    {
      id: "verification",
      title: "NIN & Phone Verification",
      description: "Verify your NIN or Government ID for the Verified Tasker badge.",
      weight: 10,
      isComplete: hasIdentityVerified,
      href: "/profile/verification",
    },
  ];

  const totalScore = steps.reduce(
    (acc, step) => acc + (step.isComplete ? step.weight : 0),
    0
  );

  let tier: ProfileCompletionReport["verificationStatus"]["tier"] = "none";
  let badgeText = "Unverified Tasker";

  if (hasIdentityVerified) {
    tier = "tier_3_nin";
    badgeText = "NIN Verified Tasker";
  } else if (hasPhoneVerified) {
    tier = "tier_1_contact";
    badgeText = "Phone Verified";
  }

  return {
    score: Math.min(100, totalScore),
    isFullyComplete: totalScore === 100,
    role: "tasker",
    verificationStatus: {
      isPhoneVerified: hasPhoneVerified,
      isPaymentVerified: true, // Taskers receive payouts
      isIdentityVerified: hasIdentityVerified,
      tier,
      badgeText,
    },
    steps,
    nextIncompleteStep: steps.find((s) => !s.isComplete) || null,
  };
}

/**
 * Calculates profile completion and trust tier for CLIENTS (Customers)
 * Evaluates phone confirmation, billing location, payment method, and NIN trust.
 */
export function calculateClientProfileCompletion(
  data: UniversalProfileData
): ProfileCompletionReport {
  const hasName = Boolean(data.name && data.name.trim().length > 0);
  const hasAvatar = Boolean(data.image && data.image.trim().length > 0);
  const hasPhoneVerified = Boolean(
    data.isPhoneVerified || (data.phone && data.phone.trim().length >= 10)
  );
  const hasLocation = Boolean(
    data.state &&
      data.state.trim().length > 0 &&
      data.city &&
      data.city.trim().length > 0
  );
  const hasPaymentVerified = Boolean(
    data.isPaymentVerified || Number(data.totalSpent) > 0
  );
  const hasIdentityVerified = Boolean(data.isIdentityVerified);
  const hasBio = Boolean(data.bio && data.bio.trim().length >= 10);

  const steps: CompletionStep[] = [
    {
      id: "client_identity",
      title: "Name & Profile Photo",
      description: "Set your real name and avatar so taskers know who they are serving.",
      weight: 20,
      isComplete: hasName && hasAvatar,
      href: "/profile",
    },
    {
      id: "client_phone",
      title: "Verified Nigerian Phone Number",
      description: "Confirm your phone via OTP for urgent job notifications and safety.",
      weight: 25,
      isComplete: hasPhoneVerified,
      href: "/profile/verification",
    },
    {
      id: "client_location",
      title: "Default Location (City & State)",
      description: "Set your default neighborhood (e.g. Ikeja, Lagos) for accurate task quotes.",
      weight: 20,
      isComplete: hasLocation,
      href: "/profile",
    },
    {
      id: "client_payment",
      title: "Payment Method / Escrow Ready",
      description: "Link a 3D-Secure card or fund your first escrow booking to unlock instant bidding.",
      weight: 20,
      isComplete: hasPaymentVerified,
      href: "/wallet",
    },
    {
      id: "client_bio",
      title: "About / Job Preferences",
      description: "Provide general instructions or residential notes for visiting taskers.",
      weight: 5,
      isComplete: hasBio,
      href: "/profile",
    },
    {
      id: "client_nin",
      title: "NIN Identity Verification (Optional Tier 3)",
      description: "Verify your NIN to receive the gold 'NIN Verified Customer' badge.",
      weight: 10,
      isComplete: hasIdentityVerified,
      href: "/profile/verification",
    },
  ];

  const totalScore = steps.reduce(
    (acc, step) => acc + (step.isComplete ? step.weight : 0),
    0
  );

  let tier: ProfileCompletionReport["verificationStatus"]["tier"] = "none";
  let badgeText = "New Customer";

  if (hasIdentityVerified) {
    tier = "tier_3_nin";
    badgeText = "NIN Verified Customer";
  } else if (hasPaymentVerified) {
    tier = "tier_2_payment";
    badgeText = "Payment Verified Customer";
  } else if (hasPhoneVerified) {
    tier = "tier_1_contact";
    badgeText = "Phone Verified";
  }

  return {
    score: Math.min(100, totalScore),
    isFullyComplete: totalScore === 100,
    role: "client",
    verificationStatus: {
      isPhoneVerified: hasPhoneVerified,
      isPaymentVerified: hasPaymentVerified,
      isIdentityVerified: hasIdentityVerified,
      tier,
      badgeText,
    },
    steps,
    nextIncompleteStep: steps.find((s) => !s.isComplete) || null,
  };
}

/**
 * Universal Profile Completion Entrypoint
 * Dynamically detects role and applies the appropriate verification rules.
 */
export function calculateProfileCompletion(
  data: UniversalProfileData,
  explicitRole?: "tasker" | "client" | "customer"
): ProfileCompletionReport {
  const isTasker =
    explicitRole === "tasker" ||
    data.role === "tasker" ||
    Boolean(data.isTasker) ||
    Boolean(data.headline || Number(data.hourlyRate) > 0);

  if (isTasker) {
    return calculateTaskerProfileCompletion(data);
  }

  return calculateClientProfileCompletion(data);
}