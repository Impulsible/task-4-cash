// src/lib/payments/flutterwave.ts

const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY || "";
const BASE_URL = "https://api.flutterwave.com/v3";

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
    return {
      link: `${redirectUrl}?reference=${reference}&simulated=true`,
      reference,
    };
  }

  const res = await fetch(`${BASE_URL}/payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${FLW_SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tx_ref: reference,
      amount: amountInNaira,
      currency: "NGN",
      redirect_url: redirectUrl,
      payment_options: "card,mobilemoney,ussd,banktransfer",
      customer: { email },
      meta: metadata,
      customizations: {
        title: "TASK 4 CASH Escrow",
        description: "Payment into Escrow Vault",
      },
    }),
  });

  const data = await res.json();
  if (data.status !== "success") {
    throw new Error(data.message || "Flutterwave initialization failed");
  }

  return {
    link: data.data.link as string,
    reference,
  };
}

export async function verifyFlutterwaveTransaction(transactionId: string) {
  if (!FLW_SECRET) {
    return {
      success: true,
      amountInNaira: 0,
      reference: transactionId,
    };
  }

  const res = await fetch(`${BASE_URL}/transactions/${transactionId}/verify`, {
    headers: { Authorization: `Bearer ${FLW_SECRET}` },
  });

  const data = await res.json();
  if (data.status !== "success" || data.data.status !== "successful") {
    throw new Error(data.message || "Flutterwave verification failed");
  }

  return {
    success: true,
    amountInNaira: data.data.amount as number,
    reference: data.data.tx_ref as string,
    paidAt: new Date(data.data.created_at),
  };
}