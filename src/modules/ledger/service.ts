import { db } from "@/db";
import {
  ledgerAccounts,
  ledgerEntries,
  payments,
  commissions,
  refunds,
  payouts,
  walletAccounts,
  walletTransactions,
  reconciliations,
  reconciliationItems,
  bookings,
  tasks,
  bookingEvents,
  notifications,
} from "@/db/schema";
import { eq, sql, and, desc } from "drizzle-orm";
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
    | "Customer_payment"
    | "provider_fee"
    | "platform_commission"
    | "tasker_earnings"
    | "tasker_pending"
    | "tasker_available"
    | "tasker_reserved"
    | "refund"
    | "reversal"
    | "payout"
    | "settlement_adjustment",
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
 * Creates both the double-entry ledger account and customer/earnings wallet record.
 */
export async function getOrCreateUserWalletAccount(userId: string, userName?: string) {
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
      name: `${userName || "Tasker"} Available Earnings`,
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
    .where(and(eq(walletAccounts.userId, userId), eq(walletAccounts.type, "earnings")))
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
 * 3. ESCROW DEPOSIT: Holds the Client's Payment in the Escrow Vault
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
  const reference = `PAY-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const transactionId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    // A. Create record in payments table
    const [payment] = await tx
      .insert(payments)
      .values({
        reference,
        bookingId,
        CustomerId: customerId,
        amount: amountInKobo,
        currency: "NGN",
        provider,
        providerReference: providerReference || reference,
        status: "successful",
        paidAt: new Date(),
        metadata: {
          bookingId,
          amountInNaira,
          stage: "escrow_deposit",
        },
      })
      .returning();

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
      "Customer_payment",
    );

    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "Customer_payment",
    );

    // C. Double-Entry: DEBIT Gateway Clearing Asset (Asset increases)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: gatewayAssetAccount.id,
      direction: "debit",
      amount: amountInKobo,
      currency: "NGN",
      description: `Escrow deposit via ${provider} for booking #${bookingId.slice(0, 8)}`,
      reference,
    });

    // D. Double-Entry: CREDIT Escrow Holding Vault (Liability increases)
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
    await tx.insert(bookingEvents).values({
      bookingId,
      actorId: customerId,
      eventType: "booking.escrow_funded",
      description: `₦${amountInNaira.toLocaleString()} deposited into escrow vault via ${provider}. Reference: ${reference}`,
      metadata: { paymentId: payment.id, reference, amountInNaira, provider },
    });

    return payment;
  });
}

/**
 * 4. ESCROW SETTLEMENT: 90% to Tasker Wallet, 10% to Platform Revenue
 */
export async function recordEscrowSettlement(bookingId: string) {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) throw new Error("Booking not found");

  const [payment] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.bookingId, bookingId), eq(payments.status, "successful")))
    .limit(1);

  const totalKobo = payment ? payment.amount : Math.round(Number(booking.agreedPrice || 0) * 100);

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
      "Customer_payment",
    );

    const platformRevenueAccount = await getOrCreateSystemAccount(
      CODE_PLATFORM_REVENUE,
      "Platform 10% Escrow Commission",
      "revenue",
      "platform_commission",
    );

    const taskerWalletAccount = await getOrCreateUserWalletAccount(
      booking.taskerId,
      "Tasker",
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

    // 5. Update Task and Booking to completed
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

    // 6. Log Settlement Audit Event
    await tx.insert(bookingEvents).values({
      bookingId: booking.id,
      actorId: "system",
      eventType: "booking.payout_released",
      description: `Escrow settlement complete: ₦${(taskerNetKobo / 100).toLocaleString()} credited to tasker wallet. ₦${(platformFeeKobo / 100).toLocaleString()} platform commission retained.`,
      metadata: {
        totalNaira: totalKobo / 100,
        taskerNetNaira: taskerNetKobo / 100,
        platformFeeNaira: platformFeeKobo / 100,
      },
    });

    // 7. Notify Tasker
    await tx.insert(notifications).values({
      userId: booking.taskerId,
      title: "Payment Cleared to Wallet! 💰",
      body: `₦${(taskerNetKobo / 100).toLocaleString()} has been added to your available earnings balance!`,
      type: "payout_processed",
      data: { bookingId: booking.id, amount: taskerNetKobo / 100 },
      isRead: false,
    });
  });
}

/**
 * 5. ESCROW REFUND: Reverses Escrow Vault Liability Back to Customer
 */
