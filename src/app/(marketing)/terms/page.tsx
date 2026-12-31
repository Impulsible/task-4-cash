import type { Metadata } from "next";
import { TermsOfServiceView } from "@/components/marketing/terms-of-service-view";

export const metadata: Metadata = {
  title: "Terms of Service & Escrow Agreement | Task 4 Cash Lagos",
  description:
    "Review the user agreement, escrow vault rules, artisan verification standards, platform fees, and dispute resolution policies for Task 4 Cash in Lagos, Nigeria.",
  keywords: [
    "Task 4 Cash terms of service",
    "Nigeria escrow agreement",
    "Lagos artisan contract terms",
    "Task4Cash dispute resolution",
    "freelance platform terms Nigeria",
    "NIN verification user agreement",
  ],
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms of Service & Escrow Agreement | Task 4 Cash Lagos",
    description:
      "Comprehensive marketplace terms, escrow protection policies, and user agreements governing Customers and verified Taskers across Lagos State.",
    url: "https://task4cash.ng/terms",
    siteName: "Task 4 Cash Nigeria",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service & User Agreement | Task 4 Cash Lagos",
    description:
      "Official marketplace rules, milestone payment protection, and dispute policies for Task 4 Cash users.",
  },
};

export default function TermsPage() {
  const termsSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "DigitalDocument",
        "@id": "https://task4cash.ng/terms#document",
        name: "Task 4 Cash Terms of Service and User Agreement",
        description:
          "Official terms of service, escrow vault regulations, and platform governance policies of Task 4 Cash Marketplace Ltd.",
        url: "https://task4cash.ng/terms",
        inLanguage: "en-NG",
        datePublished: "2024-01-01",
        dateModified: "2025-01-15",
        version: "3.2",
        about: [
          { "@type": "Thing", name: "Escrow Payment Vault Rules" },
          { "@type": "Thing", name: "Artisan Verification Standards" },
          { "@type": "Thing", name: "Dispute Mediation and Arbitration" },
        ],
        publisher: {
          "@type": "Organization",
          name: "Task 4 Cash Marketplace Ltd",
          url: "https://task4cash.ng",
          logo: {
            "@type": "ImageObject",
            url: "https://task4cash.ng/logo.png",
          },
          address: {
            "@type": "PostalAddress",
            addressLocality: "Lekki Phase 1",
            addressRegion: "Lagos State",
            addressCountry: "NG",
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://task4cash.ng",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Terms of Service",
            item: "https://task4cash.ng/terms",
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(termsSchema) }}
      />
      <TermsOfServiceView />
    </>
  );
}