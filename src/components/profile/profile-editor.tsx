/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import * as React from "react";
import Image from "next/image";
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
  Sparkles,
} from "lucide-react";
import {
  updateProfilePhotoAction,
  updateProfileDetailsAction,
} from "@/actions/profile.actions";

interface ProfileEditorProps {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    phoneNumber: string | null;
  };
  profile: {
    bio: string | null;
    location: string | null;
    avatarUrl: string | null;
  } | null;
  taskerProfile: {
    headline: string | null;
    categories: string[] | null;
    isVerified: boolean | null;
  } | null;
  isNinVerified: boolean;
  isBvnVerified: boolean;
}

const LAGOS_LGAS = [
  "Ikeja",
  "Lekki",
  "Victoria Island",
  "Ikoyi",
  "Surulere",
  "Yaba",
  "Alimosho",
  "Oshodi-Isolo",
  "Ikorodu",
  "Kosofe",
  "Agege",
  "Ifako-Ijaiye",
  "Shomolu",
  "Mushin",
  "Ojo",
  "Amuwo-Odofin",
  "Badagry",
  "Epe",
  "Ibeju-Lekki",
  "Lagos Island",
  "Lagos Mainland",
];

const POPULAR_CATEGORIES = [
  "Plumbing & Pipe Fitting",
  "Electrical & Wiring",
  "AC Repair & Installation",
  "Carpentry & Furniture",
  "Painting & Wall Finishes",
  "Cleaning & Fumigation",
  "Home Appliance Repair",
  "Generator Repair",
  "Welding & Fabrication",
  "Catering & Cooking",
  "Moving & Haulage",
  "Solar & Inverter Setup",
];