export async function recordEscrowRefund({
  bookingId,
  actorId,
  reason = "Booking cancelled by client",
}: {
  bookingId: string;
  actorId: string;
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
    .where(and(eq(payments.bookingId, bookingId), eq(payments.status, "successful")))
    .limit(1);

  const amountInKobo = payment
    ? payment.amount
    : Math.round(Number(booking.agreedPrice || 0) * 100);

  const amountInNaira = amountInKobo / 100;
  const provider = (payment?.provider as "paystack" | "flutterwave") || "paystack";
  const transactionId = crypto.randomUUID();
  const refundReference = `REFUND-${booking.id.slice(0, 8).toUpperCase()}-${Date.now().toString().slice(-4)}`;

  return await db.transaction(async (tx) => {
    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "Customer_payment",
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
      "Customer_payment",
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
        processedBy: actorId,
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
    await tx.insert(bookingEvents).values({
      bookingId: booking.id,
      actorId,
      eventType: "booking.cancelled_refunded",
      description: `Booking cancelled. ₦${amountInNaira.toLocaleString()} refunded from escrow vault. Reason: ${reason}`,
      metadata: { refundReference, amountInNaira, provider, reason },
    });

    // 7. Notify Customer
    await tx.insert(notifications).values({
      userId: booking.customerId,
      title: "Escrow Refund Initiated 🔄",
      body: `Your refund of ₦${amountInNaira.toLocaleString()} for booking #${booking.id.slice(0, 8)} has been processed.`,
      type: "escrow_refunded",
      data: { bookingId: booking.id, amountInNaira },
      isRead: false,
    });

    // 8. Notify Tasker
    await tx.insert(notifications).values({
      userId: booking.taskerId,
      title: "Booking Cancelled ⚠️",
      body: `Booking #${booking.id.slice(0, 8)} was cancelled by the client. The escrow deposit has been refunded.`,
      type: "booking_cancelled",
      data: { bookingId: booking.id },
      isRead: false,
    });

    return {
      success: true,
      refundReference,
      amountRefunded: amountInNaira,
    };
  });
}

/**
 * 6. TASKER PAYOUT WITHDRAWAL: Deducts wallet balance and initiates bank settlement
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
      `Insufficient wallet balance. Available: ₦${balance.availableBalanceNaira.toLocaleString()}, Requested: ₦${amountInNaira.toLocaleString()}`,
    );
  }

  const transactionId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    const taskerWalletAccount = await getOrCreateUserWalletAccount(userId, "Tasker");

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
      "Customer_payment",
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
    await tx.insert(notifications).values({
      userId,
      title: "Withdrawal Processing 🏦",
      body: `Your bank withdrawal of ₦${amountInNaira.toLocaleString()} is processing. Ref: ${transferReference}`,
      type: "payout_processed",
      data: { amountInNaira, transferReference },
      isRead: false,
    });

    return { success: true, transferReference, amountInNaira };
  });
}

/**
 * 7. PAYOUT REVERSAL: Restores funds to Tasker Wallet if Bank Transfer Fails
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
    const taskerWalletAccount = await getOrCreateUserWalletAccount(userId, "Tasker");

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
      "Customer_payment",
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

    // 4. Notify Tasker
    await tx.insert(notifications).values({
      userId,
      title: "Withdrawal Failed - Funds Restored ⚠️",
      body: `Your bank transfer of ₦${amountInNaira.toLocaleString()} could not be delivered (${failureReason}). Funds are back in your wallet.`,
      type: "payout_reversed",
      data: { amountInNaira, transferReference, failureReason },
      isRead: false,
    });

    return { success: true, reversalRef, amountRestored: amountInNaira };
  });
}

/**
 * 8. DISPUTE SETTLEMENT: Executes Binding Double-Entry Dispute Allocation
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

  if (!booking) throw new Error("Booking not found");

  const totalVaultKobo = clientRefundKobo + taskerPayoutKobo + platformFeeKobo;
  const transactionId = crypto.randomUUID();
  const disputeRef = `DISP-${disputeId.slice(0, 8).toUpperCase()}-${Date.now().toString().slice(-4)}`;

  return await db.transaction(async (tx) => {
    const escrowHoldingAccount = await getOrCreateSystemAccount(
      CODE_ESCROW_LIABILITY,
      "Client Escrow Vault Liability",
      "liability",
      "Customer_payment",
    );

    const platformRevenueAccount = await getOrCreateSystemAccount(
      CODE_PLATFORM_REVENUE,
      "Platform 10% Escrow Commission",
      "revenue",
      "platform_commission",
    );

    const taskerWalletAccount = await getOrCreateUserWalletAccount(
      booking.taskerId,
      "Tasker",
    );

    const customerWalletAccount = await getOrCreateUserWalletAccount(
      booking.customerId,
      "Client",
    );

    // 1. DEBIT Escrow Liability for total locked amount (Clears Vault)
    await tx.insert(ledgerEntries).values({
      transactionId,
      accountId: escrowHoldingAccount.id,
      direction: "debit",
      amount: totalVaultKobo,
      currency: "NGN",
      description: `Dispute settlement for booking #${booking.id.slice(0, 8)}: ${adminNotes}`,
      reference: disputeRef,
    });

    // 2. CREDIT Client Wallet (if refund awarded)
    if (clientRefundKobo > 0) {
      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: customerWalletAccount.id,
        direction: "credit",
        amount: clientRefundKobo,
        currency: "NGN",
        description: `Dispute refund credit for booking #${booking.id.slice(0, 8)}`,
        reference: disputeRef,
      });
    }

    // 3. CREDIT Tasker Wallet (if payout awarded)
    if (taskerPayoutKobo > 0) {
      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: taskerWalletAccount.id,
        direction: "credit",
        amount: taskerPayoutKobo,
        currency: "NGN",
        description: `Dispute payout credit for booking #${booking.id.slice(0, 8)}`,
        reference: disputeRef,
      });
    }

    // 4. CREDIT Platform Commission Revenue (if commission retained)
    if (platformFeeKobo > 0) {
      await tx.insert(ledgerEntries).values({
        transactionId,
        accountId: platformRevenueAccount.id,
        direction: "credit",
        amount: platformFeeKobo,
        currency: "NGN",
        description: `Platform fee on resolved dispute #${booking.id.slice(0, 8)}`,
        reference: disputeRef,
      });
    }

    // 5. Update Booking status -> completed or cancelled
    const bookingNewStatus = resolutionType === "client_refund" ? "cancelled" : "completed";
    await tx
      .update(bookings)
      .set({
        status: bookingNewStatus,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id));

    // 6. Audit log event
    await tx.insert(bookingEvents).values({
      bookingId: booking.id,
      actorId: adminId,
      eventType: "dispute.resolved",
      description: `Admin resolved dispute: ₦${(clientRefundKobo / 100).toLocaleString()} to Client, ₦${(taskerPayoutKobo / 100).toLocaleString()} to Tasker. Notes: ${adminNotes}`,
      metadata: { disputeId, disputeRef, clientRefundKobo, taskerPayoutKobo, platformFeeKobo },
    });

    // 7. Notify both parties
    await tx.insert(notifications).values([
      {
        userId: booking.customerId,
        title: "Dispute Resolved ⚖️",
        body: `Your dispute for booking #${booking.id.slice(0, 8)} was resolved. ₦${(clientRefundKobo / 100).toLocaleString()} has been credited.`,
        type: "dispute_resolved",
        data: { bookingId: booking.id, disputeId },
        isRead: false,
      },
      {
        userId: booking.taskerId,
        title: "Dispute Resolved ⚖️",
        body: `Dispute for booking #${booking.id.slice(0, 8)} was resolved. ₦${(taskerPayoutKobo / 100).toLocaleString()} has been credited to your earnings.`,
        type: "dispute_resolved",
        data: { bookingId: booking.id, disputeId },
        isRead: false,
      },
    ]);

    return { success: true, disputeRef };
  });
}

/**
 * 9. RUN AUTOMATED FINANCIAL RECONCILIATION
 * Matches gateway settlement items with internal database records.
 */
export async function runProviderReconciliation({
  provider,
  periodStart,
  periodEnd,
  providerTransactions,
  createdBy,
}: {
  provider: "paystack" | "flutterwave";
  periodStart: Date;
  periodEnd: Date;
  providerTransactions: Array<{
    reference: string;
    amountInKobo: number;
    providerReference: string;
    type: "charge" | "transfer";
  }>;
  createdBy?: string;
}) {
  const reconciliationId = crypto.randomUUID();

  return await db.transaction(async (tx) => {
    let matchedCount = 0;
    let exceptionCount = 0;

    // Create primary reconciliation batch entry
    const [reconciliation] = await tx
      .insert(reconciliations)
      .values({
        id: reconciliationId,
        provider,
        periodStart,
        periodEnd,
        status: "processing",
        totalMatched: "0",
        totalExceptions: "0",
        createdBy,
      })
      .returning();

    for (const pt of providerTransactions) {
      // Look up internal payment or payout
      const [internalPayment] = await tx
        .select()
        .from(payments)
        .where(eq(payments.reference, pt.reference))
        .limit(1);

      if (!internalPayment) {
        // Exception: Provider processed charge that is missing internally
        await tx.insert(reconciliationItems).values({
          reconciliationId,
          type: "missing",
          providerReference: pt.providerReference,
          internalReference: pt.reference,
          providerAmount: String(pt.amountInKobo),
          internalAmount: "0",
          status: "open",
          metadata: { note: "Present in gateway statement, not found in internal ledger" },
        });
        exceptionCount++;
        continue;
      }

      // Check amount match
      if (internalPayment.amount !== pt.amountInKobo) {
        await tx.insert(reconciliationItems).values({
          reconciliationId,
          type: "mismatch",
          providerReference: pt.providerReference,
          internalReference: internalPayment.reference,
          providerAmount: String(pt.amountInKobo),
          internalAmount: String(internalPayment.amount),
          status: "open",
          metadata: {
            differenceKobo: pt.amountInKobo - internalPayment.amount,
          },
        });
        exceptionCount++;
      } else {
        matchedCount++;
      }
    }

    // Finalize report status
    await tx
      .update(reconciliations)
      .set({
        status: exceptionCount === 0 ? "completed" : "exceptions_found",
        totalMatched: String(matchedCount),
        totalExceptions: String(exceptionCount),
        completedAt: new Date(),
      })
      .where(eq(reconciliations.id, reconciliationId));

    return {
      reconciliationId,
      totalMatched: matchedCount,
      totalExceptions: exceptionCount,
      status: exceptionCount === 0 ? "clean" : "discrepancies",
    };
  });
}

/**
 * 10. GET USER WALLET BALANCE (Sum of Credits - Sum of Debits)
 * Returns dual-unit object with native number coercion.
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