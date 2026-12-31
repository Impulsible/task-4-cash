import type { Metadata } from "next";
import { HelpCenterView } from "@/components/marketing/help-center-view";

export const metadata: Metadata = {
  title: "Help Centre & Support Hub | Task 4 Cash Lagos",
  description:
    "Find answers on escrow vault safety, verified tasker onboarding, NIN screening, sub-5 minute settlements, and dispute resolution in Lagos.",
  openGraph: {
    title: "Help Centre & Support Hub | Task 4 Cash Lagos",
    description:
      "Comprehensive knowledge base and operational support for customers and verified taskers across Lagos, Nigeria.",
    url: "https://task4cash.ng/help",
    siteName: "Task 4 Cash",
    locale: "en_NG",
    type: "website",
  },
  alternates: {
    canonical: "/help",
  },
};

export default function HelpPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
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
            name: "Help Centre",
            item: "https://task4cash.ng/help",
          },
        ],
      },
      {
        "@type": "WebPage",
        name: "Help Centre & Knowledge Base",
        url: "https://task4cash.ng/help",
        description:
          "Official guides and FAQs for task postings, escrow payment milestones, identity verification, and dispute resolution.",
        provider: {
          "@type": "Organization",
          name: "Task 4 Cash",
          url: "https://task4cash.ng",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <div className="relative min-h-dvh bg-slate-50 text-navy-950 dark:bg-navy-950 dark:text-slate-100">
        <HelpCenterView />
      </div>
    </>
  );
}