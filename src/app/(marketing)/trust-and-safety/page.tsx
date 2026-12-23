export const metadata = { title: 'Trust & Safety — Task 4 Cash' };

export default function TrustAndSafetyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Trust & Safety</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        Task 4 Cash is built to make hiring and working safe for both customers and taskers.
        Here's how we approach trust.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-[#172B3A]">Verification</h2>
      <p className="mt-2 text-sm text-slate-600">
        We offer email and phone verification for all accounts. Taskers can complete identity
        verification, and high-risk categories (such as electrical work and plumbing) require
        appropriate qualifications before assignment.
      </p>

      <h2 className="mt-8 text-xl font-semibold text-[#172B3A]">Secure payments</h2>
      <p className="mt-2 text-sm text-slate-600">
        Payments are processed by licensed payment providers. Every transaction is verified
        server-side and tracked in an internal ledger. Tasker earnings are shown as pending
        until release conditions are met, then become available for payout.
      </p>

      <h2 className="mt-8 text-xl font-semibold text-[#172B3A]">Disputes</h2>
      <p className="mt-2 text-sm text-slate-600">
        If something goes wrong on a booking, either party can open a dispute. Both sides can
        submit evidence, and our team reviews the record before deciding on a resolution.
        Transaction history is preserved throughout.
      </p>

      <h2 className="mt-8 text-xl font-semibold text-[#172B3A]">Reporting</h2>
      <p className="mt-2 text-sm text-slate-600">
        You can report users, tasks, messages, or reviews directly from the platform. Reports
        are reviewed by our moderation team, and repeat abuse leads to account restrictions.
      </p>
    </div>
  );
}
