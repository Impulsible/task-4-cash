// src/lib/profile-completion.ts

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
  steps: CompletionStep[];
  nextIncompleteStep: CompletionStep | null;
}

export function calculateProfileCompletion(data: {
  image?: string | null;
  name?: string | null;
  headline?: string | null;
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  hourlyRate?: number | string | null;
  skills?: string[] | unknown | null;
  portfolio?: unknown[] | unknown | null;
  isVerified?: boolean | null;
  phone?: string | null;
}): ProfileCompletionReport {
  const hasAvatar = Boolean(data.image && data.image.trim().length > 0);
  const hasIdentity = Boolean(
    data.name &&
      data.name.trim().length > 0 &&
      data.headline &&
      data.headline.trim().length > 0,
  );
  const hasBio = Boolean(data.bio && data.bio.trim().length >= 30);
  const hasLocation = Boolean(
    data.state &&
      data.state.trim().length > 0 &&
      data.city &&
      data.city.trim().length > 0,
  );
  const hasRate = Boolean(Number(data.hourlyRate) > 0);

  const parsedSkills = Array.isArray(data.skills)
    ? data.skills
    : typeof data.skills === "string"
      ? data.skills.split(",").filter((s) => s.trim().length > 0)
      : [];
  const hasSkills = parsedSkills.length >= 2;

  const parsedPortfolio = Array.isArray(data.portfolio) ? data.portfolio : [];
  const hasPortfolio = parsedPortfolio.length >= 1;

  const hasVerification = Boolean(data.isVerified);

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
      description: "Describe your work experience and standard turnaround time.",
      weight: 15,
      isComplete: hasBio,
      href: "/profile",
    },
    {
      id: "location_rate",
      title: "State, City & Base Hourly Rate",
      description: "Set your active service territory and starting rate.",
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
      description: "Upload at least 1 completed job photo or proof.",
      weight: 15,
      isComplete: hasPortfolio,
      href: "/profile/portfolio",
    },
    {
      id: "verification",
      title: "ID & Phone Verification",
      description: "Verify your NIN or Government ID for the Verified Tasker badge.",
      weight: 10,
      isComplete: hasVerification,
      href: "/profile/verification",
    },
  ];

  const totalScore = steps.reduce(
    (acc, step) => acc + (step.isComplete ? step.weight : 0),
    0,
  );

  const nextIncompleteStep = steps.find((step) => !step.isComplete) || null;

  return {
    score: Math.min(100, totalScore),
    isFullyComplete: totalScore === 100,
    steps,
    nextIncompleteStep,
  };
}