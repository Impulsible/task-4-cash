"use client";

import { useState } from "react";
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
} from "lucide-react";
import { registerAction } from "@/actions/auth.actions";

interface RegisterFormProps {
  initialRole?: "customer" | "tasker";
  redirectTo?: string;
}

export function RegisterForm({
  initialRole = "customer",
  redirectTo,
}: RegisterFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<"customer" | "tasker">(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.set("role", role);

    // Sanitize phone number (remove leading 0 if typed with +234)
    const rawPhone = ((formData.get("phone") as string) || "").trim();
    const cleanPhone = rawPhone.startsWith("0") ? rawPhone.slice(1) : rawPhone;
    formData.set("phone", cleanPhone);

    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setLoading(false);
      return;
    }

    try {
      const res = await registerAction(formData);

      if (!res.success) {
        setError(res.error || "Failed to create account.");
        setLoading(false);
      } else {
        const destination =
          res.redirectTo ||
          redirectTo ||
          (role === "tasker" ? "/tasker/dashboard" : "/dashboard");
        router.push(destination);
        router.refresh();
      }
    } catch {
      setError("An unexpected network error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Role Pill Switcher - Responsive labels to prevent uneven line wrapping on mobile */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
        <button
          type="button"
          onClick={() => setRole("customer")}
          className={`py-2.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            role === "customer"
              ? "bg-white text-slate-900 shadow-sm border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserCheck
            className={`w-3.5 h-3.5 shrink-0 ${role === "customer" ? "text-emerald-600" : "text-slate-500"}`}
          />
          <span className="truncate">
            Hire <span className="hidden xs:inline">(Customer)</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setRole("tasker")}
          className={`py-2.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            role === "tasker"
              ? "bg-white text-slate-900 shadow-sm border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Briefcase
            className={`w-3.5 h-3.5 shrink-0 ${role === "tasker" ? "text-emerald-600" : "text-slate-500"}`}
          />
          <span className="truncate">
            Work <span className="hidden xs:inline">(Tasker)</span>
          </span>
        </button>
      </div>

      {/* Role Context Hint */}
      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-600 flex items-start gap-2.5 leading-relaxed">
        {role === "customer" ? (
          <>
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Post tasks for free and hire verified taskers with{" "}
              <strong>100% Escrow Protection</strong>.
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Find tasker tasks across Lagos, quote your price, and receive{" "}
              <strong>guaranteed bank payouts</strong>.
            </span>
          </>
        )}
      </div>

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold text-center animate-in fade-in duration-200">
            {error}
          </div>
        )}

        <input type="hidden" name="redirectTo" value={redirectTo || ""} />

        {/* Full Name */}
        <div className="space-y-1">
          <label
            htmlFor="name"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Full Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder={
              role === "tasker"
                ? "e.g. Chukwudi Emmanuel (Electrician)"
                : "e.g. Adebayo Ogunlesi"
            }
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
          />
        </div>

        {/* Email */}
        <div className="space-y-1">
          <label
            htmlFor="email"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Email Address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="yourname@example.com"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
          />
        </div>

        {/* Phone */}
        <div className="space-y-1">
          <label
            htmlFor="phone"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Phone Number (WhatsApp Enabled)
          </label>
          <div className="relative flex rounded-xl border border-slate-300 bg-slate-50/70 focus-within:bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100 transition-all">
            <span className="inline-flex items-center px-3 text-xs font-bold text-slate-700 border-r border-slate-300 bg-slate-100 select-none rounded-l-xl">
              🇳🇬 +234
            </span>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              placeholder="801 234 5678"
              className="w-full px-3 py-2.5 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm focus:outline-none bg-transparent rounded-r-xl"
            />
          </div>
        </div>

        {/* Password & Confirm */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Password */}
          <div className="space-y-1">
            <label
              htmlFor="password"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Min. 8 chars"
                className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Repeat password"
                className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Single Terms Agreement Note */}
        <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
          By continuing, you agree to Task 4 Cash&apos;s{" "}
          <Link
            href="/terms"
            className="text-emerald-700 font-bold hover:underline cursor-pointer"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="text-emerald-700 font-bold hover:underline cursor-pointer"
          >
            Privacy Policy
          </Link>
          .
        </p>

        {/* Action Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-1.5 h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-extrabold uppercase tracking-widest shadow-md shadow-emerald-600/20 transition-all disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Creating Account...</span>
            </>
          ) : (
            <>
              <span>Create {role.toUpperCase()} Account</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Switch Link */}
      <div className="text-center pt-1">
        <p className="text-xs text-slate-500 font-medium">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-emerald-600 hover:text-emerald-700 transition-colors underline-offset-4 hover:underline cursor-pointer"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterForm;
