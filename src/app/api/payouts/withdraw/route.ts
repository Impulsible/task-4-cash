// src/app/api/payouts/withdraw/route.ts
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { recordPayoutWithdrawal, getUserWalletBalance } from "@/modules/ledger/service";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { amount, bankName, bankCode, accountNumber, accountName } = await req.json();
    const withdrawAmount = Number(amount);

    if (!withdrawAmount || withdrawAmount < 1000) {
      return NextResponse.json(
        { success: false, error: "Minimum withdrawal amount is ₦1,000" },
        { status: 400 }
      );
    }

    if (!bankName || !accountNumber || accountNumber.length < 10) {
      return NextResponse.json(
        { success: false, error: "Valid 10-digit NUBAN account and bank are required" },
        { status: 400 }
      );
    }

    // Check available balance in ledger
    const balance = await getUserWalletBalance(user.id);
    if (balance.availableBalanceNaira < withdrawAmount) {
      return NextResponse.json(
        { success: false, error: "Insufficient wallet balance" },
        { status: 400 }
      );
    }

    // Generate unique transfer reference
    const transferReference = `wth_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Record double-entry ledger debit
    const payout = await recordPayoutWithdrawal({
      userId: user.id,
      amountInNaira: withdrawAmount,
      transferReference,
      bankCode: bankCode || bankName,
      accountNumber,
      accountName,
    });

    return NextResponse.json({ success: true, payout });
  } catch (error: any) {
    console.error("Payout withdrawal error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to process withdrawal" },
      { status: 500 }
    );
  }
}