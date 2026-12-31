import type { Metadata } from "next";
import { ContactView } from "@/components/marketing/contact-view";

export const metadata: Metadata = {
  title: "Contact Us | Escrow & Customer Support | Task 4 Cash",
  description:
    "Contact Task 4 Cash support, escrow arbitration, and safety desks in Lagos, Nigeria. Get assistance with task payments, verification, and dispute resolution.",
  openGraph: {
    title: "Contact Support & Escrow Desk | Task 4 Cash",
    description:
      "Official support, escrow verification, and dispute arbitration channels for Task 4 Cash across Lagos, Nigeria.",
    url: "https://task4cash.ng/contact",
    siteName: "Task 4 Cash",
    locale: "en_NG",
    type: "website",
  },
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contact Task 4 Cash Lagos",
    description:
      "Official customer support, escrow arbitration, and trust & safety desks in Lagos, Nigeria.",
    url: "https://task4cash.ng/contact",
    mainEntity: {
      "@type": "Organization",
      name: "Task 4 Cash",
      url: "https://task4cash.ng",
      logo: "https://task4cash.ng/icon.png",
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "support@task4cash.ng",
          areaServed: "NG",
          availableLanguage: ["en"],
        },
        {
          "@type": "ContactPoint",
          contactType: "escrow arbitration and disputes",
          email: "escrow@task4cash.ng",
          areaServed: "NG",
          availableLanguage: ["en"],
        },
        {
          "@type": "ContactPoint",
          contactType: "trust and safety",
          email: "safety@task4cash.ng",
          areaServed: "NG",
          availableLanguage: ["en"],
        },
      ],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="relative min-h-dvh bg-slate-50 text-navy-950 dark:bg-navy-950 dark:text-slate-100">
        {/* Subtle background ambient glows */}
        <div
          className="pointer-events-none absolute -right-40 -top-40 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/5"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl dark:bg-amber-500/5"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <ContactView />
        </div>
      </div>
    </>
  );
}