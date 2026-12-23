import { Metadata } from "next";
import { FAQS_DATA } from "@/data/faqs";
import { FaqsView } from "@/components/marketing/faqs-view";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Task 4 Cash Lagos",
  description:
    "Everything you need to know about posting tasks, verified tasker vetting, escrow vault safety, and same-day payouts in Lagos, Nigeria.",
  openGraph: {
    title: "Frequently Asked Questions | Task 4 Cash Lagos",
    description:
      "Clear answers on escrow payments, identity verification, dispute protection, and tasker earnings in Lagos.",
  },
};

export default function FAQsPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS_DATA.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <FaqsView />
    </>
  );
}