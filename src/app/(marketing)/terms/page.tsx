import { Metadata } from "next";
import { TermsOfServiceView } from "@/components/marketing/terms-of-service-view";

export const metadata: Metadata = {
  title: "Terms of Service | Task 4 Cash Lagos",
  description:
    "Review the user agreement, escrow vault rules, verification standards, platform fees, and dispute resolution policies for Task 4 Cash in Lagos, Nigeria.",
  openGraph: {
    title: "Terms of Service | Task 4 Cash Lagos",
    description:
      "Comprehensive marketplace terms, escrow protection policies, and user agreements for Customers and verified taskers.",
  },
};

export default function TermsPage() {
  const termsSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Task 4 Cash Terms of Service",
    description:
      "Official terms of service, escrow vault regulations, and user agreement of Task 4 Cash Marketplace Ltd.",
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(termsSchema) }}
      />
      <TermsOfServiceView />
    </>
  );
}