export function ProfileEditor({
  user,
  profile,
  taskerProfile,
  isNinVerified,
  isBvnVerified,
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

  const userInitial = user.name ? user.name.charAt(0).toUpperCase() : "U";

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
            text: "Profile photo updated successfully!",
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
        text: "Profile details updated successfully!",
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

  const initialLga = profile?.location
    ? profile.location.split(",")[0].trim()
    : "Ikeja";

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 sm:space-y-6 lg:space-y-8 pb-12">
      {/* STATUS BANNER */}
      {statusMessage && (
        <div
          role="alert"
          className={`p-3.5 sm:p-4 rounded-2xl flex items-start sm:items-center gap-3 text-xs sm:text-sm font-bold shadow-xs transition-all animate-in fade-in-50 duration-200 ${
            statusMessage.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/80"
              : "bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800/80"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span className="leading-relaxed flex-1">{statusMessage.text}</span>
        </div>
      )}

      {/* 1. HERO PROFILE PHOTO UPLOAD CARD */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 lg:gap-8">
          {/* Avatar with Camera Overlay */}
          <div className="relative group shrink-0">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 text-white font-black text-3xl sm:text-4xl flex items-center justify-center ring-4 ring-emerald-500/20 shadow-md border-2 border-slate-100 dark:border-slate-800">
              {avatarPreview ? (
                <Image
                  src={avatarPreview}
                  alt={user.name || "User Avatar"}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 96px, 128px"
                  priority
                />
              ) : (
                <span>{userInitial}</span>
              )}

              {/* Uploading Spinner Overlay */}
              {isUploadingPhoto && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-1.5 p-2">
                  <Loader2 className="w-6 h-6 sm:w-7 sm:h-7 animate-spin text-emerald-400" />
                  <span className="text-[10px] font-bold tracking-tight">Uploading...</span>
                </div>
              )}
            </div>

            {/* Quick Camera Trigger (Touch-Friendly Target) */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              title="Upload New Photo"
              className="absolute -bottom-1.5 -right-1.5 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md ring-4 ring-white dark:ring-slate-900 transition-transform active:scale-90 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/jpg, image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          {/* User Headline & Photo Requirements */}
          <div className="space-y-2.5 sm:space-y-3 text-center sm:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">
                {user.name || "Your Profile"}
              </h2>

              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {isNinVerified ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold text-[11px] border border-emerald-200 dark:border-emerald-800/60">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>NIN Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 font-bold text-[11px] border border-amber-200 dark:border-amber-800/60">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>NIN Pending</span>
                  </span>
                )}

                {isBvnVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 font-bold text-[11px] border border-blue-200 dark:border-blue-800/60">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>BVN Verified</span>
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
              A clear, professional headshot photo builds trust with Lagos customers and guarantees fast quote approvals.
            </p>

            <div className="flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-xs active:scale-98 cursor-pointer disabled:opacity-50"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>{avatarPreview ? "Change Photo" : "Upload Profile Photo"}</span>
              </button>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                JPG, PNG or WEBP (Max 5MB)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. PROFILE DETAILS FORM */}
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 lg:space-y-8">
        {/* Personal & Contact Information */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xs space-y-5 sm:space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
            <h3 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Personal & Contact Information</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Keep your contact details up to date for booking alerts and notifications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="name"
                  type="text"
                  name="name"
                  defaultValue={user.name || ""}
                  required
                  placeholder="e.g. Jane Chukwu"
                  className="w-full px-3.5 sm:px-4 py-3 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Email Address (Readonly) */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Email Address (Registered)
              </label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  value={user.email || ""}
                  disabled
                  className="w-full pl-3.5 sm:pl-4 pr-10 py-3 sm:py-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-semibold text-slate-500 dark:text-slate-400 cursor-not-allowed select-none"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label htmlFor="phoneNumber" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Phone Number (WhatsApp Active)
              </label>
              <div className="relative">
                <input
                  id="phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  defaultValue={user.phoneNumber || ""}
                  placeholder="e.g. 08012345678"
                  className="w-full pl-3.5 sm:pl-4 pr-10 py-3 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Lagos LGA Location */}
            <div className="space-y-1.5">
              <label htmlFor="lga" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Primary Location (Lagos LGA)
              </label>
              <div className="relative">
                <select
                  id="lga"
                  name="lga"
                  defaultValue={initialLga}
                  className="w-full appearance-none pl-3.5 sm:pl-4 pr-10 py-3 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all cursor-pointer"
                >
                  {LAGOS_LGAS.map((lga) => (
                    <option key={lga} value={lga}>
                      {lga}, Lagos
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none text-slate-400">
                  <MapPin className="w-3.5 h-3.5" />
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Bio / Summary */}
          <div className="space-y-1.5">
            <label htmlFor="bio" className="text-xs font-bold text-slate-700 dark:text-slate-300">
              About You / Bio Summary
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              defaultValue={profile?.bio || ""}
              placeholder="Tell customers and artisans a bit about yourself or your home/business needs..."
              className="w-full px-3.5 sm:px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 resize-y min-h-24"
            />
          </div>
        </div>

        {/* 3. ARTISAN PRO TRADE INFORMATION */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xs space-y-5 sm:space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
            <h3 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Artisan Pro Trade & Services</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Highlight your trade skill when bidding for tasks on Task4Cash Lagos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Primary Skill Category */}
            <div className="space-y-1.5">
              <label htmlFor="category" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Primary Trade Category
              </label>
              <div className="relative">
                <select
                  id="category"
                  name="category"
                  defaultValue={taskerProfile?.categories?.[0] || ""}
                  className="w-full appearance-none pl-3.5 sm:pl-4 pr-10 py-3 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all cursor-pointer"
                >
                  <option value="">Select your trade...</option>
                  {POPULAR_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Professional Headline */}
            <div className="space-y-1.5">
              <label htmlFor="headline" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Professional Headline
              </label>
              <div className="relative">
                <input
                  id="headline"
                  type="text"
                  name="headline"
                  defaultValue={taskerProfile?.headline || ""}
                  placeholder="e.g. Certified AC Engineer with 6+ years experience"
                  className="w-full px-3.5 sm:px-4 py-3 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RESPONSIVE SUBMIT BUTTON CONTAINER */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSavingDetails}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl sm:rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black shadow-md shadow-emerald-600/25 transition-all active:scale-98 cursor-pointer disabled:opacity-50 min-h-12"
          >
            {isSavingDetails ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 shrink-0" />
                <span>Save Profile Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}