import Link from "next/link";
import { requireAdminSession } from "@/modules/admin/guard";
import { db } from "@/db";
import { payments, bookings, users } from "@/db/schema";
import { desc, eq, and, or, ilike } from "drizzle-orm";
import { formatMoney } from "@/lib/payments/money";
import {
  CreditCard,
  ArrowUpRight,
  ShieldCheck,
  Search,
  Building2,
  Receipt,
} from "lucide-react";

export const metadata = {
  title: "Inflow Gateway Payments | TASK 4 CASH Admin",
};

interface AdminPaymentsPageProps {
  searchParams?: Promise<{
    status?: string;
    provider?: string;
    q?: string;
  }>;
}

export default async function AdminPaymentsPage({ searchParams }: AdminPaymentsPageProps) {
  await requireAdminSession();

  const resolvedParams = searchParams ? await searchParams : {};
  const currentStatus = resolvedParams?.status || "all";
  const currentProvider = resolvedParams?.provider || "all";
  const searchQuery = resolvedParams?.q?.trim() || "";

  // 1. Fetch raw metrics for KPI overview cards
  const allPaymentsRaw = await db.select().from(payments).catch(() => []);

  const totalInflowGross = allPaymentsRaw
    .filter((p) => p.status === "successful")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const paystackVolume = allPaymentsRaw
    .filter((p) => p.provider === "paystack" && p.status === "successful")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const flutterwaveVolume = allPaymentsRaw
    .filter((p) => p.provider === "flutterwave" && p.status === "successful")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const totalGatewayFees = allPaymentsRaw.reduce((sum, p) => sum + Number(p.providerFee || 0), 0);

  // 2. Build where filter conditions
  const conditions = [];

  if (currentStatus !== "all") {
    conditions.push(eq(payments.status, currentStatus as any));
  }

  if (currentProvider === "paystack" || currentProvider === "flutterwave") {
    conditions.push(eq(payments.provider, currentProvider));
  }

  if (searchQuery) {
    conditions.push(
      or(
        ilike(payments.reference, `%${searchQuery}%`),
        ilike(payments.providerReference, `%${searchQuery}%`),
        ilike(users.name, `%${searchQuery}%`),
        ilike(users.email, `%${searchQuery}%`)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 3. Query payments with Customer and Booking joins
  const allPayments = await db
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
    .leftJoin(users, eq(payments.customerId, users.id))
    .where(whereClause)
    .orderBy(desc(payments.createdAt))
    .limit(100)
    .catch(() => []);

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#087F5B]/10 text-[#087F5B] dark:bg-[#087F5B]/20">
              <CreditCard className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Client Inflow Gateway Payments
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Real-time monitor of incoming client escrow deposits via Paystack & Flutterwave NGN payment rails.
          </p>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Inflow Settled</span>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {formatMoney(totalInflowGross)}
          </p>
          <p className="mt-1 text-[10px] text-slate-400 font-semibold">
            {allPaymentsRaw.length} gateway transactions
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/40 dark:bg-blue-950/20">
          <div className="flex items-center justify-between text-blue-800 dark:text-blue-300">
            <span className="text-[11px] font-bold uppercase tracking-wider">Paystack Volume</span>
            <CreditCard className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-blue-950 dark:text-blue-200">
            {formatMoney(paystackVolume)}
          </p>
          <p className="mt-1 text-[10px] text-blue-700/80 dark:text-blue-400/80 font-semibold">
            Primary escrow channel
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center justify-between text-amber-800 dark:text-amber-300">
            <span className="text-[11px] font-bold uppercase tracking-wider">Flutterwave Volume</span>
            <Building2 className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-black text-amber-950 dark:text-amber-200">
            {formatMoney(flutterwaveVolume)}
          </p>
          <p className="mt-1 text-[10px] text-amber-700/80 dark:text-amber-400/80 font-semibold">
            Secondary payment channel
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gateway Processing Fees</span>
            <Receipt className="h-4 w-4 text-purple-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {formatMoney(totalGatewayFees)}
          </p>
          <p className="mt-1 text-[10px] text-purple-600 dark:text-purple-400 font-semibold">
            Retained by providers
          </p>
        </div>
      </div>

      {/* Filter Tabs and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: "all", label: "All Gateways" },
            { id: "successful", label: "Successful" },
            { id: "pending", label: "Pending" },
            { id: "failed", label: "Failed" },
          ].map((tab) => {
            const isActive = currentStatus === tab.id;
            return (
              <Link
                key={tab.id}
                href={`/admin/payments?status=${tab.id}${
                  searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""
                }`}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  isActive
                    ? "bg-[#087F5B] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <form method="GET" action="/admin/payments" className="relative w-full sm:w-72">
          <input type="hidden" name="status" value={currentStatus} />
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            defaultValue={searchQuery}
            placeholder="Search reference, client..."
            className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#087F5B] focus:outline-none focus:ring-1 focus:ring-[#087F5B] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </form>
      </div>

      {/* Main Payments Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/40">
              <tr>
                <th className="py-3.5 pl-5 pr-3">Payment Reference</th>
                <th className="px-3 py-3.5">Client (Payer)</th>
                <th className="px-3 py-3.5">Amount</th>
                <th className="px-3 py-3.5">Gateway Provider</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5">Timestamp</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {allPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                      <CreditCard className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      No payment inflow records found
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      There are no transactions matching your current filter.
                    </p>
                  </td>
                </tr>
              ) : (
                allPayments.map(({ payment, payer, booking }) => {
                  const isSuccess = payment.status === "successful";
                  const isPending = payment.status === "pending" || payment.status === "processing";

                  return (
                    <tr
                      key={payment.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {/* Reference */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {payment.reference || payment.id.slice(0, 10).toUpperCase()}
                        </div>
                        {payment.providerReference && (
                          <div className="font-mono text-[9px] text-slate-400 truncate max-w-40">
                            Ext: {payment.providerReference}
                          </div>
                        )}
                      </td>

                      {/* Client */}
                      <td className="px-3 py-3.5">
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {payer?.name || "Client"}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-40">
                          {payer?.email || "No email"}
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="px-3 py-3.5">
                        <div className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400">
                          {formatMoney(Number(payment.amount || 0), payment.currency || "NGN")}
                        </div>
                        {Number(payment.providerFee || 0) > 0 && (
                          <div className="text-[9px] text-slate-400">
                            Fee: {formatMoney(Number(payment.providerFee))}
                          </div>
                        )}
                      </td>

                      {/* Provider */}
                      <td className="px-3 py-3.5">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          {payment.provider}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                            isSuccess
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                              : isPending
                              ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800"
                              : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800"
                          }`}
                        >
                          {payment.status}
                        </span>
                      </td>

                      {/* Timestamp */}
                      <td className="px-3 py-3.5 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(payment.createdAt).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        {booking?.id ? (
                          <Link
                            href={`/bookings/${booking.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#087F5B] shadow-2xs hover:bg-[#087F5B] hover:text-white dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-[#087F5B] transition-all"
                          >
                            <span>Booking</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ) : (
                          <Link
                            href={`/admin/payments/${payment.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 transition-all"
                          >
                            <span>Inspect</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}