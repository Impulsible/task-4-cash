export const metadata = { title: 'FAQs — Task 4 Cash' };

const faqs = [
  { q: 'What is Task 4 Cash?', a: 'A marketplace connecting people who need tasks done with taskers who can complete them for payment.' },
  { q: 'Is it free to join?', a: 'Yes. Creating an account is free. We charge a commission on completed transactions.' },
  { q: 'How do I pay for a task?', a: 'Once you select a tasker, you pay through our supported payment providers — cards or bank transfers.' },
  { q: 'When do taskers get paid?', a: 'Earnings become available after the task is completed and confirmed, subject to our release conditions.' },
  { q: 'How do I withdraw my earnings?', a: 'From your tasker wallet, add a verified bank account and request a payout. We process payouts to your account.' },
  { q: 'What if something goes wrong?', a: 'You can open a dispute from the booking. Both parties can submit evidence, and our team will review.' },
  { q: 'Which areas are supported?', a: 'We are launching in Lagos, Nigeria. More cities will follow as we grow.' },
  { q: 'Do I need to be verified?', a: 'Email verification is recommended for all users. Certain high-risk categories require additional qualification checks for taskers.' },
];

export default function FAQsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Frequently asked questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((item, i) => (
          <details key={i} className="rounded-xl border border-slate-200 bg-white p-4">
            <summary className="cursor-pointer text-sm font-semibold text-[#172B3A]">
              {item.q}
            </summary>
            <p className="mt-2 text-sm text-slate-600">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
