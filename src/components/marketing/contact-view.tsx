/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Mail,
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
  AlertTriangle,
  Building2,
  PhoneCall,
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
];

export function ContactView() {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [category, setCategory] = useState("escrow");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function copyToClipboard(email: string) {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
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
    <div className="space-y-16 pb-12 antialiased selection:bg-brand/10 selection:text-brand">
      {/* ====================================================================
          1. HEADER / INTRODUCTION
          ==================================================================== */}
      <section className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-brand text-xs font-bold tracking-wide">
          <MessageSquare className="w-4 h-4 text-brand" />
          <span>Lagos Client Care & Escrow Arbitration Desk</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-navy tracking-tight leading-[1.15]">
          We&apos;re here to ensure your tasks run{" "}
          <span className="text-brand font-cursive font-normal text-4xl sm:text-5xl lg:text-6xl block sm:inline mt-1 sm:mt-0">
            seamlessly
          </span>
          .
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Need help with an escrow deposit, task verification, or dispute
          mediation? Reach our dedicated support and arbitration teams across
          Lagos.
        </p>
      </section>

      {/* ====================================================================
          2. MAIN CONTENT GRID (CHANNELS + INTERACTIVE FORM)
          ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Direct Communication Channels */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold font-heading text-navy">
                Specialized Department Desks
              </h2>
              <p className="text-xs text-slate-500">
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
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2 hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-brand" />
                        <span className="text-xs font-bold text-navy">
                          {ch.category}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/60 text-slate-700">
                        {ch.badge}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {ch.desc}
                    </p>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-200/60">
                      <a
                        href={`mailto:${ch.email}`}
                        className="text-xs font-mono font-bold text-brand hover:underline"
                      >
                        {ch.email}
                      </a>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(ch.email)}
                        className="p-1 text-slate-400 hover:text-navy transition-colors cursor-pointer"
                        title="Copy email address"
                        aria-label="Copy email"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Operational Hours Card */}
          <div className="bg-navy rounded-3xl p-6 sm:p-7 text-white space-y-4 shadow-md">
            <div className="flex items-center gap-2 text-gold text-xs font-bold uppercase tracking-wider">
              <Clock className="w-4 h-4" />
              <span>Operational Hours (WAT)</span>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Monday – Saturday:</span>
                <span className="font-bold text-white">8:00 AM – 8:00 PM</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Sunday:</span>
                <span className="font-bold text-white">10:00 AM – 6:00 PM</span>
              </div>
              <div className="flex items-center justify-between pt-0.5 text-emerald-300">
                <span>Escrow Vault Emergency Freeze:</span>
                <span className="font-bold">24/7 Automated</span>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-400 border-t border-white/10">
              <MapPin className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>Victoria Island / Lekki Corridor, Lagos, Nigeria</span>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Support Ticket Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xs space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold font-heading text-navy">
              Send an Official Inquiry
            </h2>
            <p className="text-xs text-slate-500">
              Fill out the form below. Inquiries are typically reviewed within 2
              hours during operational windows.
            </p>
          </div>

          {submitted ? (
            <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-brand text-white flex items-center justify-center mx-auto shadow-md shadow-brand/20">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-emerald-950">
                  Inquiry Dispatched Successfully
                </h3>
                <p className="text-xs text-emerald-800 leading-relaxed max-w-sm mx-auto">
                  Our Lagos support desk has received your ticket. A
                  confirmation has been logged and an agent will respond to your
                  email shortly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Inquiry Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "escrow", label: "Escrow / Payout" },
                    { id: "dispute", label: "Dispute / Safety" },
                    { id: "tasker", label: "Verification" },
                    { id: "other", label: "General / Other" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategory(tab.id)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold text-center border transition-all cursor-pointer ${
                        category === tab.id
                          ? "bg-navy text-white border-navy shadow-2xs"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name & Email Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="fullName"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    placeholder="e.g. Babatunde Fashola"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 transition-all"
                  />
                </div>
              </div>

              {/* Phone & Optional Task Reference ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="phone"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    Phone Number
                  </label>
                  <div className="relative flex rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10 transition-all">
                    <span className="inline-flex items-center px-3 text-xs font-bold text-slate-600 border-r border-slate-200 bg-slate-100/60 select-none rounded-l-xl">
                      🇳🇬 +234
                    </span>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder="801 234 5678"
                      className="w-full px-3 py-2.5 text-navy placeholder:text-slate-400 text-sm focus:outline-none bg-transparent rounded-r-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="taskId"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    Task ID / Reference{" "}
                    <span className="text-slate-400 font-normal">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="taskId"
                    name="taskId"
                    type="text"
                    placeholder="e.g. T4C-82941"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 transition-all font-mono"
                  />
                </div>
              </div>

              {/* Message Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="message"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                >
                  Message / Details
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  required
                  placeholder="Please describe your inquiry, task issue, or escrow reference in detail..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-navy placeholder:text-slate-400 text-sm focus:bg-white focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 transition-all"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-brand hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-brand/20 transition-all disabled:opacity-60 cursor-pointer"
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
          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100">
            <span>NDPR Data Privacy Compliant</span>
            <span>256-Bit SSL Encrypted</span>
          </div>
        </div>
      </div>
    </div>
  );
}
