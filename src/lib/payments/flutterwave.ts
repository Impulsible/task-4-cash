// src/lib/payments/flutterwave.ts

const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY || "";
const BASE_URL = "https://api.flutterwave.com/v3";

function getHeaders() {
  if (!FLW_SECRET) {
    console.warn("[Flutterwave] Warning: FLUTTERWAVE_SECRET_KEY is not set in environment variables.");
  }
  return {
    Authorization: `Bearer ${FLW_SECRET}`,
    "Content-Type": "application/json",
  };
}

/**
 * 1. Initialize Real Payment Link into Escrow
 */
export async function initializeFlutterwavePayment({
  email,
  amountInNaira,
  reference,
  redirectUrl,
  metadata,
}: {
  email: string;
  amountInNaira: number;
  reference: string;
  redirectUrl: string;
  metadata?: Record<string, unknown>;
}) {
  if (!FLW_SECRET) {
    const separator = redirectUrl.includes("?") ? "&" : "?";
    return {
      link: `${redirectUrl}${separator}reference=${reference}&simulated=true&status=successful`,
      reference,
    };
  }

  const res = await fetch(`${BASE_URL}/payments`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      tx_ref: reference,
      amount: amountInNaira,
      currency: "NGN",
      redirect_url: redirectUrl,
      customer: { email },
      meta: metadata,
      customizations: {
        title: "TASK 4 CASH Escrow Vault",
        description: `Escrow payment for booking ref: ${reference}`,
      },
    }),
  });

  const data = await res.json();
  if (!res.ok || data.status !== "success") {
    throw new Error(data.message || "Flutterwave initialization failed");
  }

  return {
    link: data.data.link as string,
    reference,
  };
}

/**
 * 2. Verify Transaction by Transaction ID or TxRef
 */
export async function verifyFlutterwaveTransaction({
  transactionId,
  reference,
}: {
  transactionId?: string | null;
  reference?: string | null;
}) {
  if (!FLW_SECRET) {
    return {
      success: true,
      amountInNaira: 0,
      reference: reference || transactionId || "MOCK_REF",
      paidAt: new Date(),
    };
  }

  // Flutterwave endpoint depends on whether we have numeric ID or string tx_ref
  const endpoint = transactionId
    ? `${BASE_URL}/transactions/${encodeURIComponent(transactionId)}/verify`
    : `${BASE_URL}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference || "")}`;

  const res = await fetch(endpoint, {
    method: "GET",
    headers: getHeaders(),
  });

  const data = await res.json();
  if (!res.ok || data.status !== "success" || data.data.status !== "successful") {
    throw new Error(data.message || "Flutterwave transaction verification failed.");
  }

  return {
    success: true,
    amountInNaira: Number(data.data.amount),
    reference: data.data.tx_ref as string,
    providerReference: String(data.data.id),
    paidAt: new Date(data.data.created_at),
  };
}

/**
 * 3. Resolve Nigerian Bank Account (NUBAN Name Lookup)
 */
export async function resolveFlutterwaveBankAccount(
  accountNumber: string,
  bankCode: string
) {
  if (!FLW_SECRET) {
    return { accountName: "Verified Account Holder" };
  }

  const res = await fetch(`${BASE_URL}/accounts/resolve`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      account_number: accountNumber,
      account_bank: bankCode,
    }),
  });

  const data = await res.json();
  if (!res.ok || data.status !== "success") {
    throw new Error(data.message || "Failed to resolve Nigerian bank details via Flutterwave.");
  }

  return {
    accountName: data.data.account_name as string,
    accountNumber: data.data.account_number as string,
  };
}

/**
 * 4. Initiate Direct Bank Payout to Tasker or Admin
 */
export async function initiateFlutterwaveTransfer({
  amountInNaira,
  bankCode,
  accountNumber,
  accountName,
  reference,
  narration,
}: {
  amountInNaira: number;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  reference: string;
  narration: string;
}) {
  if (!FLW_SECRET) {
    return { transferId: `FLW_TRF_MOCK_${Date.now()}` };
  }

  const res = await fetch(`${BASE_URL}/transfers`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      account_bank: bankCode,
      account_number: accountNumber,
      amount: amountInNaira,
      narration,
      currency: "NGN",
      reference,
      beneficiary_name: accountName,
    }),
  });

  const data = await res.json();
  if (!res.ok || data.status !== "success") {
    throw new Error(data.message || "Failed to initiate Flutterwave bank payout.");
  }

  return {
    transferId: String(data.data.id),
    status: data.data.status as string,
  };
}