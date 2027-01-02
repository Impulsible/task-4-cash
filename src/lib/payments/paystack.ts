// src/lib/payments/paystack.ts

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY || "";
const BASE_URL = "https://api.paystack.co";

function getHeaders() {
  if (!PAYSTACK_SECRET) {
    console.warn("[Paystack] Warning: PAYSTACK_SECRET_KEY is not set in environment variables.");
  }
  return {
    Authorization: `Bearer ${PAYSTACK_SECRET}`,
    "Content-Type": "application/json",
  };
}

/**
 * 1. Initialize Real Card / Transfer / USSD Payment into Escrow
 */
export async function initializePaystackPayment({
  email,
  amountInKobo,
  reference,
  callbackUrl,
  metadata,
}: {
  email: string;
  amountInKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  if (!PAYSTACK_SECRET) {
    // Development fallback if keys are not added yet
    return {
      authorizationUrl: `${callbackUrl}&reference=${reference}&simulated=true`,
      reference,
    };
  }

  const res = await fetch(`${BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      email,
      amount: amountInKobo,
      reference,
      callback_url: callbackUrl,
      metadata,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.status) {
    throw new Error(data.message || "Failed to initialize Paystack transaction");
  }

  return {
    authorizationUrl: data.data.authorization_url as string,
    reference: data.data.reference as string,
  };
}

/**
 * 2. Verify Transaction after Client Completes Payment
 */
export async function verifyPaystackTransaction(reference: string) {
  if (!PAYSTACK_SECRET) {
    return {
      success: true,
      amountInKobo: 0,
      channel: "card",
      reference,
      paidAt: new Date(),
    };
  }

  const res = await fetch(`${BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`, {
    method: "GET",
    headers: getHeaders(),
  });

  const data = await res.json();
  if (!res.ok || !data.status || data.data.status !== "success") {
    throw new Error(data.message || "Paystack transaction was not successful or cannot be verified.");
  }

  return {
    success: true,
    amountInKobo: data.data.amount as number,
    channel: data.data.channel as string,
    reference: data.data.reference as string,
    paidAt: new Date(data.data.paid_at),
    gatewayResponse: data.data.gateway_response as string,
  };
}

/**
 * 3. Resolve Nigerian Bank NUBAN Account Name (Live NIP Lookup)
 */
export async function resolveNigerianBankAccount(
  accountNumber: string,
  bankCode: string,
) {
  if (!PAYSTACK_SECRET) {
    return { accountName: "Verified Account Holder" };
  }

  const res = await fetch(
    `${BASE_URL}/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
    {
      method: "GET",
      headers: getHeaders(),
    },
  );

  const data = await res.json();
  if (!res.ok || !data.status) {
    throw new Error(data.message || "Invalid bank account details. Could not resolve account name.");
  }

  return { accountName: data.data.account_name as string };
}

/**
 * 4. Create Paystack Transfer Recipient Code for Tasker or Admin
 */
export async function createPaystackTransferRecipient({
  accountName,
  accountNumber,
  bankCode,
}: {
  accountName: string;
  accountNumber: string;
  bankCode: string;
}) {
  if (!PAYSTACK_SECRET) {
    return { recipientCode: `RCP_MOCK_${Date.now()}` };
  }

  const res = await fetch(`${BASE_URL}/transferrecipient`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      type: "nuban",
      name: accountName,
      account_number: accountNumber,
      bank_code: bankCode,
      currency: "NGN",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.status) {
    throw new Error(data.message || "Failed to create bank transfer recipient.");
  }

  return { recipientCode: data.data.recipient_code as string };
}

/**
 * 5. Send Real Cash Payout from Paystack Balance to Bank Account
 */
export async function initiatePaystackTransfer({
  amountInKobo,
  recipientCode,
  reference,
  reason,
}: {
  amountInKobo: number;
  recipientCode: string;
  reference: string;
  reason: string;
}) {
  if (!PAYSTACK_SECRET) {
    return { transferCode: `TRF_MOCK_${Date.now()}` };
  }

  const res = await fetch(`${BASE_URL}/transfer`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      source: "balance",
      amount: amountInKobo,
      recipient: recipientCode,
      reference,
      reason,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.status) {
    throw new Error(data.message || "Failed to initiate bank transfer from Paystack.");
  }

  return { transferCode: data.data.transfer_code as string };
}

/**
 * 6. Helper: Check Paystack Available Balance
 */
export async function getPaystackBalance() {
  if (!PAYSTACK_SECRET) {
    return { balanceKobo: 100000000, currency: "NGN" }; // Mock 1M NGN
  }

  const res = await fetch(`${BASE_URL}/balance`, {
    method: "GET",
    headers: getHeaders(),
  });

  const data = await res.json();
  if (!res.ok || !data.status) {
    throw new Error(data.message || "Failed to fetch Paystack balance");
  }

  const ngnBalance = data.data.find((b: { currency: string }) => b.currency === "NGN");
  return {
    balanceKobo: ngnBalance ? ngnBalance.balance : 0,
    currency: "NGN",
  };
}