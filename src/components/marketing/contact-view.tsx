"use client";

import * as React from "react";
import {
  ShieldCheck,
  Lock,
  Clock,
  MapPin,
  CheckCircle2,
  Send,
  Loader2,
  Copy,
  Check,
  HelpCircle,
  Building2,
  MessageSquare,
} from "lucide-react";

const CONTACT_CHANNELS = [
  {
    category: "Escrow & Payout Support",
    email: "escrow@task4cash.ng",
    desc: "Deposit holds, bank transfer verification, payout queries, and NIBSS settlements.",
    badge: "Finance Desk",
    icon: Lock,
  },
  {
    category: "Trust, Safety & Disputes",
    email: "safety@task4cash.ng",
    desc: "Task dispute mediation, NIN/BVN verification appeals, and incident reporting.",
    badge: "Arbitration Team",
    icon: ShieldCheck,
  },
  {
    category: "General Client Care",
    email: "support@task4cash.ng",
    desc: "Account management, task posting guidance, and general platform inquiries.",
    badge: "Support Desk",
    icon: HelpCircle,
  },
  {
    category: "Partnerships & Corporate",
    email: "partners@task4cash.ng",
    desc: "Real estate facility management, corporate service hiring, and enterprise accounts.",
    badge: "Enterprise",
    icon: Building2,
  },
] as const;

