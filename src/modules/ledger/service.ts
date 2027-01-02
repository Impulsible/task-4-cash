// src/modules/ledger/service.ts
import { db } from "@/db";
import {
  ledgerAccounts,
  ledgerEntries,
  payments,
  commissions,
  refunds,
  payouts,
  walletAccounts,
  bookings,
  tasks,
  bookingEvents,
  notifications,
  disputes,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

// ─── SYSTEM ACCOUNT CODES ───
export const CODE_PAYSTACK_ASSET = "PAYSTACK_ASSET_ACCOUNT";
export const CODE_FLUTTERWAVE_ASSET = "FLUTTERWAVE_ASSET_ACCOUNT";
export const CODE_ESCROW_LIABILITY = "ESCROW_VAULT_LIABILITY";
export const CODE_PLATFORM_REVENUE = "PLATFORM_COMMISSION_REVENUE";

/**
 * 1. Helper: Ensure System Ledger Accounts Exist
 */
export async function getOrCreateSystemAccount(
  code: string,
  name: string,
  type: "asset" | "liability" | "equity" | "revenue" | "expense",
  category:
    | "customer_payment"
    | "provider_fee"
    | "platform_commission"
    | "tasker_earnings"
    | "tasker_pending"
    | "tasker_available"
    | "tasker_reserved"
    | "refund"
    | "reversal"
    | "payout"
    | "settlement_adjustment"
) {
  const [existing] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, code))
    .limit(1);

  if (existing) return existing;

  const [account] = await db
    .insert(ledgerAccounts)
    .values({
      code,
      name,
      type,
      category,
      currency: "NGN",
      isSystem: "true",
    })
    .returning();

  return account;
}

/**
 * 2. Helper: Ensure Tasker User Wallet Account Exists
 */
export async function getOrCreateUserWalletAccount(
  userId: string,
  userName?: string
) {
  const userWalletCode = `WALLET_${userId.toUpperCase()}`;

  const [existing] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, userWalletCode))
    .limit(1);

  if (existing) return existing;

  // 1. Double-entry ledger liability account
  const [account] = await db
    .insert(ledgerAccounts)
    .values({
      code: userWalletCode,
      name: `${userName || "User"} Available Earnings`,
      type: "liability",
      category: "tasker_available",
      currency: "NGN",
      userId,
      isSystem: "false",
    })
    .returning();

  // 2. High-level wallet record if not present
  const [existingWallet] = await db
    .select()
    .from(walletAccounts)
    .where(
      and(eq(walletAccounts.userId, userId), eq(walletAccounts.type, "earnings"))
    )
    .limit(1);

  if (!existingWallet) {
    await db.insert(walletAccounts).values({
      userId,
      type: "earnings",
      currency: "NGN",
      status: "active",
    });
  }

  return account;
}

/**
 * 3. GET ACCOUNT BALANCE (Returns balance in Naira)
 */
export async function getAccountBalance(accountCode: string): Promise<number> {
  const [account] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, accountCode))
    .limit(1);

  if (!account) return 0;

  const entries = await db
    .select({
      direction: ledgerEntries.direction,
      amount: ledgerEntries.amount,
    })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.accountId, account.id));

  const isCreditNormal = ["liability", "equity", "revenue"].includes(account.type);

  let balanceKobo = 0;
  for (const entry of entries) {
    if (entry.direction === "credit") {
      balanceKobo += isCreditNormal ? entry.amount : -entry.amount;
    } else if (entry.direction === "debit") {
      balanceKobo += isCreditNormal ? -entry.amount : entry.amount;
    }
  }

  const finalKobo = Math.max(0, balanceKobo);
  return finalKobo / 100;
}

/**
 * 4. ESCROW DEPOSIT: Holds the Client's Payment in the Escrow Vault
 */
