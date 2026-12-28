import type { Metadata } from "next";
import { ContactView } from "@/components/marketing/contact-view";

export const metadata: Metadata = {
  title: "Contact Us | Escrow & Customer Support | TASK 4 CASH",
  description:
    "Contact TASK 4 CASH support, escrow arbitration, and safety desks in Lagos, Nigeria. Get assistance with task payments, verification, and dispute resolution.",
  openGraph: {
    title: "Contact Support & Escrow Desk | TASK 4 CASH",
    description:
      "Official support, escrow verification, and dispute arbitration channels for TASK 4 CASH in Lagos, Nigeria.",
    url: "https://task4cash.ng/contact",
    type: "website",
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <ContactView />
      </div>
    </div>
  );
}
