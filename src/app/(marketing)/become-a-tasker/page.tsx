import type { Metadata } from 'next';
import { BecomeATaskerView } from '@/components/marketing/become-a-tasker-view';

export const metadata: Metadata = {
  title: 'Become a Tasker | Earn with Guaranteed Escrow Payouts | TASK 4 CASH',
  description:
    'Join TASK 4 CASH as a verified tasker in Lagos. Get access to high-demand trade jobs, zero upfront bidding fees, guaranteed escrow funding, and same-day bank payouts.',
  openGraph: {
    title: 'Earn as a Verified Tasker in Lagos | TASK 4 CASH',
    description:
      'Turn your trade skills into daily income with 100% escrow protection and direct bank settlements across Lagos.',
    url: 'https://task4cash.ng/become-a-tasker',
    type: 'website',
  },
};

export default function BecomeATaskerPage() {
  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <BecomeATaskerView />
      </div>
    </div>
  );
}