export function ContactView() {
  const [copiedEmail, setCopiedEmail] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<string>("escrow");
  const [loading, setLoading] = React.useState<boolean>(false);
  const [submitted, setSubmitted] = React.useState<boolean>(false);

  function copyToClipboard(email: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      setTimeout(() => setCopiedEmail(null), 2000);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    // Simulate reliable dispatch
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setLoading(false);
    setSubmitted(true);
  }

  return (
    <div className="space-y-12 sm:space-y-16 pb-12 antialiased text-slate-900 dark:text-slate-100">
      {/* 1. Header / Introduction */}
      <section className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800/40 dark:text-emerald-300 text-xs font-bold tracking-wide">
          <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Lagos Client Care &amp; Escrow Arbitration Desk</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-slate-900 dark:text-white">
          We&apos;re here to ensure your tasks run{" "}
          <span className="text-emerald-600 dark:text-emerald-400">
            seamlessly
          </span>
          .
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
          Need help with an escrow deposit, task verification, or dispute
          mediation? Reach our dedicated support and arbitration teams across
          Lagos.
        </p>
      </section>

      {/* 2. Main Content Grid (Channels + Interactive Form) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Direct Communication Channels */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-navy-800 shadow-xs space-y-6">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Specialized Department Desks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Contact the right department directly for faster resolution:
              </p>
            </div>

            <div className="space-y-3">
              {CONTACT_CHANNELS.map((ch) => {
                const Icon = ch.icon;
                const isCopied = copiedEmail === ch.email;
                return (
                  <div
                    key={ch.email}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800 space-y-2 hover:border-slate-300 dark:hover:border-navy-700 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {ch.category}
                        </span>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-navy-800 text-slate-700 dark:text-slate-300 shrink-0">
                        {ch.badge}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {ch.desc}
                    </p>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-200/60 dark:border-navy-800">
                      <a
                        href={`mailto:${ch.email}`}
                        className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        {ch.email}
                      </a>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(ch.email)}
                        className="min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
                        title={`Copy ${ch.email}`}
                        aria-label={`Copy ${ch.email} to clipboard`}
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Operational Hours Card */}
          <div className="bg-slate-900 dark:bg-navy-900 rounded-3xl p-6 sm:p-7 text-white space-y-4 shadow-md border border-slate-800 dark:border-navy-800">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Clock className="w-4 h-4" />
              <span>Operational Hours (WAT)</span>
            </div>

            <dl className="space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <dt>Monday – Saturday:</dt>
                <dd className="font-bold text-white">8:00 AM – 8:00 PM</dd>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <dt>Sunday:</dt>
                <dd className="font-bold text-white">10:00 AM – 6:00 PM</dd>
              </div>
              <div className="flex items-center justify-between pt-1 text-emerald-300">
                <dt>Escrow Emergency Freeze:</dt>
                <dd className="font-bold">24/7 Automated</dd>
              </div>
            </dl>

            <div className="pt-2 flex items-center gap-2 text-xs text-slate-400 border-t border-white/10">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Victoria Island / Lekki Corridor, Lagos, Nigeria</span>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Support Ticket Form */}
        <div className="lg:col-span-7 bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-navy-800 shadow-xs space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Send an Official Inquiry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fill out the form below. Inquiries are typically reviewed within 2
              hours during operational windows.
            </p>
          </div>

          {submitted ? (
            <div className="p-8 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-950/20">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-200">
                  Inquiry Dispatched Successfully
                </h3>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed max-w-sm mx-auto">
                  Our Lagos support desk has received your ticket. A
                  confirmation has been logged and an agent will respond to your
                  email shortly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="min-h-11 px-5 py-2.5 rounded-xl bg-white dark:bg-navy-800 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-navy-700 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category Selector */}
              <fieldset className="space-y-1.5">
                <legend className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Inquiry Category
                </legend>
                <div
                  role="group"
                  aria-label="Inquiry category"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                >
                  {[
                    { id: "escrow", label: "Escrow / Payout" },
                    { id: "dispute", label: "Dispute / Safety" },
                    { id: "tasker", label: "Verification" },
                    { id: "other", label: "General / Other" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={category === tab.id}
                      onClick={() => setCategory(tab.id)}
                      className={`min-h-11 py-2 px-3 rounded-xl text-xs font-bold text-center border transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        category === tab.id
                          ? "bg-slate-900 text-white border-slate-900 shadow-2xs dark:bg-emerald-600 dark:border-emerald-600"
                          : "bg-slate-50 dark:bg-navy-950/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700 hover:bg-slate-100 dark:hover:bg-navy-800"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              {/* Name & Email Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="fullName"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                  >
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    placeholder="e.g. Babatunde Fashola"
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs sm:text-sm focus:bg-white dark:focus:bg-navy-900 focus-visible:outline-hidden focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                  >
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="name@example.com"
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs sm:text-sm focus:bg-white dark:focus:bg-navy-900 focus-visible:outline-hidden focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              {/* Phone & Optional Task Reference ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="phone"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                  >
                    Phone Number
                  </label>
                  <div className="min-h-11 relative flex rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-950/60 focus-within:bg-white dark:focus-within:bg-navy-900 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
                    <span className="inline-flex items-center px-3 text-xs font-bold text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-navy-700 bg-slate-100/60 dark:bg-navy-800/60 select-none rounded-l-xl">
                      🇳🇬 +234
                    </span>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder="801 234 5678"
                      className="w-full px-3 py-2.5 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs sm:text-sm focus:outline-hidden bg-transparent rounded-r-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="taskId"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                  >
                    Task Reference{" "}
                    <span className="text-slate-400 font-normal">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="taskId"
                    name="taskId"
                    type="text"
                    placeholder="e.g. T4C-82941"
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs sm:text-sm focus:bg-white dark:focus:bg-navy-900 focus-visible:outline-hidden focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all font-mono"
                  />
                </div>
              </div>

              {/* Message Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="message"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
                >
                  Message / Details
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  required
                  placeholder="Please describe your inquiry, task issue, or escrow reference in detail..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/50 dark:bg-navy-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs sm:text-sm focus:bg-white dark:focus:bg-navy-900 focus-visible:outline-hidden focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/20 transition-all resize-y min-h-28"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-950/20 transition-all disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transmitting inquiry...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Dispatch to Support Desk</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Privacy Note */}
          <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-navy-800">
            <span>NDPA Data Privacy Compliant</span>
            <span>256-Bit SSL Encrypted</span>
          </div>
        </div>
      </div>
    </div>
  );
}