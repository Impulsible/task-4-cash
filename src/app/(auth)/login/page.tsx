import { Suspense } from 'react';
import { LoginForm } from '@/components/forms/login-form';

export const metadata = {
  title: 'Sign in — Task 4 Cash',
};

export default function LoginPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-[#172B3A]">Sign in</h1>
      <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
