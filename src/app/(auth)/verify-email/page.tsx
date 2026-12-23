'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { verifyEmailAction } from '@/modules/auth/actions';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const sent = searchParams.get('sent');

  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    setStatus('verifying');
    const formData = new FormData();
    formData.set('token', token);
    verifyEmailAction(formData).then((result) => {
      if (result.success) {
        setStatus('success');
        setMessage('Your email has been verified. You can now sign in.');
      } else {
        setStatus('error');
        setMessage(result.error);
      }
    });
  }, [token]);

  if (sent === '1') {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold text-[#172B3A]">Check your inbox</h1>
        <p className="mb-6 text-sm text-slate-600">
          We've sent a verification link to your email. Click it to activate your account.
        </p>
        <Link href="/login" className="text-sm text-[#087F5B] hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  if (status === 'verifying') {
    return <p className="text-sm text-slate-600">Verifying your email...</p>;
  }

  if (status === 'success') {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold text-[#172B3A]">Email verified</h1>
        <p className="mb-6 text-sm text-slate-600">{message}</p>
        <Link
          href="/login"
          className="inline-block rounded-lg bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066347]"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold text-[#172B3A]">Verification failed</h1>
        <p className="mb-6 text-sm text-red-600">{message}</p>
        <Link href="/login" className="text-sm text-[#087F5B] hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-[#172B3A]">Verify your email</h1>
      <p className="mb-6 text-sm text-slate-600">
        Click the link in your verification email to activate your account.
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
