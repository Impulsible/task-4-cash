export const metadata = { title: 'Contact — Task 4 Cash' };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Contact us</h1>
      <p className="mt-4 text-sm text-slate-600">
        We're here to help. Reach out for support, partnerships, or feedback.
      </p>
      <div className="mt-8 space-y-4 rounded-xl border border-slate-200 bg-white p-6 text-sm">
        <div>
          <p className="font-semibold text-[#172B3A]">Support</p>
          <p className="text-slate-600">support@task4cash.com</p>
        </div>
        <div>
          <p className="font-semibold text-[#172B3A]">Partnerships</p>
          <p className="text-slate-600">partners@task4cash.com</p>
        </div>
        <div>
          <p className="font-semibold text-[#172B3A]">Trust & Safety</p>
          <p className="text-slate-600">safety@task4cash.com</p>
        </div>
        <div>
          <p className="font-semibold text-[#172B3A]">Office</p>
          <p className="text-slate-600">Lagos, Nigeria</p>
        </div>
      </div>
    </div>
  );
}
