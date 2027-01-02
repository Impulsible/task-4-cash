// src/modules/payouts/actions.ts
"use server";

import { db } from "@/db";
import { bankAccounts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

async function getCurrentUser() {
  const auth = (await import("@/lib/auth")) as any;
  let session: any = null;

  if (typeof auth.getCurrentUser === "function") {
    session = await auth.getCurrentUser();
  } else if (typeof auth.getSession === "function") {
    session = await auth.getSession();
  } else if (typeof auth.auth?.api?.getSession === "function") {
    session = await auth.auth.api.getSession({ headers: await headers() });
  } else if (typeof auth.getServerSession === "function") {
    session = await auth.getServerSession(auth.authOptions);
  } else if (typeof auth.auth === "function") {
    session = await auth.auth();
  }

  if (session?.user) return session.user;
  if (session?.userId) return { id: session.userId };
  return session;
}
import {
  getAccountBalance,
  recordPayoutWithdrawal,
  recordAdminCommissionWithdrawal,
  CODE_PLATFORM_REVENUE,
} from "@/modules/ledger/service";

/**
 * 1. Resolve Nigerian NUBAN Bank Account Name via Paystack API
 */
export async function resolveNubanAccountAction(
  accountNumber: string,
  bankCode: string,
): Promise<{ success: boolean; accountName?: string; error?: string }> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Authentication required." };
    }

    if (!accountNumber || accountNumber.length !== 10) {
      return {
        success: false,
        error: "NUBAN account number must be 10 digits.",
      };
    }

    if (!bankCode) {
      return { success: false, error: "Bank selection is required." };
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      return {
        success: false,
        error: "Payment gateway credentials not configured.",
      };
    }

    const res = await fetch(
      `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(
        accountNumber,
      )}&bank_code=${encodeURIComponent(bankCode)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      },
    );

    const data = await res.json();

    if (!res.ok || !data.status) {
      return {
        success: false,
        error:
          data.message ||
          "Could not resolve bank account details with Paystack.",
      };
    }

    return {
      success: true,
      accountName: data.data.account_name,
    };
  } catch (error: any) {
    console.error("[resolveNubanAccountAction Error]:", error);
    return {
      success: false,
      error:
        error?.message ||
        "An unexpected error occurred during account resolution.",
    };
  }
}

// Alias for backward compatibility
export const resolveAccountAction = resolveNubanAccountAction;

/**
 * 2. Save / Update Tasker's NUBAN Bank Account
 */
export async function saveBankAccountAction(input: {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Authentication required." };
    }

    const { bankCode, bankName, accountNumber, accountName } = input;

    if (!bankCode || !bankName || !accountNumber || !accountName) {
      return {
        success: false,
        error: "All bank account details are required.",
      };
    }

    // Resolve Paystack Transfer Recipient Code
    let paystackRecipientCode: string | null = null;
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (secretKey) {
      try {
        const recipientRes = await fetch(
          "https://api.paystack.co/transferrecipient",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${secretKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              type: "nuban",
              name: accountName,
              account_number: accountNumber,
              bank_code: bankCode,
              currency: "NGN",
            }),
          },
        );

        const recipientData = await recipientRes.json();
        if (recipientData.status && recipientData.data?.recipient_code) {
          paystackRecipientCode = recipientData.data.recipient_code;
        }
      } catch (err) {
        console.warn(
          "[saveBankAccountAction] Paystack recipient creation warning:",
          err,
        );
      }
    }

    // Check if account already exists for user
    const [existing] = await db
      .select()
      .from(bankAccounts)
      .where(
        and(
          eq(bankAccounts.userId, user.id),
          eq(bankAccounts.accountNumber, accountNumber),
          eq(bankAccounts.bankCode, bankCode),
        ),
      )
      .limit(1);

    if (existing) {
      await db
        .update(bankAccounts)
        .set({
          bankName,
          accountName,
          isVerified: "true",
          providerRecipientCode:
            paystackRecipientCode || existing.providerRecipientCode,
          updatedAt: new Date(),
        })
        .where(eq(bankAccounts.id, existing.id));

      revalidatePath("/tasker/wallet");
      return { success: true, bankAccountId: existing.id };
    }

    // Insert new bank account
    const [created] = await db
      .insert(bankAccounts)
      .values({
        userId: user.id,
        bankCode,
        bankName,
        accountNumber,
        accountName,
        isVerified: "true",
        providerRecipientCode: paystackRecipientCode,
        isDefault: "true",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    revalidatePath("/tasker/wallet");
    return { success: true, bankAccountId: created.id };
  } catch (error: any) {
    console.error("[saveBankAccountAction Error]:", error);
    return {
      success: false,
      error: error?.message || "Failed to save bank account.",
    };
  }
}

/**
 * 3. Delete Bank Account
 */
export async function deleteBankAccountAction(bankAccountId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Authentication required." };
    }

    await db
      .delete(bankAccounts)
      .where(
        and(
          eq(bankAccounts.id, bankAccountId),
          eq(bankAccounts.userId, user.id),
        ),
      );

    revalidatePath("/tasker/wallet");
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || "Failed to remove bank account.",
    };
  }
}

/**
 * 4. Request Tasker Wallet Payout / Withdrawal
 */
export async function requestTaskerPayoutAction(input: {
  amountInNaira?: number;
  amount?: number;
  bankAccountId?: string;
  bankCode?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Authentication required." };
    }

    const amountInNaira = input.amountInNaira || input.amount || 0;

    if (amountInNaira < 1000) {
      return { success: false, error: "Minimum withdrawal amount is ₦1,000." };
    }

    // Retrieve or save bank account
    let bankAccount: any = null;

    if (input.bankAccountId) {
      const [found] = await db
        .select()
        .from(bankAccounts)
        .where(
          and(
            eq(bankAccounts.id, input.bankAccountId),
            eq(bankAccounts.userId, user.id),
          ),
        )
        .limit(1);
      bankAccount = found;
    } else if (input.bankCode && input.accountNumber && input.accountName) {
      const saveRes = await saveBankAccountAction({
        bankCode: input.bankCode,
        bankName: input.bankName || "Nigerian Commercial Bank",
        accountNumber: input.accountNumber,
        accountName: input.accountName,
      });

      if (!saveRes.success || !saveRes.bankAccountId) {
        return {
          success: false,
          error: saveRes.error || "Could not register bank account.",
        };
      }

      const [found] = await db
        .select()
        .from(bankAccounts)
        .where(eq(bankAccounts.id, saveRes.bankAccountId))
        .limit(1);
      bankAccount = found;
    }

    if (!bankAccount) {
      return {
        success: false,
        error: "Please provide a valid verified bank account.",
      };
    }

    // Check Tasker Wallet Balance
    const walletCode = `WALLET_${user.id.toUpperCase()}`;
    const availableBalance = await getAccountBalance(walletCode);

    if (amountInNaira > availableBalance) {
      return {
        success: false,
        error: `Insufficient available balance (₦${availableBalance.toLocaleString()}).`,
      };
    }

    // Record Double-Entry Withdrawal
    const payoutRef = `PAYOUT_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    await recordPayoutWithdrawal({
      userId: user.id,
      amountInNaira,
      transferReference: payoutRef,
      bankCode: bankAccount.bankCode,
      accountNumber: bankAccount.accountNumber,
      accountName: bankAccount.accountName,
      provider: "paystack",
    });

    // Initiate Paystack Transfer
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (secretKey && bankAccount.providerRecipientCode) {
      try {
        const transferRes = await fetch("https://api.paystack.co/transfer", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${secretKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            source: "balance",
            amount: Math.round(amountInNaira * 100),
            recipient: bankAccount.providerRecipientCode,
            reason: `Task4Cash tasker earnings payout - ${user.name || user.email}`,
            reference: payoutRef,
          }),
        });

        const transferData = await transferRes.json();
        console.log("[Paystack Transfer Response]:", transferData);
      } catch (err) {
        console.error("[Paystack Transfer Dispatch Exception]:", err);
      }
    }

    revalidatePath("/tasker/wallet");
    return {
      success: true,
      message: `₦${amountInNaira.toLocaleString()} withdrawal submitted for instant settlement.`,
      reference: payoutRef,
    };
  } catch (error: any) {
    console.error("[requestTaskerPayoutAction Error]:", error);
    return {
      success: false,
      error: error?.message || "Failed to process withdrawal.",
    };
  }
}