export async function recordEscrowDeposit({
  bookingId,
  customerId,
  amountInNaira,
  provider = "paystack",
  providerReference,
}: {
  bookingId: string;
  customerId: string;
  amountInNaira: number;
  provider?: "paystack" | "flutterwave";
  providerReference?: string;
}) {
  const amountInKobo = Math.round(amountInNaira * 100);
  const platformFeeKobo = Math.round(amountInKobo * 0.1); // 10% platform cut
  const reference =
    providerReference ||
    `PAY-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const transactionId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    // A. Update existing pending payment or insert if missing
    let payment;
    const [existingPayment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.reference, reference))
      .limit(1);

    if (existingPayment) {
      const [updated] = await tx
        .update(payments)
        .set({
          status: "successful",
          paidAt: new Date(),
          providerReference: providerReference || existingPayment.providerReference,
          platformCommission: platformFeeKobo,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, existingPayment.id))
        .returning();
      payment = updated;
    } else {
      const [inserted] = await tx
        .insert(payments)
        .values({
          reference,
          bookingId,
          customerId,
          amount: amountInKobo,
          currency: "NGN",
          provider,
          providerReference: providerReference || reference,
          platformCommission: platformFeeKobo,
          status: "successful",
          paidAt: new Date(),
          metadata: {
            bookingId,
            amountInNaira,
            stage: "escrow_deposit",
          },
        })
        .returning();
      payment = inserted;
    }

    // B. Ensure Clearing Asset Account Exists for Provider
    const assetCode =
      provider === "flutterwave" ? CODE_FLUTTERWAVE_ASSET : CODE_PAYSTACK_ASSET;
    const assetName =
      provider === "flutterwave"
        ? "Flutterwave Clearing Account"
        : "Paystack Clearing Account";

    const gatewayAssetAccount = await getOrCreateSystemAccount(
      assetCode,
      assetName,
      "asset",
      "customer_payment"
    );

    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "customer_payment"
    );

    // C. Double-Entry: DEBIT Gateway Clearing Asset (Asset increases: Cash enters gateway)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: gatewayAssetAccount.id,
      direction: "debit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Escrow deposit via ${provider} for booking #${bookingId.slice(0, 8)}`,
      reference,
    });

    // D. Double-Entry: CREDIT Escrow Holding Vault (Liability increases: Platform holds cash)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: escrowHoldingAccount.id,
      direction: "credit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Funds locked in escrow vault for booking #${bookingId.slice(0, 8)}`,
      reference,
    });

    // E. Update Booking Status -> confirmed (Escrow Funded)
    await tx
      .update(bookings)
      .set({
        status: "confirmed",
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // F. Record Booking Audit Event
    try {
      await tx.insert(bookingEvents).values({
        bookingId,
        actorId: customerId,
        eventType: "booking.escrow_funded",
        description: `₦${amountInNaira.toLocaleString()} deposited into escrow vault via ${provider}. Reference: ${reference}`,
        metadata: { paymentId: payment.id, reference, amountInNaira, provider },
      });
    } catch (e) {
      console.warn("[LEDGER_DEPOSIT_EVENT_WARN]:", e);
    }

    return payment;
  });
}

/**
 * 5. ESCROW SETTLEMENT: 90% to Tasker Wallet, 10% to Platform Revenue
 * Triggered after both client and tasker confirm completion
 */
