import Link from 'next/link';

export const metadata = { title: 'Become a tasker — Task 4 Cash' };

export default function BecomeATaskerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Earn on Task 4 Cash</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        Turn your skills into income. Whether you're an artisan, student, freelancer, or
        part-time worker, Task 4 Cash lets you find tasks in Lagos that match your abilities
        and get paid securely.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-[#172B3A]">Why task on Task 4 Cash</h2>
      <ul className="mt-4 space-y-3 text-sm text-slate-600">
        <li><strong className="text-[#172B3A]">Flexible work.</strong> Choose tasks that fit your skills and schedule.</li>
        <li><strong className="text-[#172B3A]">Transparent earnings.</strong> See exactly what you'll earn before you accept.</li>
        <li><strong className="text-[#172B3A]">Secure payouts.</strong> Request withdrawals to your verified bank account.</li>
        <li><strong className="text-[#172B3A]">Build your reputation.</strong> Reviews and completed tasks help you win more work.</li>
      </ul>

      <div className="mt-10">
        <Link
          href="/register"
          className="inline-block rounded-lg bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#066347]"
        >
          Create your account
        </Link>
      </div>
    </div>
  );
}
