import Link from 'next/link';

export const metadata = { title: 'Help centre — Task 4 Cash' };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Help centre</h1>
      <p className="mt-4 text-sm text-slate-600">
        Answers to common questions. Can't find what you need?{' '}
        <Link href="/contact" className="text-[#087F5B] hover:underline">Contact us</Link>.
      </p>

      <div className="mt-8 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-[#172B3A]">For customers</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            <li>• How do I post a task?</li>
            <li>• How do I compare applicants?</li>
            <li>• How do payments work?</li>
            <li>• What if the task isn't done correctly?</li>
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[#172B3A]">For taskers</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            <li>• How do I apply for a task?</li>
            <li>• When do I get paid?</li>
            <li>• How do payouts work?</li>
            <li>• How do I build my reputation?</li>
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[#172B3A]">More details</h2>
          <p className="mt-2 text-sm text-slate-600">
            See our <Link href="/faqs" className="text-[#087F5B] hover:underline">FAQs</Link>{' '}
            for expanded answers, or our{' '}
            <Link href="/trust-and-safety" className="text-[#087F5B] hover:underline">Trust & Safety</Link>{' '}
            page for how we keep the marketplace safe.
          </p>
        </div>
      </div>
    </div>
  );
}
