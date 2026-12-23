import { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/marketing/privacy-policy-view";

export const metadata: Metadata = {
  title: "Privacy Policy | Task 4 Cash Lagos",
  description:
    "Learn how Task 4 Cash complies with the Nigeria Data Protection Act (NDPA 2023) to safeguard your NIN, BVN, payments, and personal data in Lagos.",
  openGraph: {
    title: "Privacy Policy | Task 4 Cash Lagos",
    description:
      "NDPA 2023 compliant privacy framework, data protection standards, and user rights on Task 4 Cash.",
  },
};

export default function PrivacyPage() {
  const policySchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Task 4 Cash Privacy Policy",
    description:
      "Privacy policy and data governance practices of Task 4 Cash in accordance with the Nigeria Data Protection Act 2023.",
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(policySchema) }}
      />
      <PrivacyPolicyView />
    </>
  );
}