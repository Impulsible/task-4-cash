import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { payments, bookings, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import { ArrowLeft, ArrowUpRight, Briefcase } from "lucide-react";

export const metadata = {
  title: "Payment Transaction Details | TASK 4 CASH Admin",
};

interface AdminPaymentDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminPaymentDetailsPage({
  params,
}: AdminPaymentDetailsPageProps) {
  await requireAdminSession();
  const { id: paymentId } = await params;

  // 1. Fetch Payment details with Customer and Booking joins
  const [paymentData] = await db
    .select({
      payment: payments,
      booking: bookings,
      payer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
      },
    })
    .from(payments)
    .leftJoin(bookings, eq(payments.bookingId, bookings.id))
    .leftJoin(users, eq(payments.CustomerId, users.id))
    .where(eq(payments.id, paymentId))
    .limit(1)
    .catch(() => []);

  if (!paymentData || !paymentData.payment) {
    notFound();
  }

  const { payment, booking, payer } = paymentData;

  const isSuccess = payment.status === "successful";

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/admin/payments"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#087F5B] dark:text-slate-400 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Inflow Payments</span>
          </Link>
          <div className="flex items-center gap-2.5 pt-1">
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Payment Reference: {payment.reference}
            </h1>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                isSuccess
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                  : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400"
              }`}
            >
              {payment.status}
            </span>
          </div>
        </div>

        {booking?.id && (
          <Link
            href={`/bookings/${booking.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#066c4d] transition-all"
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Open Booking Workspace</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
          </Link>
        )}
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Card 1: Gateway Transaction Attributes */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Payment Rail Metadata
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-slate-500">Gross Inflow:</span>
              <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                {formatMoney(
                  Number(payment.amount || 0),
                  payment.currency || "NGN"
                )}
              </span>
            </div>

            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-slate-500">Provider Rail:</span>
              <span className="font-mono font-bold uppercase text-slate-900 dark:text-white">
                {payment.provider}
              </span>
            </div>

            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-slate-500">Provider Fee:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {formatMoney(Number(payment.providerFee || 0))}
              </span>
            </div>

            <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <span className="text-slate-500">
                Provider External Reference:
              </span>
              <span className="font-mono text-slate-700 dark:text-slate-300 text-[11px]">
                {payment.providerReference || "N/A"}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Created Timestamp:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {new Date(payment.createdAt).toLocaleString("en-NG")}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Client Profile */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Payer Information
          </h2>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#087F5B]/10 font-black text-[#087F5B] dark:bg-[#087F5B]/20">
              {payer?.name?.charAt(0).toUpperCase() || "C"}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {payer?.name || "Client"}
              </p>
              <p className="truncate text-[10px] text-slate-400">
                {payer?.email}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Phone:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {payer?.phone || "Not provided"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Customer ID:</span>
              <span className="font-mono text-[10px] text-slate-500">
                {payer?.id || "N/A"}
              </span>
            </div>
          </div>

          {payer?.id && (
            <Link
              href={`/admin/users?q=${encodeURIComponent(payer.email || "")}`}
              className="flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              <span>View User in Directory</span>
              <ArrowUpRight className="h-3 w-3 text-slate-400" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}