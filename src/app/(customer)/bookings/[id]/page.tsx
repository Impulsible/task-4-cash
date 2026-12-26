import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { getBookingDetail } from '@/modules/bookings/service';
import { formatMoney } from '@/lib/payments/money';
import { CancelBookingButton } from '@/components/shared/cancel-booking-button';

export const metadata = { title: 'Booking — Task 4 Cash' };

async function BookingContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !user.id) redirect('/login');

  const booking = await getBookingDetail(id);
  if (!booking) notFound();
  if (booking.customerId !== user.id && booking.taskerId !== user.id) {
    notFound();
  }

  const isCustomer = booking.customerId === user.id;

  return (
    <div>
      <Link href="/dashboard" className="text-sm text-[#087F5B] hover:underline">
        ← Back to Dashboard
      </Link>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-navy-800 dark:bg-navy-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#172B3A] dark:text-white">
              {booking.taskTitle ?? 'Booking'}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-navy-400">
              {isCustomer
                ? `Tasker: ${booking.tasker?.name ?? 'Assigned Artisan'}`
                : `Customer: ${booking.customerName ?? 'Customer'}`}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 capitalize dark:bg-navy-800 dark:text-navy-300">
            {booking.status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-navy-400">
              Agreed price
            </p>
            <p className="mt-1 text-lg font-semibold text-[#172B3A] tabular-nums dark:text-white">
              {formatMoney(booking.agreedPrice, booking.currency)}
            </p>
          </div>
          {booking.scheduledDate && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-navy-400">
                Scheduled Date
              </p>
              <p className="mt-1 text-sm text-[#172B3A] dark:text-white">
                {new Date(booking.scheduledDate).toLocaleDateString('en-NG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-navy-400">
            Agreed scope
          </p>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-700 dark:text-navy-300">
            {booking.agreedScope}
          </p>
        </div>

        {booking.status === 'awaiting_payment' && (
          <div className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50">
            Awaiting payment. Escrow payment protection will be verified before work begins.
          </div>
        )}

        {['awaiting_payment', 'confirmed', 'in_progress'].includes(booking.status) && (
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-navy-800">
            <CancelBookingButton bookingId={booking.id} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function BookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Suspense
        fallback={
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-navy-800 dark:bg-navy-900">
            <div className="h-7 w-2/3 rounded bg-slate-200 animate-pulse dark:bg-navy-800" />
            <div className="mt-3 h-4 w-1/3 rounded bg-slate-100 animate-pulse dark:bg-navy-800" />
          </div>
        }
      >
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}