import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterForm } from '@/components/forms/register-form';
import { Loader2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Sign Up | TASK 4 CASH',
  description: 'Create an account to post tasks or earn money completing verified jobs across Lagos.',
};

interface RegisterPageProps {
  searchParams: Promise<{
    role?: string;
    redirect?: string;
  }>;
}

async function RegisterFormContainer({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; redirect?: string }>;
}) {
  const params = await searchParams;
  const initialRole = params.role === 'tasker' ? 'tasker' : 'customer';

  return <RegisterForm initialRole={initialRole} redirectTo={params.redirect} />;
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
          Create an Account
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
          Join thousands of Lagosians getting tasks done with guaranteed escrow.
        </p>
      </div>

      {/* Form with Suspense Boundary */}
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-2">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            <p className="text-xs font-medium">Preparing registration...</p>
          </div>
        }
      >
        <RegisterFormContainer searchParams={searchParams} />
      </Suspense>
    </div>
  );
}