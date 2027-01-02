// src/components/admin/admin-commission-payout-modal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  X,
  Building2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowUpRight,
  ShieldCheck,
  Landmark,
} from "lucide-react";
import { formatMoney } from "@/lib/payments/money";
import {
  resolveNubanAccountAction,
  requestAdminCommissionPayoutAction,
} from "@/modules/payouts/actions";

const NIGERIAN_BANKS = [
  { name: "Access Bank", code: "044" },
  { name: "Guaranty Trust Bank (GTBank)", code: "058" },
  { name: "Zenith Bank", code: "057" },
  { name: "United Bank for Africa (UBA)", code: "033" },
  { name: "First Bank of Nigeria", code: "011" },
  { name: "Kuda Bank", code: "090267" },
  { name: "OPay Digital Services", code: "999992" },
  { name: "PalmPay", code: "999991" },
  { name: "Moniepoint MFB", code: "50515" },
  { name: "Stanbic IBTC Bank", code: "221" },
  { name: "Sterling Bank", code: "232" },
  { name: "FCMB", code: "214" },
  { name: "Fidelity Bank", code: "070" },
  { name: "Union Bank of Nigeria", code: "032" },
  { name: "Wema Bank / ALAT", code: "035" },
  { name: "Jaiz Bank", code: "301" },
  { name: "Taj Bank", code: "302" },
];

interface AdminCommissionPayoutModalProps {
  availableCommission: number;
}

export function AdminCommissionPayoutModal({
  availableCommission,
}: AdminCommissionPayoutModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState(
    availableCommission >= 1000 ? String(availableCommission) : ""
  );
  const [bankCode, setBankCode] = useState(NIGERIAN_BANKS[0].code);
  const [bankName, setBankName] = useState(NIGERIAN_BANKS[0].name);
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [isResolving, setIsResolving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [transferRef, setTransferRef] = useState<string | null>(null);

  const numericAmount = Number(amount) || 0;
  const isSufficientBalance =
    numericAmount >= 1000 && numericAmount <= availableCommission;

  // Live NUBAN account name resolution
  useEffect(() => {
    if (accountNumber.length === 10 && bankCode) {
      let isMounted = true;
      setIsResolving(true);
      setError(null);

      resolveNubanAccountAction(accountNumber, bankCode)
        .then((res: { success: boolean; accountName?: string; error?: string }) => {
          if (!isMounted) return;
          if (res.success && res.accountName) {
            setAccountName(res.accountName);
          } else {
            setAccountName("");
            setError(res.error || "Could not verify account name. Please check details.");
          }
        })
        .catch(() => {
          if (!isMounted) return;
          setAccountName("");
          setError("Network error resolving NUBAN account.");
        })
        .finally(() => {
          if (isMounted) setIsResolving(false);
        });

      return () => {
        isMounted = false;
      };
    } else {
      setAccountName("");
    }
  }, [accountNumber, bankCode]);

  const handleBankChange = (code: string) => {
    setBankCode(code);
    const found = NIGERIAN_BANKS.find((b) => b.code === code);
    if (found) setBankName(found.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (numericAmount < 1000) {
      setError("Minimum commission withdrawal is ₦1,000.");
      return;
    }
    if (numericAmount > availableCommission) {
      setError("Withdrawal amount exceeds available platform commission revenue.");
      return;
    }
    if (!accountNumber || accountNumber.length !== 10) {
      setError("Please provide a valid 10-digit Nigerian NUBAN account number.");
      return;
    }
    if (!accountName) {
      setError("Please wait for account name verification before withdrawing.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const res = await requestAdminCommissionPayoutAction({
        amountInNaira: numericAmount,
        bankCode,
        bankName,
        accountNumber,
        accountName,
      });

      if (!res.success) {
        throw new Error(res.error || "Failed to process commission disbursement.");
      }

      setTransferRef(res.reference || null);
      setIsSuccess(true);

      setTimeout(() => {
        setIsOpen(false);
        setIsSuccess(false);
        router.refresh();
      }, 2500);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred while processing withdrawal.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={availableCommission < 1000}
        onClick={() => {
          setIsOpen(true);
          setError(null);
          setIsSuccess(false);
          setAmount(availableCommission >= 1000 ? String(availableCommission) : "");
        }}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#066347] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Landmark className="h-4 w-4" />
        <span>Withdraw Commission Revenue</span>
        <ArrowUpRight className="h-4 w-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-900/10 dark:bg-slate-900 dark:ring-slate-800"
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Disburse Platform Commission
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Direct Paystack bank transfer from 10% platform revenue vault
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Available Commission Banner */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50/80 p-3.5 text-xs font-semibold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-[#087F5B]" />
                Cleared Platform Commission:
              </span>
              <span className="font-mono text-base font-black text-emerald-800 dark:text-emerald-300">
                {formatMoney(availableCommission, "NGN")}
              </span>
            </div>

            {isSuccess ? (
              <div className="my-8 flex flex-col items-center justify-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-10 w-10 animate-bounce" />
                </div>
                <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  Commission Disbursed Successfully!
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  ₦{numericAmount.toLocaleString()} has been sent to {accountName} (
                  {bankName}).
                </p>
                {transferRef && (
                  <p className="mt-2 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Ref: {transferRef}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/30 dark:text-rose-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Amount */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Withdrawal Amount (₦) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3.5 top-2.5 font-bold text-slate-400">
                      ₦
                    </span>
                    <input
                      type="number"
                      min={1000}
                      max={availableCommission}
                      step={500}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 50000"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-bold text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Minimum: ₦1,000</span>
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableCommission))}
                      className="font-bold text-[#087F5B] hover:underline"
                    >
                      Withdraw Max Available
                    </button>
                  </div>
                </div>

                {/* Bank Select */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Destination Bank <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={bankCode}
                    onChange={(e) => handleBankChange(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {NIGERIAN_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Account Number & Auto-Resolved Name */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      10-Digit NUBAN Account Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                      placeholder="0123456789"
                      required
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-bold text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Verified Account Name
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <input
                        type="text"
                        readOnly
                        value={accountName}
                        placeholder={
                          isResolving
                            ? "Verifying NUBAN with Paystack..."
                            : "Account name will appear automatically"
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
                      />
                      {isResolving && (
                        <span className="absolute right-3">
                          <Loader2 className="h-4 w-4 animate-spin text-[#087F5B]" />
                        </span>
                      )}
                      {!isResolving && accountName && (
                        <span className="absolute right-3 text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#087F5B]" />
                  <span>Double-entry ledger entry will be recorded in PLATFORM_COMMISSION_REVENUE.</span>
                </div>

                {/* Actions */}
                <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setIsOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting || !isSufficientBalance || !accountName || isResolving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#066347] disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Disbursing via Paystack...</span>
                      </>
                    ) : (
                      <>
                        <Landmark className="h-3.5 w-3.5" />
                        <span>Disburse ₦{numericAmount.toLocaleString()}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}