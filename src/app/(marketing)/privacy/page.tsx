import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/marketing/privacy-policy-view";

export const metadata: Metadata = {
  title: "Privacy Policy | NDPA 2023 Compliance | Task 4 Cash Lagos",
  description:
    "Learn how Task 4 Cash complies with the Nigeria Data Protection Act (NDPA 2023) to safeguard your NIN, BVN, payments, and personal data in Lagos.",
  openGraph: {
    title: "Privacy Policy & Data Protection | Task 4 Cash Lagos",
    description:
      "NDPA 2023 compliant privacy framework, data protection standards, and user rights on Task 4 Cash.",
    url: "https://task4cash.ng/privacy",
    siteName: "Task 4 Cash",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy & Data Rights | Task 4 Cash",
    description:
      "NDPA 2025 compliant data protection and identity privacy standards for Task 4 Cash users.",
  },
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  const policySchema = {
    "@context": "https://schema.org",
    "@type": ["WebPage", "DigitalDocument"],
    name: "Task 4 Cash Privacy Policy & Data Protection Framework",
    description:
      "Privacy policy and data governance practices of Task 4 Cash in accordance with the Nigeria Data Protection Act (NDPA 2023).",
    url: "https://task4cash.ng/privacy",
    inLanguage: "en-NG",
    spatialCoverage: {
      "@type": "Place",
      name: "Nigeria",
    },
    publisher: {
      "@type": "Organization",
      name: "Task 4 Cash",
      url: "https://task4cash.ng",
      logo: "https://task4cash.ng/icon.png",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(policySchema) }}
      />
      <div className="relative min-h-dvh bg-slate-50 text-navy-950 dark:bg-navy-950 dark:text-slate-100">
        <PrivacyPolicyView />
      </div>
    </>
  );
}