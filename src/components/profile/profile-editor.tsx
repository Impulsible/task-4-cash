"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  User,
  Briefcase,
  Loader2,
  UploadCloud,
  ChevronDown,
  Wrench,
  FolderGit2,
  ExternalLink,
} from "lucide-react";
import {
  updateProfilePhotoAction,
  updateProfileDetailsAction,
} from "@/actions/profile.actions";
import { WORK_CATEGORIES } from "@/config/categories";

export interface ProfileEditorProps {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    phoneNumber?: string | null;
    phone?: string | null;
  };
  profile: {
    bio: string | null;
    city?: string | null;
    state?: string | null;
    location?: string | null;
    avatarUrl?: string | null;
  } | null;
  taskerProfile: {
    headline: string | null;
    hourlyRate?: number | string | null;
    yearsExperience?: number | null;
    categories?: string[] | null;
    isVerified: boolean | null;
  } | null;
  isNinVerified?: boolean;
}

const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Ogun",
  "Enugu",
  "Delta",
  "Edo",
  "Kaduna",
  "Kano",
  "Anambra",
  "Akwa Ibom",
  "Imo",
  "Plateau",
  "Ondo",
  "Kwara",
];

export function ProfileEditor({
  user,
  profile,
  taskerProfile,
  isNinVerified = false,
}: ProfileEditorProps) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(
    user.image || profile?.avatarUrl || null,
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = React.useState(false);
  const [isSavingDetails, setIsSavingDetails] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const userInitial = user.name ? user.name.charAt(0).toUpperCase() : "T";

  // Handle Photo File Selection & Immediate Upload
  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatusMessage({
        type: "error",
        text: "Please select a valid image file (PNG, JPG, JPEG, WEBP).",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setStatusMessage({
        type: "error",
        text: "Image size exceeds 5MB. Please choose a smaller photo.",
      });
      return;
    }

    try {
      setIsUploadingPhoto(true);
      setStatusMessage(null);

      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        setAvatarPreview(base64);

        const res = await updateProfilePhotoAction(base64);
        if (res.success) {
          setStatusMessage({
            type: "success",
            text: "Profile photo updated and published!",
          });
          router.refresh();
        } else {
          setStatusMessage({
            type: "error",
            text: res.error || "Failed to save photo.",
          });
        }
        setIsUploadingPhoto(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingPhoto(false);
      setStatusMessage({
        type: "error",
        text: "Failed to read image file.",
      });
    }
  }

  // Handle Form Submission
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSavingDetails(true);
    setStatusMessage(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateProfileDetailsAction(formData);

    if (res.success) {
      setStatusMessage({
        type: "success",
        text: "Profile updated! Changes are live on your public profile.",
      });
      router.refresh();
    } else {
      setStatusMessage({
        type: "error",
        text: res.error || "Failed to update profile.",
      });
    }
    setIsSavingDetails(false);
  }

  const initialCity = profile?.city || "";
  const initialState = profile?.state || "Lagos";
  const initialPhone = user.phoneNumber || user.phone || "";
  const initialRate = taskerProfile?.hourlyRate
    ? String(taskerProfile.hourlyRate)
    : "";
  const initialExp = taskerProfile?.yearsExperience
    ? String(taskerProfile.yearsExperience)
    : "2";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-12">
      {/* SECTION TABS FOR ONBOARDING NAVIGATION */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-2 text-xs font-bold dark:border-slate-800">
        <Link
          href="/profile"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-white shadow-xs"
        >
          <User className="h-4 w-4" />
          <span>General Profile</span>
        </Link>

        <Link
          href="/profile/skills"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <Wrench className="h-4 w-4" />
          <span>Skills &amp; Specialties</span>
        </Link>

        <Link
          href="/profile/portfolio"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <FolderGit2 className="h-4 w-4" />
          <span>Portfolio Projects</span>
        </Link>

        <Link
          href="/profile/verification"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Identity Verification</span>
        </Link>

        <Link
          href={`/taskers/${user.id}`}
          className="ml-auto inline-flex min-h-11 items-center gap-1.5 px-3 py-2 text-slate-500 hover:text-emerald-600 dark:text-slate-400"
        >
          <span>View Public Profile</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* STATUS NOTIFICATION BANNER */}
      {statusMessage && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-2xl p-4 text-xs font-bold shadow-xs transition-all sm:items-center sm:text-sm ${
            statusMessage.type === "success"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/70 dark:text-emerald-200"
              : "border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/70 dark:text-rose-200"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          )}
          <span className="flex-1 leading-relaxed">{statusMessage.text}</span>
        </div>
      )}

      {/* 1. PROFILE PHOTO UPLOAD CARD */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6 lg:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6 lg:gap-8">
          {/* Avatar with Upload Trigger */}
          <div className="group relative shrink-0">
            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 border-slate-100 bg-slate-900 text-3xl font-black text-white shadow-md ring-4 ring-emerald-500/20 sm:h-28 sm:w-28 sm:rounded-3xl sm:text-4xl lg:h-32 lg:w-32 dark:border-slate-800">
              {avatarPreview ? (
                <Image
                  src={avatarPreview}
                  alt={user.name || "Tasker Avatar"}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 96px, 128px"
                  priority
                />
              ) : (
                <span>{userInitial}</span>
              )}

              {isUploadingPhoto && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-950/75 p-2 text-white backdrop-blur-xs">
                  <Loader2 className="h-6 w-6 animate-spin text-emerald-400 sm:h-7 sm:w-7" />
                  <span className="text-[10px] font-bold tracking-tight">
                    Uploading...
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              title="Upload New Photo"
              className="absolute -bottom-1.5 -right-1.5 cursor-pointer rounded-xl bg-emerald-600 p-2 text-white shadow-md ring-4 ring-white transition-transform active:scale-90 disabled:opacity-50 sm:rounded-2xl sm:p-2.5 dark:ring-slate-900"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/jpg, image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          {/* User Headline & Verification Badges */}
          <div className="min-w-0 flex-1 space-y-2.5 text-center sm:space-y-3 sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="truncate text-lg font-black tracking-tight text-slate-900 sm:text-xl lg:text-2xl dark:text-white">
                {user.name || "Your Tasker Profile"}
              </h2>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {isNinVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/80 dark:text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>NIN Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/80 dark:text-amber-300">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    <span>ID Pending</span>
                  </span>
                )}
              </div>
            </div>

            <p className="max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
              A clear, professional photo builds trust with Clients and
              increases proposal acceptance rates.
            </p>

            <div className="flex flex-col items-center justify-center gap-2.5 pt-1 sm:flex-row sm:justify-start sm:gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800 active:scale-98 sm:w-auto dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
              >
                <UploadCloud className="h-4 w-4 shrink-0" />
                <span>
                  {avatarPreview ? "Change Photo" : "Upload Profile Photo"}
                </span>
              </button>
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                JPG, PNG or WEBP (Max 5MB)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. PROFILE DETAILS FORM */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal & Contact Information */}
        <div className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6 lg:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 sm:pb-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-black tracking-tight text-slate-900 sm:text-base lg:text-lg dark:text-white">
              <User className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5 dark:text-emerald-400" />
              <span>Personal &amp; Contact Details</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Used for job notifications and escrow milestone communication.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="name"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                name="name"
                defaultValue={user.name || ""}
                required
                placeholder="e.g. Samuel Okon"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
              />
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Email Address (Registered)
              </label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  value={user.email || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 py-3 pr-10 pl-4 text-base font-semibold text-slate-500 select-none sm:text-xs dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
                />
                <Mail className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label
                htmlFor="phoneNumber"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Phone Number (WhatsApp Active){" "}
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  defaultValue={initialPhone}
                  required
                  placeholder="e.g. 08012345678"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-10 pl-4 text-base font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
                />
                <Phone className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* State Selection */}
            <div className="space-y-1.5">
              <label
                htmlFor="state"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Operating State <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  id="state"
                  name="state"
                  defaultValue={initialState}
                  required
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pr-10 pl-4 text-base font-semibold text-slate-900 transition-all focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute top-1/2 right-3.5 flex -translate-y-1/2 items-center gap-1 text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />
                  <ChevronDown className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>

            {/* City / LGA Location */}
            <div className="space-y-1.5 md:col-span-2">
              <label
                htmlFor="city"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                City / Primary LGA (Service Base){" "}
                <span className="text-rose-500">*</span>
              </label>
              <input
                id="city"
                type="text"
                name="city"
                defaultValue={initialCity}
                required
                placeholder="e.g. Ikeja, Lekki Phase 1, Garki, Wuse 2"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>

          {/* Bio / About */}
          <div className="space-y-1.5">
            <label
              htmlFor="bio"
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              About You / Bio Summary (Minimum 30 characters)
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              defaultValue={profile?.bio || ""}
              placeholder="Tell Clients about your experience, punctuality, warranty on jobs, and tools..."
              className="min-h-24 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-medium text-slate-900 transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
            />
          </div>
        </div>

        {/* 3. TASKER PROFESSIONAL PRICING & TRADE SPECIFICATIONS */}
        <div className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6 lg:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 sm:pb-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-black tracking-tight text-slate-900 sm:text-base lg:text-lg dark:text-white">
              <Briefcase className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5 dark:text-emerald-400" />
              <span>Tasker Pro Pricing &amp; Trade Details</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              These details appear prominently on your proposal cards and
              directory listing.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
            {/* Primary Category */}
            <div className="space-y-1.5">
              <label
                htmlFor="category"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Primary Service Category
              </label>
              <div className="relative">
                <select
                  id="category"
                  name="category"
                  defaultValue={taskerProfile?.categories?.[0] || ""}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pr-10 pl-4 text-base font-semibold text-slate-900 transition-all focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
                >
                  <option value="">Select your main category...</option>
                  {WORK_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400">
                  <ChevronDown className="h-4 w-4" />
                </div>
              </div>
            </div>

            {/* Professional Headline */}
            <div className="space-y-1.5">
              <label
                htmlFor="headline"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Professional Headline <span className="text-rose-500">*</span>
              </label>
              <input
                id="headline"
                type="text"
                name="headline"
                defaultValue={taskerProfile?.headline || ""}
                required
                placeholder="e.g. Certified AC & Inverter Engineer with 6+ years experience"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
              />
            </div>

            {/* Starting / Base Rate */}
            <div className="space-y-1.5">
              <label
                htmlFor="hourlyRate"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Starting / Base Rate (₦){" "}
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="hourlyRate"
                  type="number"
                  name="hourlyRate"
                  min="0"
                  step="500"
                  defaultValue={initialRate}
                  required
                  placeholder="e.g. 5000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-10 text-base font-semibold text-slate-900 transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
                />
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-black text-slate-400">
                  ₦
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Clients see this as your baseline starting rate.
              </p>
            </div>

            {/* Years of Experience */}
            <div className="space-y-1.5">
              <label
                htmlFor="yearsExperience"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Years of Trade Experience
              </label>
              <div className="relative">
                <select
                  id="yearsExperience"
                  name="yearsExperience"
                  defaultValue={initialExp}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pr-10 pl-4 text-base font-semibold text-slate-900 transition-all focus:ring-2 focus:ring-emerald-500 focus:outline-hidden sm:text-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-white"
                >
                  <option value="1">1 Year Experience</option>
                  <option value="2">2 Years Experience</option>
                  <option value="3">3 Years Experience</option>
                  <option value="5">5+ Years Experience</option>
                  <option value="8">8+ Years Experience</option>
                  <option value="10">10+ Years Master Tasker</option>
                </select>
                <div className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400">
                  <ChevronDown className="h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SUBMIT BUTTON CONTAINER */}
        <div className="flex flex-col-reverse items-center justify-end gap-3 pt-2 sm:flex-row">
          <button
            type="submit"
            disabled={isSavingDetails}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3.5 text-sm font-black text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-50 sm:w-auto sm:rounded-2xl"
          >
            {isSavingDetails ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4 shrink-0" />
                <span>Save &amp; Publish Profile</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
