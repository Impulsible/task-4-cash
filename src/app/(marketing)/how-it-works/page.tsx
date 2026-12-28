import type { Metadata } from "next";
import { HowItWorksView } from "@/components/marketing/how-it-works-view";

export const metadata: Metadata = {
  title: "How It Works | Escrow-Protected Marketplace | TASK 4 CASH",
  description:
    "Learn how TASK 4 CASH connects Lagos residents with verified taskers using bank-grade escrow protection, NIN/BVN verification, and same-day bank payouts.",
  keywords: [
    "how task4cash works",
    "escrow marketplace Nigeria",
    "hire tasker Lagos",
    "verified taskers Lagos",
    "Paystack escrow",
  ],
  openGraph: {
    title: "How It Works | TASK 4 CASH",
    description:
      "Post a task. Get it done. Guaranteed escrow payouts across Lagos, Nigeria.",
    url: "https://task4cash.ng/how-it-works",
    siteName: "Task 4 Cash",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "How TASK 4 CASH Works",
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
  name: "How to hire a verified tasker on TASK 4 CASH",
  description:
    "Post a task, compare quotes from verified Lagos taskers, fund escrow, and release payment on approval.",
  step: [
    {
      "@type": "HowToStep",
      name: "Post your task",
      text: "Describe the job, set budget and location in Lagos.",
    },
    {
      "@type": "HowToStep",
      name: "Compare verified quotes",
      text: "Review profiles, ratings and chat with taskers.",
    },
    {
      "@type": "HowToStep",
      name: "Fund secure escrow",
      text: "Payment is locked safely via Paystack/Flutterwave.",
    },
    {
      "@type": "HowToStep",
      name: "Approve and release",
      text: "Inspect the work and release payment to the tasker.",
    },
  ],
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HowItWorksView />
    </div>
  );
}
