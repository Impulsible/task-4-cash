export const metadata = { title: 'Terms of Service — Task 4 Cash' };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Terms of Service</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        These Terms govern your use of Task 4 Cash. By creating an account or using the
        platform, you agree to these Terms. Please read them carefully.
      </p>

      <h2 className="mt-8 text-lg font-semibold text-[#172B3A]">Using the platform</h2>
      <p className="mt-2 text-sm text-slate-600">
        You must provide accurate information when creating an account, use the platform
        lawfully, and respect other users. You may not misuse the service, attempt to access
        other accounts, or list prohibited services.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Payments and fees</h2>
      <p className="mt-2 text-sm text-slate-600">
        Customers pay through supported payment providers. Task 4 Cash charges a commission
        on completed transactions, disclosed before payment. Earnings are released to taskers
        according to our release conditions and payout schedule.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Tasker responsibilities</h2>
      <p className="mt-2 text-sm text-slate-600">
        Taskers must perform tasks with reasonable skill and care, follow agreed scope, and
        comply with any qualification requirements for high-risk categories. Misrepresentation
        of skills or qualifications may result in account restrictions.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Cancellations and disputes</h2>
      <p className="mt-2 text-sm text-slate-600">
        Cancellation and refund rules are described in our policies. Disputes should be
        raised through the platform so we can review the evidence and reach a fair resolution.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Changes</h2>
      <p className="mt-2 text-sm text-slate-600">
        We may update these Terms as the platform evolves. Material changes will be
        communicated, and continued use of the platform indicates acceptance.
      </p>
    </div>
  );
}