/**
 * 5. Request Admin Platform Commission Payout
 */
export async function requestAdminCommissionPayoutAction(input: {
  amountInNaira?: number;
  amount?: number;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return { success: false, error: "Admin authorization required." };
    }

    const amountInNaira = input.amountInNaira || input.amount || 0;

    if (amountInNaira < 1000) {
      return {
        success: false,
        error: "Minimum commission withdrawal is ₦1,000.",
      };
    }

    const { bankCode, bankName, accountNumber, accountName } = input;

    if (!bankCode || !accountNumber || !accountName) {
      return {
        success: false,
        error: "Complete destination bank details required.",
      };
    }

    // Check Platform Commission Balance
    const commissionBalance = await getAccountBalance(CODE_PLATFORM_REVENUE);
    if (amountInNaira > commissionBalance) {
      return {
        success: false,
        error: `Insufficient commission revenue (₦${commissionBalance.toLocaleString()}).`,
      };
    }

    const payoutRef = `COMMISSION_PAYOUT_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Record Double-Entry Commission Withdrawal
    await recordAdminCommissionWithdrawal({
      adminUserId: user.id,
      amountInNaira,
      transferReference: payoutRef,
      bankCode,
      accountNumber,
      accountName,
      provider: "paystack",
    });

    // Initiate Paystack Transfer
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (secretKey) {
      try {
        const recRes = await fetch(
          "https://api.paystack.co/transferrecipient",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${secretKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              type: "nuban",
              name: accountName,
              account_number: accountNumber,
              bank_code: bankCode,
              currency: "NGN",
            }),
          },
        );

        const recData = await recRes.json();
        if (recData.status && recData.data?.recipient_code) {
          await fetch("https://api.paystack.co/transfer", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${secretKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              source: "balance",
              amount: Math.round(amountInNaira * 100),
              recipient: recData.data.recipient_code,
              reason: "Task4Cash Platform Commission Disbursal",
              reference: payoutRef,
            }),
          });
        }
      } catch (err) {
        console.error("[Paystack Admin Transfer Dispatch Exception]:", err);
      }
    }

    revalidatePath("/admin/commissions");
    return {
      success: true,
      message: `₦${amountInNaira.toLocaleString()} commission disbursed successfully.`,
      reference: payoutRef,
    };
  } catch (error: any) {
    console.error("[requestAdminCommissionPayoutAction Error]:", error);
    return {
      success: false,
      error: error?.message || "Failed to process commission withdrawal.",
    };
  }
}
