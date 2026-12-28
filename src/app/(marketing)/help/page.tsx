import { Metadata } from "next";
import { HelpCenterView } from "@/components/marketing/help-center-view";

export const metadata: Metadata = {
  title: "Help Centre & Support Hub | Task 4 Cash Lagos",
  description:
    "Find answers on escrow vault safety, verified tasker onboarding, NIN/BVN screening, sub-5 minute settlements, and dispute resolution in Lagos.",
  openGraph: {
    title: "Help Centre & Support Hub | Task 4 Cash Lagos",
    description:
      "Comprehensive knowledge base and operational support for Customers and verified taskers in Lagos, Nigeria.",
  },
};

export default function HelpPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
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
        name: "Help Centre",
        item: "https://task4cash.ng/help",
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <HelpCenterView />
    </>
  );
}
