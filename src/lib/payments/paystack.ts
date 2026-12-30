// src/lib/payments/paystack.ts

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY || "";
const BASE_URL = "https://api.paystack.co";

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
    // Development sandbox mode if no API keys configured yet
    return {
      authorizationUrl: `${callbackUrl}&reference=${reference}&simulated=true`,
      reference,
    };
  }

  const res = await fetch(`${BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amountInKobo,
      reference,
      callback_url: callbackUrl,
      channels: ["card", "bank", "ussd", "bank_transfer"],
      metadata,
    }),
  });

  const data = await res.json();
  if (!data.status) {
    throw new Error(data.message || "Failed to initialize Paystack payment");
  }

  return {
    authorizationUrl: data.data.authorization_url as string,
    reference: data.data.reference as string,
  };
}

export async function verifyPaystackTransaction(reference: string) {
  if (!PAYSTACK_SECRET) {
    return {
      success: true,
      amountInKobo: 0,
      channel: "card",
      reference,
    };
  }

  const res = await fetch(`${BASE_URL}/transaction/verify/${reference}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
    },
  });

  const data = await res.json();
  if (!data.status || data.data.status !== "success") {
    throw new Error(data.message || "Payment verification failed");
  }

  return {
    success: true,
    amountInKobo: data.data.amount as number,
    channel: data.data.channel as string,
    reference: data.data.reference as string,
    paidAt: new Date(data.data.paid_at),
  };
}

// ── TASKER PAYOUT UTILITIES ──
export async function resolveNigerianBankAccount(
  accountNumber: string,
  bankCode: string,
) {
  if (!PAYSTACK_SECRET) {
    return { accountName: "Verified Account Holder" };
  }

  const res = await fetch(
    `${BASE_URL}/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`,
    {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    },
  );

  const data = await res.json();
  if (!data.status) {
    throw new Error(data.message || "Could not resolve bank account details");
  }

  return { accountName: data.data.account_name as string };
}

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
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      type: "nuban",
      name: accountName,
      account_number: accountNumber,
      bank_code: bankCode,
      currency: "NGN",
    }),
  });

  const data = await res.json();
  if (!data.status) {
    throw new Error(data.message || "Failed to create transfer recipient");
  }

  return { recipientCode: data.data.recipient_code as string };
}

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
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      source: "balance",
      amount: amountInKobo,
      recipient: recipientCode,
      reference,
      reason,
    }),
  });

  const data = await res.json();
  if (!data.status) {
    throw new Error(data.message || "Failed to initiate bank transfer");
  }

  return { transferCode: data.data.transfer_code as string };
}