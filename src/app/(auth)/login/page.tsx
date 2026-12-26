import { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/login-form";

export const metadata: Metadata = {
  title: "Sign In | Task 4 Cash",
  description:
    "Sign in to your Task 4 Cash account to hire artisans or accept tasks with escrow security.",
};

export default function LoginPage() {
  return (
    <div className="w-full space-y-6">
      <Suspense
        fallback={
          <div className="h-72 w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
