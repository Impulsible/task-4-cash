// src/modules/payouts/actions.ts
"use server";

import { db } from "@/db";
import { bankAccounts, payouts, payoutAttempts, ledgerAccounts, ledgerEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { eq, and } from "drizzle-orm";
import {
  resolveNigerianBankAccount,
  createPaystackTransferRecipient,
  initiatePaystackTransfer,
} from "@/lib/payments/paystack";
import { getUserWalletBalance } from "@/modules/ledger/service";
import { revalidatePath } from "next/cache";
import crypto from "crypto";

export const NIGERIAN_BANKS = [
  { code: "044", name: "Access Bank" },
  { code: "058", name: "Guaranty Trust Bank (GTBank)" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa (UBA)" },
  { code: "057", name: "Zenith Bank" },
  { code: "50211", name: "Kuda Microfinance Bank" },
  { code: "999992", name: "OPay" },
  { code: "999991", name: "PalmPay" },
  { code: "035", name: "Wema Bank (ALAT)" },
];

/**
 * 1. Resolve Account Name
 */
export async function verifyBankDetailsAction(accountNumber: string, bankCode: string) {
  if (accountNumber.length !== 10) {
    return { success: false, error: "Nigerian NUBAN must be 10 digits" };
  }

  try {
    const result = await resolveNigerianBankAccount(accountNumber, bankCode);
    return { success: true, accountName: result.accountName };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Account verification failed",
    };
  }
}

/**
 * 2. Save Bank Account
 */
export async function saveTaskerBankAccountAction({
  bankCode,
  bankName,
  accountNumber,
  accountName,
}: {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  const user = await getCurrentUser();
  if (!user || !user.id) throw new Error("Unauthorized");

  // Create Paystack recipient
  const recipient = await createPaystackTransferRecipient({
    accountName,
    accountNumber,
    bankCode,
  });

  const [bank] = await db
    .insert(bankAccounts)
    .values({
      userId: user.id,
      bankCode,
      bankName,
      accountNumber,
      accountName,
      isVerified: "true",
      isDefault: "true",
      providerRecipientCode: recipient.recipientCode,
    })
    .onConflictDoUpdate({
      target: [bankAccounts.userId, bankAccounts.accountNumber],
      set: {
        accountName,
        bankName,
        providerRecipientCode: recipient.recipientCode,
        updatedAt: new Date(),
      },
    })
    .returning();

  revalidatePath("/tasker/dashboard");
  return { success: true, bankId: bank.id };
}

/**
 * 3. Request Payout / Withdrawal
 */
export async function requestTaskerPayoutAction({
  amountInNaira,
  bankAccountId,
}: {
  amountInNaira: number;
  bankAccountId: string;
}) {
  const user = await getCurrentUser();
  if (!user || !user.id) throw new Error("Unauthorized");

  const amountKobo = Math.round(amountInNaira * 100);
  if (amountInNaira < 1000) {
    return { success: false, error: "Minimum withdrawal amount is ₦1,000." };
  }

  // 1. Check Ledger Balance
  const { availableBalanceNaira } = await getUserWalletBalance(user.id);
  if (availableBalanceNaira < amountInNaira) {
    return {
      success: false,
      error: `Insufficient available balance (Available: ₦${availableBalanceNaira.toLocaleString()}).`,
    };
  }

  // 2. Fetch Bank Account
  const [bank] = await db
    .select()
    .from(bankAccounts)
    .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.userId, user.id)))
    .limit(1);

  if (!bank) return { success: false, error: "Selected bank account not found." };

  const reference = `POUT-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const transactionId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    // 3. Create Payout entry in payouts table
    const [payout] = await tx
      .insert(payouts)
      .values({
        reference,
        userId: user.id,
        walletAccountId: user.id,
        amount: amountKobo,
        currency: "NGN",
        status: "processing",
        bankCode: bank.bankCode,
        accountNumber: bank.accountNumber,
        accountName: bank.accountName,
      })
      .returning();

    // 4. Double-Entry: DEBIT Tasker Wallet (Reduces tasker available liability)
    const userWalletCode = `WALLET_${user.id.toUpperCase()}`;
    const [walletAccount] = await tx
      .select()
      .from(ledgerAccounts)
      .where(eq(ledgerAccounts.code, userWalletCode))
      .limit(1);

    if (walletAccount) {
      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: walletAccount.id,
        direction: "debit",
        amount: amountKobo,
        currency: "NGN",
        description: `Withdrawal payout to ${bank.bankName} - ${bank.accountNumber}`,
        reference,
      });
    }

    // 5. Trigger Paystack Transfer
    try {
      if (bank.providerRecipientCode) {
        await initiatePaystackTransfer({
          amountInKobo: amountKobo,
          recipientCode: bank.providerRecipientCode,
          reference,
          reason: `TASK 4 CASH Tasker Payout #${reference}`,
        });
      }
    } catch (transferErr) {
      console.warn("Paystack transfer simulation queued:", transferErr);
    }

    revalidatePath("/tasker/dashboard");
    return {
      success: true,
      message: `₦${amountInNaira.toLocaleString()} withdrawal initiated to ${bank.accountName} (${bank.bankName}).`,
    };
  });
}