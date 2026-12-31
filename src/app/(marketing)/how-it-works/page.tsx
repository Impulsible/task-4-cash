import type { Metadata } from "next";
import { HowItWorksView } from "@/components/marketing/how-it-works-view";

export const metadata: Metadata = {
  title: "How It Works | Escrow-Protected Marketplace | Task 4 Cash",
  description:
    "Learn how Task 4 Cash connects Lagos residents with verified taskers using bank-grade escrow protection, NIN/BVN verification, and same-day bank payouts.",
  keywords: [
    "how task4cash works",
    "escrow marketplace Nigeria",
    "hire tasker Lagos",
    "verified taskers Lagos",
    "Paystack escrow Nigeria",
    "safe artisan hiring Lagos",
  ],
  openGraph: {
    title: "How It Works | Escrow-Protected Marketplace | Task 4 Cash",
    description:
      "Post a task. Get it done. Guaranteed escrow payouts across Lekki, Ikeja, Yaba, VI, and all Lagos districts.",
    url: "https://task4cash.ng/how-it-works",
    siteName: "Task 4 Cash",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "How Task 4 Cash Works in Lagos",
    description:
      "Post a task in 2 minutes. Compare verified quotes. Pay only when you approve.",
  },
  alternates: {
    canonical: "/how-it-works",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to hire a verified tasker on Task 4 Cash",
  description:
    "Post a task, compare quotes from verified Lagos taskers, fund escrow, and release payment on approval.",
  totalTime: "PT10M",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Post your task",
      text: "Describe the job requirements, set your proposed budget in Naira, and choose your location across Lagos.",
      url: "https://task4cash.ng/how-it-works#step-1",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Compare verified quotes",
      text: "Review background-checked profiles, past Lagos reviews, and chat directly with verified taskers.",
      url: "https://task4cash.ng/how-it-works#step-2",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Fund secure escrow",
      text: "Lock your payment safely in our milestone escrow vault via debit card or direct Nigerian bank transfer.",
      url: "https://task4cash.ng/how-it-works#step-3",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Inspect & release payment",
      text: "Inspect the completed work and release the funds directly to the tasker's verified Nigerian bank account.",
      url: "https://task4cash.ng/how-it-works#step-4",
    },
  ],
};

export default function HowItWorksPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="relative min-h-dvh bg-slate-50 text-navy-950 dark:bg-navy-950 dark:text-slate-100">
        <HowItWorksView />
      </div>
    </>
  );
}