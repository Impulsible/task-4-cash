/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useState, useTransition } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Camera,
  Loader2,
  Building2,
  CreditCard,
  User,
  Sparkles,
  MapPin,
  Briefcase,
  Clock,
  Lock,
  BadgeCheck,
} from "lucide-react";
import {
  submitTaskerVerificationAction,
  VerificationState,
} from "@/actions/verification";

export interface NinVerificationProps {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
  };
  isVerified?: boolean;
  initialCategory?: string;
  initialLga?: string;
}

const LAGOS_LGAS = [
  "Ikeja",
  "Lekki / Eti-Osa",
  "Surulere",
  "Victoria Island",
  "Yaba / Lagos Mainland",
  "Alimosho",
  "Oshodi-Isolo",
  "Maryland / Kosofe",
  "Ikorodu",
  "Epe",
  "Ibeju-Lekki",
  "Badagry",
  "Apapa",
  "Agege",
  "Mushin",
  "Somolu",
  "Ajeromi-Ifelodun",
];

const TRADE_CATEGORIES = [
  "Plumbing & Pipefitting",
  "Electrical & Wiring",
  "AC Repair & HVAC Tech",
  "Carpentry & Woodwork",
  "Painting & POP Ceiling",
  "Generator Repair & Maintenance",
  "Cleaning & Fumigation",
  "Tiling & Masonry",
  "Home Appliance Repair",
  "Auto Mechanic & Electrical",
  "CCTV & Smart Security",
  "Solar & Inverter Installation",
];

const NIGERIAN_BANKS = [
  "Access Bank",
  "Guaranty Trust Bank (GTBank)",
  "Zenith Bank",
  "First Bank of Nigeria",
  "United Bank for Africa (UBA)",
  "Kuda Microfinance Bank",
  "OPay Digital Services",
  "Moniepoint Microfinance Bank",
  "Wema Bank / ALAT",
  "Stanbic IBTC Bank",
  "Fidelity Bank",
  "First City Monument Bank (FCMB)",
  "Union Bank",
  "Sterling Bank",
];

export function NinVerificationCard({
  user,
  isVerified = false,
  initialCategory = "",
  initialLga = "",
}: NinVerificationProps) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<VerificationState>({});
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user.avatarUrl || null
  );
  const [avatarBase64, setAvatarBase64] = useState<string>(
    user.avatarUrl || ""
  );

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Please upload a picture smaller than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setAvatarPreview(result);
      setAvatarBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("avatarUrl", avatarBase64);

    startTransition(async () => {
      const res = await submitTaskerVerificationAction({}, formData);
      setState(res);
    });
  };

  if (isVerified && !state.error) {
    return (
      <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
              <BadgeCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black font-heading text-emerald-950 dark:text-emerald-200">
                You are a Verified Lagos Artisan & Tasker
              </h2>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                NIN & BVN identity checks approved. You are eligible for direct
                payouts and top placement on customer searches.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold text-xs shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Verified & Active
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-navy-900 border border-amber-200 dark:border-amber-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-navy-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black font-heading text-navy-900 dark:text-white flex items-center gap-2">
              Compulsory Artisan Profile & Identity Verification
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 uppercase">
                Required
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Complete your verification with your headshot photo, NIN, BVN,
              trade skill, and settlement bank to start bidding and receiving
              escrow payments.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-navy-950 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-navy-800 shrink-0">
          <Lock className="w-3.5 h-3.5 text-emerald-600" />
          256-bit Bank-Grade Encryption
        </div>
      </div>

      {state.error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs font-semibold flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Artisan verification profile submitted and verified successfully!
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Photo Headshot */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200/80 dark:border-navy-800 space-y-3">
          <label className="block text-xs font-bold text-navy-900 dark:text-white">
            1. Clear Artisan Profile Photo{" "}
            <span className="text-rose-500">* (Compulsory for Trust)</span>
          </label>
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {avatarPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarPreview}
                  alt="Profile Preview"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shadow-sm"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-navy-800 flex items-center justify-center text-slate-400">
                  <User className="w-8 h-8" />
                </div>
              )}
            </div>

            <div className="space-y-1.5 flex-1">
              <label
                htmlFor="avatarUpload"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-white text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer shadow-sm"
              >
                <Camera className="w-3.5 h-3.5 text-emerald-600" />
                Upload Real Headshot Photo
              </label>
              <input
                id="avatarUpload"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              <p className="text-[11px] text-slate-500">
                Upload a clear picture of your face. Customers hire taskers with
                authentic profile photos 4x faster.
              </p>
            </div>
          </div>
          {state.fieldErrors?.avatarUrl && (
            <p className="text-rose-500 text-xs font-semibold">
              {state.fieldErrors.avatarUrl[0]}
            </p>
          )}
        </div>

        {/* Identity & Government IDs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center justify-between">
              <span>National Identity Number (NIN) *</span>
              <span className="text-[10px] text-slate-400">11 Digits</span>
            </label>
            <input
              type="text"
              name="ninNumber"
              maxLength={11}
              required
              placeholder="e.g. 12345678901"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {state.fieldErrors?.ninNumber && (
              <p className="text-rose-500 text-xs font-semibold">
                {state.fieldErrors.ninNumber[0]}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center justify-between">
              <span>Bank Verification Number (BVN) *</span>
              <span className="text-[10px] text-slate-400">11 Digits</span>
            </label>
            <input
              type="text"
              name="bvnNumber"
              maxLength={11}
              required
              placeholder="e.g. 22345678901"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {state.fieldErrors?.bvnNumber && (
              <p className="text-rose-500 text-xs font-semibold">
                {state.fieldErrors.bvnNumber[0]}
              </p>
            )}
          </div>
        </div>

        {/* Trade Specialization & Lagos Location */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5 sm:col-span-1">
            <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
              Primary Trade / Skill *
            </label>
            <select
              name="tradeCategory"
              defaultValue={initialCategory}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select your skill</option>
              {TRADE_CATEGORIES.map((trade) => (
                <option key={trade} value={trade}>
                  {trade}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-1">
            <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              Primary Lagos LGA *
            </label>
            <select
              name="lga"
              defaultValue={initialLga}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select your LGA</option>
              {LAGOS_LGAS.map((lga) => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-1">
            <label className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              Years of Experience *
            </label>
            <input
              type="number"
              name="yearsExperience"
              min="0"
              max="50"
              defaultValue="3"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Professional Title & Bio */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-navy-900 dark:text-white">
              Professional Title / Headline *
            </label>
            <input
              type="text"
              name="headline"
              required
              placeholder="e.g. Certified Inverter & Electrical Technician with 5+ Years in Lekki & Ikeja"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-navy-900 dark:text-white">
              Short Trade Bio / Services Offered *
            </label>
            <textarea
              name="bio"
              rows={2}
              required
              placeholder="Describe your expertise, past projects in Lagos, tools available, and commitment to fast service..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>
        </div>

        {/* Bank Account Payout Details */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/80 dark:border-navy-800 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-navy-900 dark:text-white">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Nigerian Bank Account Details (For Escrow Payouts)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">
                Bank Name *
              </label>
              <select
                name="bankName"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select your bank</option>
                {NIGERIAN_BANKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">
                10-Digit Account Number *
              </label>
              <input
                type="text"
                name="accountNumber"
                maxLength={10}
                required
                placeholder="0123456789"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">
                Official Account Name *
              </label>
              <input
                type="text"
                name="accountName"
                required
                placeholder="e.g. Babatunde Adeleke"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={isPending}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting Verification Details...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Submit & Verify Artisan Profile
            </>
          )}
        </button>
      </form>
    </div>
  );
}