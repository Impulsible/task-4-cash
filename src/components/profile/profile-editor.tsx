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
  Building,
  MapPin,
  Phone,
  Mail,
  User,
  Briefcase,
  Loader2,
  UploadCloud,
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
    <div className="space-y-8">
      {/* STATUS BANNER */}
      {statusMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-bold animate-in fade-in ${
            statusMessage.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
              : "bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* 1. HERO PROFILE PHOTO UPLOAD CARD */}
      <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar with Camera Overlay */}
          <div className="relative group shrink-0">
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden bg-slate-900 text-white font-black text-4xl flex items-center justify-center ring-4 ring-emerald-500/20 shadow-lg border-2 border-slate-100 dark:border-navy-800">
              {avatarPreview ? (
                <Image
                  src={avatarPreview}
                  alt={user.name || "User Avatar"}
                  fill
                  className="object-cover"
                  sizes="128px"
                  priority
                />
              ) : (
                <span>{userInitial}</span>
              )}

              {/* Uploading Spinner Overlay */}
              {isUploadingPhoto && (
                <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center text-white">
                  <Loader2 className="w-8 h-8 animate-spin" />
                </div>
              )}
            </div>

            {/* Quick Camera Trigger */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              title="Upload New Photo"
              className="absolute -bottom-2 -right-2 p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md ring-4 ring-white dark:ring-navy-900 transition-transform active:scale-95 cursor-pointer"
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
          <div className="space-y-3 text-center sm:text-left flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl sm:text-2xl font-black font-heading text-slate-900 dark:text-white">
                {user.name || "Your Profile"}
              </h2>
              {isNinVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified ID
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-xs border border-amber-200">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Unverified ID
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              A clear, professional headshot photo builds trust with Lagos
              customers and guarantees fast quote approvals.
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-xs cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                {avatarPreview ? "Change Photo" : "Upload Compulsory Photo"}
              </button>
              <span className="text-[11px] text-slate-400 font-medium">
                JPG, PNG or WEBP (Max 5MB)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. PROFILE DETAILS FORM */}
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-navy-800 pb-4">
            <h3 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" />
              Personal & Contact Information
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Keep your contact details up to date for booking alerts and notifications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  defaultValue={user.name || ""}
                  required
                  placeholder="e.g. Jane Chukwu"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Email Address (Readonly) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Email Address (Registered)
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={user.email || ""}
                  disabled
                  className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 text-sm font-semibold text-slate-500 cursor-not-allowed"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Phone Number (WhatsApp Active)
              </label>
              <div className="relative">
                <input
                  type="tel"
                  name="phoneNumber"
                  defaultValue={user.phoneNumber || ""}
                  placeholder="e.g. 08012345678"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
              </div>
            </div>

            {/* Lagos LGA Location */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Primary Location (Lagos LGA)
              </label>
              <div className="relative">
                <select
                  name="lga"
                  defaultValue={initialLga}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  {LAGOS_LGAS.map((lga) => (
                    <option key={lga} value={lga}>
                      {lga}, Lagos
                    </option>
                  ))}
                </select>
                <MapPin className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Bio / Summary */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              About You / Bio Summary
            </label>
            <textarea
              name="bio"
              rows={3}
              defaultValue={profile?.bio || ""}
              placeholder="Tell customers and artisans a bit about yourself or your home/business needs..."
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* 3. ARTISAN PRO TRADE INFORMATION */}
        <div className="bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-navy-800 pb-4">
            <h3 className="text-base sm:text-lg font-black font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-emerald-600" />
              Artisan Pro Trade & Services
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Highlight your trade skill when bidding for tasks on Task4Cash Lagos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Primary Skill Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Primary Trade Category
              </label>
              <select
                name="category"
                defaultValue={taskerProfile?.categories?.[0] || ""}
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="">Select your trade...</option>
                {POPULAR_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Professional Headline */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Professional Headline
              </label>
              <input
                type="text"
                name="headline"
                defaultValue={taskerProfile?.headline || ""}
                placeholder="e.g. Certified AC Engineer with 6+ years experience"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* SUBMIT BUTTON */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSavingDetails}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isSavingDetails ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Profile Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}