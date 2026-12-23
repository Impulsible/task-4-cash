export const metadata = { title: 'About us — Task 4 Cash' };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">About Task 4 Cash</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        Task 4 Cash is a digital marketplace connecting people who need tasks completed with
        people willing and qualified to complete them. We support everyday activities, skilled
        services, and professional work — from cleaning and errands to plumbing and website
        development.
      </p>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        We started in Lagos with a simple belief: finding reliable help should be easy, and
        earning from your skills should be accessible. Whether you need a plumber this
        afternoon or a designer next week, Task 4 Cash gives you a transparent, trustworthy
        way to connect.
      </p>
      <h2 className="mt-10 text-xl font-semibold text-[#172B3A]">What we value</h2>
      <ul className="mt-4 space-y-3 text-sm text-slate-600">
        <li><strong className="text-[#172B3A]">Trust.</strong> Verified taskers, transparent reviews, secure payments.</li>
        <li><strong className="text-[#172B3A]">Opportunity.</strong> Flexible work for students, artisans, freelancers, and professionals.</li>
        <li><strong className="text-[#172B3A]">Fairness.</strong> Clear fees, honest policies, and dispute resolution that respects both sides.</li>
      </ul>
    </div>
  );
}
