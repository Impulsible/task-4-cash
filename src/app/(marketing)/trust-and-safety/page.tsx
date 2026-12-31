import type { Metadata } from "next";
import { TrustAndSafetyView } from "@/components/marketing/trust-and-safety-view";

export const metadata: Metadata = {
  title: "Trust & Safety Framework | Task 4 Cash Lagos",
  description:
    "Discover how Task 4 Cash protects Customers and Taskers in Lagos through 4-tier NIN verification, 100% Escrow Vault protection, and 24-48h dispute resolution.",
  keywords: [
    "Task 4 Cash trust and safety",
    "NIN verification Lagos artisans",
    "BVN identity check Nigeria",
    "marketplace escrow vault Nigeria",
    "NDPA 2023 compliant freelance platform",
    "verified artisans Lagos",
    "safe hiring Lagos Nigeria",
  ],
  alternates: {
    canonical: "/trust-and-safety",
  },
  openGraph: {
    title: "Trust & Safety Framework | Task 4 Cash Lagos",
    description:
      "Multi-tier identity screening, escrow security guarantees, on-site check-in protocols, and rapid dispute mediation for Lagos State.",
    url: "https://task4cash.ng/trust-and-safety",
    siteName: "Task 4 Cash Nigeria",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trust & Safety Framework | Task 4 Cash Lagos",
    description:
      "Government-backed identity verification, upfront escrow funding, and guaranteed safe payouts for everyday tasks in Lagos.",
  },
};

export default function TrustAndSafetyPage() {
  const safetySchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://task4cash.ng/trust-and-safety#webpage",
        name: "Task 4 Cash Trust & Safety Framework",
        description:
          "Official trust, identity verification, on-site safety protocols, and escrow protection guidelines of Task 4 Cash in Lagos, Nigeria.",
        url: "https://task4cash.ng/trust-and-safety",
        inLanguage: "en-NG",
        about: [
          { "@type": "Thing", name: "NIMC National Identity Number (NIN) Verification" },
          { "@type": "Thing", name: "Escrow Vault Payment Protection" },
          { "@type": "Thing", name: "Nigeria Data Protection Act (NDPA 2023) Compliance" },
        ],
        publisher: {
          "@type": "Organization",
          name: "Task 4 Cash Marketplace Ltd",
          url: "https://task4cash.ng",
          logo: {
            "@type": "ImageObject",
            url: "https://task4cash.ng/logo.png",
          },
          contactPoint: {
            "@type": "ContactPoint",
            email: "safety@task4cash.ng",
            contactType: "trust and safety desk",
            areaServed: "NG",
            availableLanguage: ["en"],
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
            name: "Trust & Safety",
            item: "https://task4cash.ng/trust-and-safety",
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(safetySchema) }}
      />
      <TrustAndSafetyView />
    </>
  );
}