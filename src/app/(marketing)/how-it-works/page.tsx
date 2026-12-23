export const metadata = { title: 'How it works — Task 4 Cash' };

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">How Task 4 Cash works</h1>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-[#172B3A]">For customers</h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-600">
            <li><strong className="text-[#172B3A]">1.</strong> Create a task with a clear description, budget, and location.</li>
            <li><strong className="text-[#172B3A]">2.</strong> Review applications and compare taskers' profiles and offers.</li>
            <li><strong className="text-[#172B3A]">3.</strong> Select a tasker and confirm the booking.</li>
            <li><strong className="text-[#172B3A]">4.</strong> Pay securely through our payment providers.</li>
            <li><strong className="text-[#172B3A]">5.</strong> Track progress, confirm completion, and leave a review.</li>
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-[#172B3A]">For taskers</h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-600">
            <li><strong className="text-[#172B3A]">1.</strong> Create your profile with skills, services, and verification.</li>
            <li><strong className="text-[#172B3A]">2.</strong> Browse open tasks and apply with a proposed price.</li>
            <li><strong className="text-[#172B3A]">3.</strong> Get accepted, confirm the booking, and do the work.</li>
            <li><strong className="text-[#172B3A]">4.</strong> Submit completion evidence for the customer's confirmation.</li>
            <li><strong className="text-[#172B3A]">5.</strong> Track your earnings and request a payout to your bank.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
