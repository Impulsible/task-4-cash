// src/components/verification/nin-verification-card.tsx
"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Camera,
  Loader2,
  Building2,
  User,
  Sparkles,
  MapPin,
  Briefcase,
  Clock,
  Lock,
  BadgeCheck,
  ExternalLink,
  Wrench,
  FolderGit2,
  Hourglass,
  CreditCard,
} from "lucide-react";
import {
  submitTaskerVerificationAction,
  type VerificationState,
} from "@/actions/verification";
import { WORK_CATEGORIES } from "@/config/categories";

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
  initialLga = "Ikeja",
}: NinVerificationProps) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<VerificationState>({});
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user.avatarUrl && user.avatarUrl.trim() !== "" ? user.avatarUrl : null,
  );
  const [avatarBase64, setAvatarBase64] = useState<string>(
    user.avatarUrl || "",
  );
  const [fileError, setFileError] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFileError("Please upload a valid image file (PNG, JPG, or WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError("Please upload a picture smaller than 5MB.");
      return;
    }

    setFileError(null);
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

  return (
    <div className="space-y-6">
      {/* Sub-Nav Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-2 text-xs font-bold dark:border-slate-800">
        <Link
          href="/profile"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <User className="h-4 w-4" />
          <span>General Profile</span>
        </Link>

        <Link
          href="/profile/skills"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <Wrench className="h-4 w-4" />
          <span>Skills &amp; Specialties</span>
        </Link>

        <Link
          href="/profile/portfolio"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <FolderGit2 className="h-4 w-4" />
          <span>Portfolio Projects</span>
        </Link>

        <Link
          href="/profile/verification"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-white shadow-xs"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>NIN Verification</span>
        </Link>

        <Link
          href={`/taskers/${user.id}`}
          className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 py-2 text-slate-500 hover:text-emerald-600 dark:text-slate-400"
        >
          <span>View Public Profile</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Verified Status Banner */}
      {isVerified && !state.error && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/80 p-6 shadow-xs sm:p-8 dark:border-emerald-800/60 dark:bg-emerald-950/40">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
                <BadgeCheck className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-black text-emerald-950 sm:text-lg dark:text-emerald-200">
                  You are a Verified Tasker Pro
                </h2>
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  NIN identity check approved by administration. You are
                  eligible for direct escrow payouts and priority placement in
                  client searches.
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Verified &amp; Active
            </span>
          </div>
        </div>
      )}

      {/* Pending Approval Banner */}
      {state.success && !isVerified && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/60 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-300">
              <Hourglass className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Verification Details Submitted &amp; Pending Admin Review
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed">
                Your NIN and payout account details have been recorded. An
                administrator will review your credentials shortly.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Verification Card */}
      <div className="space-y-6 rounded-3xl border border-amber-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-amber-900/40 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/60">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
                Tasker Identity &amp; Bank Settlement Verification
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  Required
                </span>
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                Provide your headshot photo, National Identity Number (NIN), and
                Nigerian settlement bank account for automated escrow releases.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-500 dark:border-slate-800 dark:bg-slate-950">
            <Lock className="h-3.5 w-3.5 text-emerald-600" />
            <span>256-bit Encrypted</span>
          </div>
        </div>

        {fileError && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{fileError}</span>
          </div>
        )}

        {state.error && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{state.error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Headshot Upload */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <label className="block text-xs font-bold text-slate-900 dark:text-white">
              1. Clear Tasker Headshot Photo{" "}
              <span className="text-rose-500">* (Required)</span>
            </label>
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                {avatarPreview ? (
                  <Image
                    src={avatarPreview}
                    alt="Profile Preview"
                    width={64}
                    height={64}
                    unoptimized
                    className="h-16 w-16 rounded-2xl border-2 border-emerald-500 object-cover shadow-xs"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200 text-slate-400 dark:bg-slate-800">
                    <User className="h-8 w-8" />
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="avatarUpload"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <Camera className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Upload Headshot Photo</span>
                </label>
                <input
                  id="avatarUpload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <p className="text-[11px] text-slate-500">
                  Clients confirm taskers with verified headshots 4x faster.
                </p>
              </div>
            </div>
            {state.fieldErrors?.avatarUrl && (
              <p className="text-xs font-semibold text-rose-500">
                {state.fieldErrors.avatarUrl[0]}
              </p>
            )}
          </div>

          {/* National Identity Number (NIN Only) */}
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
              <span className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                <span>National Identity Number (NIN) *</span>
              </span>
              <span className="text-[10px] text-slate-400">11 Digits</span>
            </label>
            <input
              type="text"
              name="ninNumber"
              maxLength={11}
              required
              placeholder="e.g. 12345678901"
              className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Your 11-digit NIN issued by NIMC is used for government ID
              verification.
            </p>
            {state.fieldErrors?.ninNumber && (
              <p className="text-xs font-semibold text-rose-500">
                {state.fieldErrors.ninNumber[0]}
              </p>
            )}
          </div>

          {/* Trade Specialization & Lagos Location */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                <span>Primary Trade Category *</span>
              </label>
              <select
                name="tradeCategory"
                defaultValue={initialCategory}
                required
                className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Select your skill</option>
                {WORK_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <span>LGA Service Territory *</span>
              </label>
              <select
                name="lga"
                defaultValue={initialLga}
                required
                className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {LAGOS_LGAS.map((lga) => (
                  <option key={lga} value={lga}>
                    {lga}, Lagos
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <Clock className="h-3.5 w-3.5 text-emerald-600" />
                <span>Years of Experience *</span>
              </label>
              <input
                type="number"
                name="yearsExperience"
                min="1"
                max="50"
                defaultValue="3"
                required
                className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Professional Headline & Bio */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-white">
                Professional Title / Headline *
              </label>
              <input
                type="text"
                name="headline"
                required
                placeholder="e.g. Certified Solar & Inverter Technician with 5+ Years in Lekki & Ikeja"
                className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-white">
                Tasker Bio / Service Commitment *
              </label>
              <textarea
                name="bio"
                rows={2}
                required
                placeholder="Describe your promptness, specialized tools, job guarantees, and trade experience..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Bank Settlement Account */}
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <Building2 className="h-4 w-4 text-emerald-600" />
              <span>Bank Settlement Account (For Escrow Payouts)</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500">
                  Bank Name *
                </label>
                <select
                  name="bankName"
                  required
                  className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Select your bank</option>
                  {NIGERIAN_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                {state.fieldErrors?.bankName && (
                  <p className="text-xs font-semibold text-rose-500">
                    {state.fieldErrors.bankName[0]}
                  </p>
                )}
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
                  className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {state.fieldErrors?.accountNumber && (
                  <p className="text-xs font-semibold text-rose-500">
                    {state.fieldErrors.accountNumber[0]}
                  </p>
                )}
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
                  className="w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {state.fieldErrors?.accountName && (
                  <p className="text-xs font-semibold text-rose-500">
                    {state.fieldErrors.accountName[0]}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 disabled:opacity-50 sm:w-auto sm:text-sm"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting Verification...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Submit &amp; Verify Tasker Profile</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