export async function recordEscrowSettlement(
  bookingId: string,
  actorId?: string | null
) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) throw new Error("Booking not found");

  // Idempotency: If already completed, do not double-credit/debit
  if (booking.status === "completed") {
    return { success: true, alreadySettled: true };
  }

  const [payment] = await db
    .select()
    .from(payments)
    .where(
      and(eq(payments.bookingId, bookingId), eq(payments.status, "successful"))
    )
    .limit(1);

  const totalKobo = payment
    ? payment.amount
    : Math.round(Number(booking.agreedPrice || 0) * 100);

  // 10% Platform Commission Fee, 90% Net Tasker Payout
  const platformFeeKobo = Math.round(totalKobo * 0.1);
  const taskerNetKobo = totalKobo - platformFeeKobo;

  const transactionId = crypto.randomUUID();
  const settlementRef = `SETTLE-${booking.id.slice(0, 8).toUpperCase()}`;

  return await db.transaction(async (tx) => {
    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "customer_payment"
    );

    const platformRevenueAccount = await getOrCreateSystemAccount(
      CODE_PLATFORM_REVENUE,
      "Platform 10% Escrow Commission",
      "revenue",
      "platform_commission"
    );

    const taskerWalletAccount = await getOrCreateUserWalletAccount(
      booking.taskerId,
      "Tasker"
    );

    // 1. DEBIT Escrow Liability (Clears holding vault: -100%)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: escrowHoldingAccount.id,
      direction: "debit",
      amount: totalKobo,
      currency: "NGN",
      description: `Escrow released for booking #${booking.id.slice(0, 8)}`,
      reference: settlementRef,
    });

    // 2. CREDIT Tasker Wallet (Tasker's 90% available earnings: +90%)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: taskerWalletAccount.id,
      direction: "credit",
      amount: taskerNetKobo,
      currency: "NGN",
      description: `90% Net payout for completed booking #${booking.id.slice(0, 8)}`,
      reference: settlementRef,
    });

    // 3. CREDIT Platform Revenue (Platform's 10% commission: +10%)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: platformRevenueAccount.id,
      direction: "credit",
      amount: platformFeeKobo,
      currency: "NGN",
      description: `10% Platform commission on booking #${booking.id.slice(0, 8)}`,
      reference: settlementRef,
    });

    // 4. Record Commission entry
    if (payment) {
      await tx.insert(commissions).values({
        paymentId: payment.id,
        bookingId: booking.id,
        rate: "0.10",
        amount: platformFeeKobo,
        currency: "NGN",
      });
    }

    // 5. Update Booking to completed
    await tx
      .update(bookings)
      .set({
        status: "completed",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id));

    if (booking.taskId) {
      await tx
        .update(tasks)
        .set({ status: "completed", updatedAt: new Date() })
        .where(eq(tasks.id, booking.taskId));
    }

    // 6. Log Settlement Audit Event (actorId must be a valid UUID or null)
    try {
      await tx.insert(bookingEvents).values({
        bookingId: booking.id,
        actorId: actorId || null,
        eventType: "booking.payout_released",
        description: `Escrow settlement complete: ₦${(
          taskerNetKobo / 100
        ).toLocaleString()} credited to tasker wallet. ₦${(
          platformFeeKobo / 100
        ).toLocaleString()} platform commission retained.`,
        metadata: {
          totalNaira: totalKobo / 100,
          taskerNetNaira: taskerNetKobo / 100,
          platformFeeNaira: platformFeeKobo / 100,
        },
      });
    } catch (eventErr) {
      console.warn("[LEDGER_SETTLEMENT_EVENT_WARN]:", eventErr);
    }

    // 7. Notify Tasker
    try {
      await tx.insert(notifications).values({
        userId: booking.taskerId,
        title: "Payment Cleared to Wallet! 💰",
        body: `₦${(
          taskerNetKobo / 100
        ).toLocaleString()} (90%) has been added to your earnings and is ready for bank withdrawal!`,
        type: "payout_processed",
        data: { bookingId: booking.id, amount: taskerNetKobo / 100 },
        isRead: false,
      });
    } catch (notifErr) {
      console.warn("[LEDGER_SETTLEMENT_NOTIF_WARN]:", notifErr);
    }

    return {
      success: true,
      settlementRef,
      taskerNetNaira: taskerNetKobo / 100,
      platformFeeNaira: platformFeeKobo / 100,
    };
  });
}

/**
 * 6. ESCROW REFUND: Reverses Escrow Vault Liability Back to Customer
 */
export async function recordEscrowRefund({
  bookingId,
  actorId,
  reason = "Booking cancelled by client",
}: {
  bookingId: string;
  actorId?: string | null;
  reason?: string;
}) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) throw new Error("Booking not found");

  const [payment] = await db
    .select()
    .from(payments)
    .where(
      and(eq(payments.bookingId, bookingId), eq(payments.status, "successful"))
    )
    .limit(1);

  const amountInKobo = payment
    ? payment.amount
    : Math.round(Number(booking.agreedPrice || 0) * 100);

  const amountInNaira = amountInKobo / 100;
  const provider =
    (payment?.provider as "paystack" | "flutterwave") || "paystack";
  const transactionId = crypto.randomUUID();
  const refundReference = `REFUND-${booking.id.slice(0, 8).toUpperCase()}-${Date.now().toString().slice(-4)}`;

  return await db.transaction(async (tx) => {
    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "customer_payment"
    );

    const assetCode =
      provider === "flutterwave" ? CODE_FLUTTERWAVE_ASSET : CODE_PAYSTACK_ASSET;
    const assetName =
      provider === "flutterwave"
        ? "Flutterwave Clearing Account"
        : "Paystack Clearing Account";

    const gatewayAssetAccount = await getOrCreateSystemAccount(
      assetCode,
      assetName,
      "asset",
      "customer_payment"
    );

    // 1. DEBIT Escrow Liability (Clears holding liability)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: escrowHoldingAccount.id,
      direction: "debit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Escrow refund released for cancelled booking #${booking.id.slice(0, 8)}`,
      reference: refundReference,
    });

    // 2. CREDIT Gateway Asset Account (Cash exits gateway back to client)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: gatewayAssetAccount.id,
      direction: "credit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Refund payout via ${provider} to customer`,
      reference: refundReference,
    });

    // 3. Create record in refunds table
    if (payment) {
      await tx.insert(refunds).values({
        reference: refundReference,
        paymentId: payment.id,
        amount: amountInKobo,
        currency: "NGN",
        reason,
        status: "successful",
        processedBy: actorId || null,
        processedAt: new Date(),
      });

      await tx
        .update(payments)
        .set({ status: "refunded", updatedAt: new Date() })
        .where(eq(payments.id, payment.id));
    }

    // 4. Update Booking Status -> cancelled
    await tx
      .update(bookings)
      .set({
        status: "cancelled",
        cancellationReason: reason,
        cancelledAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id));

    // 5. Reopen linked task if needed
    if (booking.taskId) {
      await tx
        .update(tasks)
        .set({
          status: "open",
          assignedToId: null,
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, booking.taskId));
    }

    // 6. Record Audit Trail Event
    try {
      await tx.insert(bookingEvents).values({
        bookingId: booking.id,
        actorId: actorId || null,
        eventType: "booking.cancelled_refunded",
        description: `Booking cancelled. ₦${amountInNaira.toLocaleString()} refunded from escrow vault. Reason: ${reason}`,
        metadata: { refundReference, amountInNaira, provider, reason },
      });
    } catch (e) {
      console.warn("[LEDGER_REFUND_EVENT_WARN]:", e);
    }

    // 7. Notify Customer & Tasker
    try {
      await tx.insert(notifications).values([
        {
          userId: booking.customerId,
          title: "Escrow Refund Initiated 🔄",
          body: `Your refund of ₦${amountInNaira.toLocaleString()} for booking #${booking.id.slice(0, 8)} has been processed.`,
          type: "escrow_refunded",
          data: { bookingId: booking.id, amountInNaira },
          isRead: false,
        },
        {
          userId: booking.taskerId,
          title: "Booking Cancelled ⚠️",
          body: `Booking #${booking.id.slice(0, 8)} was cancelled by the client. The escrow deposit has been refunded.`,
          type: "booking_cancelled",
          data: { bookingId: booking.id },
          isRead: false,
        },
      ]);
    } catch (notifErr) {
      console.warn("[LEDGER_REFUND_NOTIF_WARN]:", notifErr);
    }

    return {
      success: true,
      refundReference,
      amountRefunded: amountInNaira,
    };
  });
}

/**
 * 7. TASKER PAYOUT WITHDRAWAL: Deducts wallet balance and initiates bank settlement
 */
export async function recordPayoutWithdrawal({
  userId,
  amountInNaira,
  provider = "paystack",
  transferReference,
  bankCode,
  accountNumber,
  accountName,
}: {
  userId: string;
  amountInNaira: number;
  provider?: "paystack" | "flutterwave";
  transferReference: string;
  bankCode?: string;
  accountNumber?: string;
  accountName?: string;
}) {
  const amountInKobo = Math.round(amountInNaira * 100);
  const balance = await getUserWalletBalance(userId);

  if (balance.availableBalanceKobo < amountInKobo) {
    throw new Error(
      `Insufficient wallet balance. Available: ₦${balance.availableBalanceNaira.toLocaleString()}, Requested: ₦${amountInNaira.toLocaleString()}`
    );
  }

  const transactionId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    const taskerWalletAccount = await getOrCreateUserWalletAccount(
      userId,
      "Tasker"
    );

    const assetCode =
      provider === "flutterwave" ? CODE_FLUTTERWAVE_ASSET : CODE_PAYSTACK_ASSET;
    const assetName =
      provider === "flutterwave"
        ? "Flutterwave Clearing Account"
        : "Paystack Clearing Account";

    const gatewayAssetAccount = await getOrCreateSystemAccount(
      assetCode,
      assetName,
      "asset",
      "customer_payment"
    );

    // 1. DEBIT Tasker Wallet Account (Liability decreases)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: taskerWalletAccount.id,
      direction: "debit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Bank withdrawal payout to tasker account via ${provider}`,
      reference: transferReference,
    });

    // 2. CREDIT Gateway Asset Account (Cash leaves clearing account)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: gatewayAssetAccount.id,
      direction: "credit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Settlement transfer via ${provider}`,
      reference: transferReference,
    });

    // 3. Record in payouts table if bank details exist
    if (bankCode && accountNumber && accountName) {
      await tx.insert(payouts).values({
        reference: transferReference,
        userId,
        walletAccountId: taskerWalletAccount.id,
        amount: amountInKobo,
        currency: "NGN",
        status: "processing",
        bankCode,
        accountNumber,
        accountName,
        processedAt: new Date(),
      });
    }

    // 4. Notify Tasker
    try {
      await tx.insert(notifications).values({
        userId,
        title: "Withdrawal Processing 🏦",
        body: `Your bank withdrawal of ₦${amountInNaira.toLocaleString()} is processing. Ref: ${transferReference}`,
        type: "payout_processed",
        data: { amountInNaira, transferReference },
        isRead: false,
      });
    } catch (e) {
      console.warn("[LEDGER_WITHDRAWAL_NOTIF_WARN]:", e);
    }

    return { success: true, transferReference, amountInNaira };
  });
}

/**
 * 8. ADMIN COMMISSION WITHDRAWAL: Deducts Platform Revenue for Admin Payout
 */
export async function recordAdminCommissionWithdrawal({
  adminUserId,
  amountInNaira,
  provider = "paystack",
  transferReference,
  bankCode,
  accountNumber,
  accountName,
}: {
  adminUserId: string;
  amountInNaira: number;
  provider?: "paystack" | "flutterwave";
  transferReference: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
}) {
  const amountInKobo = Math.round(amountInNaira * 100);
  const platformBalance = await getPlatformCommissionBalance();

  if (platformBalance.availableBalanceKobo < amountInKobo) {
    throw new Error(
      `Insufficient platform revenue balance. Available: ₦${platformBalance.availableBalanceNaira.toLocaleString()}, Requested: ₦${amountInNaira.toLocaleString()}`
    );
  }

  const transactionId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    const platformRevenueAccount = await getOrCreateSystemAccount(
      CODE_PLATFORM_REVENUE,
      "Platform 10% Escrow Commission",
      "revenue",
      "platform_commission"
    );

    const assetCode =
      provider === "flutterwave" ? CODE_FLUTTERWAVE_ASSET : CODE_PAYSTACK_ASSET;
    const gatewayAssetAccount = await getOrCreateSystemAccount(
      assetCode,
      "Gateway Clearing Account",
      "asset",
      "customer_payment"
    );

    // 1. DEBIT Platform Revenue Account (Decreases retained commission)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: platformRevenueAccount.id,
      direction: "debit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Admin commission withdrawal via ${provider}`,
      reference: transferReference,
    });

    // 2. CREDIT Gateway Asset Account (Cash leaves clearing account)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: gatewayAssetAccount.id,
      direction: "credit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Admin settlement transfer via ${provider}`,
      reference: transferReference,
    });

    // 3. Record in payouts table
    await tx.insert(payouts).values({
      reference: transferReference,
      userId: adminUserId,
      walletAccountId: platformRevenueAccount.id,
      amount: amountInKobo,
      currency: "NGN",
      status: "processing",
      bankCode,
      accountNumber,
      accountName,
      processedAt: new Date(),
    });

    return { success: true, transferReference, amountInNaira };
  });
}

/**
 * 9. GET PLATFORM COMMISSION BALANCE (10% Cut Available for Admin)
 */
export async function getPlatformCommissionBalance() {
  const [account] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, CODE_PLATFORM_REVENUE))
    .limit(1);

  if (!account) {
    return { availableBalanceNaira: 0, availableBalanceKobo: 0 };
  }

  const entries = await db
    .select()
    .from(ledgerEntries)
    .where(eq(ledgerEntries.accountId, account.id));

  let balanceKobo = 0;
  for (const entry of entries) {
    if (entry.direction === "credit") {
      balanceKobo += entry.amount;
    } else if (entry.direction === "debit") {
      balanceKobo -= entry.amount;
    }
  }

  const finalKobo = Math.max(0, balanceKobo);
  return {
    availableBalanceKobo: finalKobo,
    availableBalanceNaira: finalKobo / 100,
  };
}

/**
 * 10. GET USER WALLET BALANCE (Tasker 90% Available Balance)
 */
export async function getUserWalletBalance(userId: string) {
  const userWalletCode = `WALLET_${userId.toUpperCase()}`;

  const [account] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.code, userWalletCode))
    .limit(1);

  if (!account) {
    const zero = {
      availableBalanceNaira: 0,
      availableBalanceKobo: 0,
      valueOf() {
        return 0;
      },
      toString() {
        return "0";
      },
    };
    return zero;
  }

  const entries = await db
    .select()
    .from(ledgerEntries)
    .where(eq(ledgerEntries.accountId, account.id));

  let balanceKobo = 0;
  for (const entry of entries) {
    if (entry.direction === "credit") {
      balanceKobo += entry.amount;
    } else if (entry.direction === "debit") {
      balanceKobo -= entry.amount;
    }
  }

  const finalKobo = Math.max(0, balanceKobo);
  const finalNaira = Math.max(0, balanceKobo / 100);

  return {
    availableBalanceKobo: finalKobo,
    availableBalanceNaira: finalNaira,
    valueOf() {
      return finalNaira;
    },
    toString() {
      return String(finalNaira);
    },
  };
}

/**
 * 11. PAYOUT REVERSAL: Restores funds to Wallet if Bank Transfer Fails
 */
export async function recordPayoutReversal({
  userId,
  amountInKobo,
  transferReference,
  failureReason = "Bank transfer failed or reversed by clearing system",
  provider = "paystack",
}: {
  userId: string;
  amountInKobo: number;
  transferReference: string;
  failureReason?: string;
  provider?: "paystack" | "flutterwave";
}) {
  const transactionId = crypto.randomUUID();
  const reversalRef = `REV-${transferReference}`;
  const amountInNaira = amountInKobo / 100;

  return await db.transaction(async (tx) => {
    const taskerWalletAccount = await getOrCreateUserWalletAccount(
      userId,
      "Tasker"
    );

    const assetCode =
      provider === "flutterwave" ? CODE_FLUTTERWAVE_ASSET : CODE_PAYSTACK_ASSET;
    const gatewayAssetAccount = await getOrCreateSystemAccount(
      assetCode,
      "Gateway Clearing Account",
      "asset",
      "customer_payment"
    );

    // 1. CREDIT Tasker Wallet Account (Restores user balance: +amount)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: taskerWalletAccount.id,
      direction: "credit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Reversal of failed withdrawal transfer: ${failureReason}`,
      reference: reversalRef,
    });

    // 2. DEBIT Gateway Asset Account (Restores system asset balance: +amount)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: gatewayAssetAccount.id,
      direction: "debit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Failed transfer refund via ${provider}`,
      reference: reversalRef,
    });

    // 3. Update payout status if table record exists
    await tx
      .update(payouts)
      .set({
        status: "reversed",
        failureReason,
        updatedAt: new Date(),
      })
      .where(eq(payouts.reference, transferReference));

    return { success: true, reversalRef, amountRestored: amountInNaira };
  });
}

/**
 * 12. DISPUTE SETTLEMENT: Admin Tribunal Escrow Release / Refund
 */
export async function recordDisputeSettlement({
  disputeId,
  bookingId,
  resolutionType,
  clientRefundKobo,
  taskerPayoutKobo,
  platformFeeKobo,
  adminId,
  adminNotes,
}: {
  disputeId: string;
  bookingId: string;
  resolutionType: "client_refund" | "tasker_payout" | "split";
  clientRefundKobo: number;
  taskerPayoutKobo: number;
  platformFeeKobo: number;
  adminId: string;
  adminNotes: string;
}) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) throw new Error("Booking not found for dispute settlement");

  const totalVaultKobo = clientRefundKobo + taskerPayoutKobo + platformFeeKobo;
  const transactionId = crypto.randomUUID();
  const settlementRef = `DISP-${booking.id.slice(0, 8).toUpperCase()}-${Date.now().toString().slice(-4)}`;

  return await db.transaction(async (tx) => {
    // 1. Escrow Liability Account
    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "customer_payment"
    );

    // 2. DEBIT Escrow Liability (-Total Kobo locked in vault)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: escrowHoldingAccount.id,
      direction: "debit",
      amount: totalVaultKobo,
      currency: "NGN",
      description: `Dispute tribunal escrow release: ${resolutionType}`,
      reference: settlementRef,
    });

    // 3. CREDIT Customer Wallet (if client refund awarded)
    if (clientRefundKobo > 0) {
      const clientWalletAccount = await getOrCreateUserWalletAccount(
        booking.customerId,
        "Client"
      );

      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: clientWalletAccount.id,
        direction: "credit",
        amount: clientRefundKobo,
        currency: "NGN",
        description: `Dispute refund for booking #${booking.id.slice(0, 8)}`,
        reference: settlementRef,
      });
    }

    // 4. CREDIT Tasker Wallet (if tasker payout awarded)
    if (taskerPayoutKobo > 0) {
      const taskerWalletAccount = await getOrCreateUserWalletAccount(
        booking.taskerId,
        "Tasker"
      );

      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: taskerWalletAccount.id,
        direction: "credit",
        amount: taskerPayoutKobo,
        currency: "NGN",
        description: `Dispute payout for booking #${booking.id.slice(0, 8)}`,
        reference: settlementRef,
      });
    }

    // 5. CREDIT Platform Revenue (if platform commission fee retained)
    if (platformFeeKobo > 0) {
      const platformRevenueAccount = await getOrCreateSystemAccount(
        CODE_PLATFORM_REVENUE,
        "Platform 10% Escrow Commission",
        "revenue",
        "platform_commission"
      );

      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: platformRevenueAccount.id,
        direction: "credit",
        amount: platformFeeKobo,
        currency: "NGN",
        description: `Platform fee on dispute resolution #${booking.id.slice(0, 8)}`,
        reference: settlementRef,
      });
    }

    // 6. Update dispute record
    await tx
      .update(disputes)
      .set({
        status: `resolved_${resolutionType}` as any,
        updatedAt: new Date(),
      })
      .where(eq(disputes.id, disputeId));

    // 7. Update booking status
    const nextStatus =
      resolutionType === "client_refund" ? "cancelled" : "completed";
    await tx
      .update(bookings)
      .set({
        status: nextStatus,
        completedAt: nextStatus === "completed" ? new Date() : null,
        cancelledAt: nextStatus === "cancelled" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id));

    // 8. Log Booking Audit Event
    try {
      await tx.insert(bookingEvents).values({
        bookingId: booking.id,
        actorId: adminId || null,
        eventType: "dispute.resolved",
        description: `Dispute resolved by Admin (${resolutionType}): ${adminNotes}`,
        metadata: {
          clientRefundKobo,
          taskerPayoutKobo,
          platformFeeKobo,
          adminNotes,
          resolutionType,
        },
      });
    } catch {
      // non-fatal
    }

    // 9. Notify Both Parties
    try {
      const clientRefundNaira = clientRefundKobo / 100;
      const taskerPayoutNaira = taskerPayoutKobo / 100;

      await tx.insert(notifications).values([
        {
          userId: booking.customerId,
          title: "Dispute Resolved by Admin ⚖️",
          body: `The dispute for booking #${booking.id.slice(0, 8)} was resolved (${resolutionType.replace(/_/g, " ")}). ${
            clientRefundNaira > 0
              ? `₦${clientRefundNaira.toLocaleString()} has been credited to your wallet.`
              : "See details in workspace."
          }`,
          type: "booking",
          data: { entityId: booking.id, link: `/bookings/${booking.id}` },
          isRead: false,
        },
        {
          userId: booking.taskerId,
          title: "Dispute Resolved by Admin ⚖️",
          body: `The dispute for booking #${booking.id.slice(0, 8)} was resolved (${resolutionType.replace(/_/g, " ")}). ${
            taskerPayoutNaira > 0
              ? `₦${taskerPayoutNaira.toLocaleString()} has been credited to your wallet.`
              : "See details in workspace."
          }`,
          type: "booking",
          data: { entityId: booking.id, link: `/bookings/${booking.id}` },
          isRead: false,
        },
      ]);
    } catch {
      // non-fatal
    }

    return { success: true, settlementRef };
  });
}