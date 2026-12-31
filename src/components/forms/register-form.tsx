"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Briefcase,
  UserCheck,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { registerAction } from "@/actions/auth.actions";

interface RegisterFormProps {
  initialRole?: "customer" | "tasker";
  redirectTo?: string;
}

/**
 * Sanitizes redirect target URLs to prevent Open Redirect attacks.
 * Rejects protocol-relative URLs (//), external schemes (http:, https:),
 * and loops back into authentication endpoints.
 */
function getSafeRedirectUrl(
  rawUrl: string | null | undefined,
  fallback: string
): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();

  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("://") &&
    !trimmed.startsWith("/login") &&
    !trimmed.startsWith("/register")
  ) {
    return trimmed;
  }

  return fallback;
}

export function RegisterForm({
  initialRole = "customer",
  redirectTo,
}: RegisterFormProps) {
  const router = useRouter();

  // Unique IDs for WCAG-compliant form linkages
  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const errorId = useId();
  const roleGroupId = useId();

  const [role, setRole] = useState<"customer" | "tasker">(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const defaultFallback = role === "tasker" ? "/tasker/dashboard" : "/dashboard";
  const safeRedirectDestination = getSafeRedirectUrl(redirectTo, defaultFallback);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set("role", role);

    // Sanitize phone number (remove leading 0 if typed alongside +234)
    const rawPhone = ((formData.get("phone") as string) || "").trim();
    const cleanPhone = rawPhone.startsWith("0") ? rawPhone.slice(1) : rawPhone;
    formData.set("phone", cleanPhone);

    const password = (formData.get("password") as string) || "";
    const confirmPassword = (formData.get("confirmPassword") as string) || "";

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please verify and try again.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      const res = await registerAction(formData);

      if (!res.success) {
        setError(res.error || "Failed to create account. Please try again.");
        setLoading(false);
      } else {
        const finalDestination = getSafeRedirectUrl(
          res.redirectTo || redirectTo,
          defaultFallback
        );
        router.replace(finalDestination);
        router.refresh();
      }
    } catch {
      setError("An unexpected network error occurred. Please check your connection and try again.");
      setLoading(false);
    }
  }

  // Preserve returnTo parameter when switching to login
  const loginHref = redirectTo
    ? `/login?returnTo=${encodeURIComponent(getSafeRedirectUrl(redirectTo, "/dashboard"))}`
    : "/login";

  return (
    <div className="space-y-4 w-full">
      {/* Role Switcher Radiogroup */}
      <div className="space-y-1.5">
        <label
          id={roleGroupId}
          className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
        >
          I want to
        </label>
        <div
          role="radiogroup"
          aria-labelledby={roleGroupId}
          className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80"
        >
          <button
            type="button"
            role="radio"
            aria-checked={role === "customer"}
            onClick={() => {
              setRole("customer");
              setError(null);
            }}
            className={`min-h-11 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              role === "customer"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200/80 dark:border-slate-700"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
            }`}
          >
            <UserCheck
              className={`w-4 h-4 shrink-0 transition-colors ${
                role === "customer"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-400 dark:text-slate-500"
              }`}
              aria-hidden="true"
            />
            <span className="truncate">
              Hire <span className="hidden xs:inline">(Customer)</span>
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={role === "tasker"}
            onClick={() => {
              setRole("tasker");
              setError(null);
            }}
            className={`min-h-11 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              role === "tasker"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200/80 dark:border-slate-700"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-700/50"
            }`}
          >
            <Briefcase
              className={`w-4 h-4 shrink-0 transition-colors ${
                role === "tasker"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-400 dark:text-slate-500"
              }`}
              aria-hidden="true"
            />
            <span className="truncate">
              Work <span className="hidden xs:inline">(Tasker)</span>
            </span>
          </button>
        </div>
      </div>

      {/* Role Context Hint */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 p-3 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5 leading-relaxed">
        {role === "customer" ? (
          <>
            <ShieldCheck
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Post tasks for free and hire verified Lagos taskers with{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                100% Escrow Protection
              </strong>
              .
            </span>
          </>
        ) : (
          <>
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Find service tasks across Lagos, quote your price, and receive{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                guaranteed bank payouts
              </strong>
              .
            </span>
          </>
        )}
      </div>

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {error && (
          <div
            id={errorId}
            role="alert"
            aria-live="polite"
            className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/80 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <p className="flex-1">{error}</p>
          </div>
        )}

        <input type="hidden" name="redirectTo" value={safeRedirectDestination} />

        {/* Full Name */}
        <div className="space-y-1">
          <label
            htmlFor={nameId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Full Name <span className="text-rose-500">*</span>
          </label>
          <input
            id={nameId}
            name="name"
            type="text"
            required
            maxLength={100}
            autoComplete="name"
            placeholder={
              role === "tasker"
                ? "e.g. Chukwudi Emmanuel"
                : "e.g. Adebayo Ogunlesi"
            }
            className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base sm:text-sm focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
          />
        </div>

        {/* Email Address */}
        <div className="space-y-1">
          <label
            htmlFor={emailId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Email Address <span className="text-rose-500">*</span>
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="yourname@example.com"
            className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base sm:text-sm focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
          />
        </div>

        {/* Phone Number */}
        <div className="space-y-1">
          <label
            htmlFor={phoneId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Phone Number (WhatsApp Enabled) <span className="text-rose-500">*</span>
          </label>
          <div className="relative flex rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
            <span
              className="inline-flex items-center px-3.5 text-xs font-bold text-slate-700 dark:text-slate-300 border-r border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 select-none rounded-l-xl"
              aria-hidden="true"
            >
              🇳🇬 +234
            </span>
            <input
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              placeholder="801 234 5678"
              className="w-full min-h-11 px-3.5 py-2.5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base sm:text-sm focus:outline-none bg-transparent rounded-r-xl"
            />
          </div>
        </div>

        {/* Password & Confirm */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Password */}
          <div className="space-y-1">
            <label
              htmlFor={passwordId}
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Min. 8 chars"
                className="w-full min-h-11 pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base sm:text-sm focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 h-11 w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer rounded-r-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                aria-controls={passwordId}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label
              htmlFor={confirmPasswordId}
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Confirm Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                id={confirmPasswordId}
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Repeat password"
                className="w-full min-h-11 pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base sm:text-sm focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 h-11 w-11 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer rounded-r-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                aria-pressed={showConfirmPassword}
                aria-controls={confirmPasswordId}
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Single Terms Agreement Note */}
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
          By continuing, you agree to Task 4 Cash&apos;s{" "}
          <Link
            href="/terms"
            className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 rounded-sm"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 rounded-sm"
          >
            Privacy Policy
          </Link>
          .
        </p>

        {/* Action Button */}
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="w-full mt-1.5 min-h-12 h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-extrabold uppercase tracking-widest shadow-md shadow-emerald-600/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Creating Account...</span>
            </>
          ) : (
            <>
              <span>Create {role.toUpperCase()} Account</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {/* Switch Link */}
      <div className="text-center pt-2">
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Already have an account?{" "}
          <Link
            href={loginHref}
            className="font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors underline-offset-4 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 rounded-sm"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterForm;