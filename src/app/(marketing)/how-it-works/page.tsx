import type { Metadata } from 'next';
import { HowItWorksView } from '@/components/marketing/how-it-works-view';

export const metadata: Metadata = {
  title: 'How It Works | Escrow-Protected Marketplace | TASK 4 CASH',
  description:
    'Learn how TASK 4 CASH connects Lagos residents with verified taskers using bank-grade escrow protection, identity verification, and same-day bank payouts.',
  openGraph: {
    title: 'How It Works | TASK 4 CASH',
    description:
      'Post a task. Get it done. Guaranteed escrow payouts across Lagos, Nigeria.',
    url: 'https://task4cash.ng/how-it-works',
    type: 'website',
  },
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <HowItWorksView />
      </div>
    </div>
  );
}