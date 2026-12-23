export const metadata = { title: 'Privacy Policy — Task 4 Cash' };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#172B3A]">Privacy Policy</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        This Privacy Policy explains how Task 4 Cash collects, uses, and protects your
        personal information. We handle personal data in line with applicable data protection
        laws, including the Nigeria Data Protection Act.
      </p>

      <h2 className="mt-8 text-lg font-semibold text-[#172B3A]">What we collect</h2>
      <p className="mt-2 text-sm text-slate-600">
        Account details (name, email, phone), profile information, verification documents
        where required, task and booking data, messages, payment references, and technical
        data such as IP address and device information.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">How we use it</h2>
      <p className="mt-2 text-sm text-slate-600">
        To operate the marketplace, verify identity, process payments and payouts, prevent
        fraud, provide support, and comply with legal obligations. We do not sell personal
        information.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Sharing</h2>
      <p className="mt-2 text-sm text-slate-600">
        We share information with payment providers, cloud and email services, and with other
        users only as needed to complete a task (for example, your public profile and the
        details of a task you accept).
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Your rights</h2>
      <p className="mt-2 text-sm text-slate-600">
        You may request access to, correction of, or deletion of your personal information.
        Contact us to make a request. We retain some records where required for legal,
        accounting, or dispute purposes.
      </p>

      <h2 className="mt-6 text-lg font-semibold text-[#172B3A]">Security</h2>
      <p className="mt-2 text-sm text-slate-600">
        We use encryption in transit, access controls, and monitoring to protect your data.
        No system is completely secure, but we work to safeguard your information and to
        respond promptly to any incident.
      </p>
    </div>
  );
}
