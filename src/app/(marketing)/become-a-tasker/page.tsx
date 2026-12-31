import type { Metadata } from "next";
import { BecomeATaskerView } from "@/components/marketing/become-a-tasker-view";

export const metadata: Metadata = {
  title: "Become a Tasker | Earn with Guaranteed Escrow Payouts | TASK 4 CASH",
  description:
    "Join TASK 4 CASH as a verified tasker in Lagos. Get access to high-demand trade jobs, zero upfront bidding fees, guaranteed escrow funding, and same-day bank payouts.",
  alternates: { canonical: "/become-a-tasker" },
  robots: { index: true, follow: true },
  keywords: [
    "tasker jobs lagos",
    "artisan jobs nigeria",
    "handyman work lagos",
    "freelance technician nigeria",
    "escrow trade payouts lagos",
    "task 4 cash artisan registration",
  ],
  openGraph: {
    title: "Earn as a Verified Tasker in Lagos | TASK 4 CASH",
    description:
      "Turn your trade skills into daily income with 100% escrow protection and direct bank settlements across Lagos.",
    url: "https://task4cash.ng/become-a-tasker",
    type: "website",
    siteName: "TASK 4 CASH Nigeria",
  },
  twitter: {
    card: "summary_large_image",
    title: "Earn as a Verified Tasker in Lagos | TASK 4 CASH",
    description:
      "Turn your trade skills into daily income with 100% escrow protection and direct bank settlements across Lagos.",
  },
};

export default function BecomeATaskerPage() {
  return (
    <div className="min-h-dvh bg-cream antialiased selection:bg-brand/10 selection:text-brand">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-16">
        <BecomeATaskerView />
      </div>
    </div>
  );
}