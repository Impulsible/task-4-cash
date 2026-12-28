import { Metadata } from "next";
import { TrustAndSafetyView } from "@/components/marketing/trust-and-safety-view";

export const metadata: Metadata = {
  title: "Trust & Safety Framework | Task 4 Cash Lagos",
  description:
    "Discover how Task 4 Cash protects Customers and taskers in Lagos through 4-tier NIN/BVN verification, 100% Escrow Vault protection, and 24-48h dispute resolution.",
  openGraph: {
    title: "Trust & Safety Framework | Task 4 Cash Lagos",
    description:
      "Multi-tier identity screening, escrow security guarantees, on-site check-in protocols, and dispute resolution for Lagos, Nigeria.",
  },
};

export default function TrustAndSafetyPage() {
  const safetySchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Task 4 Cash Trust & Safety Framework",
    description:
      "Trust, identity verification, and escrow protection protocols of Task 4 Cash in Lagos, Nigeria.",
    publisher: {
      "@type": "Organization",
      name: "Task 4 Cash",
      url: "https://task4cash.ng",
      logo: "https://task4cash.ng/logo.png",
    },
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
