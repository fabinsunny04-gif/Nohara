const CASHFREE_API_VERSION = "2025-01-01";

export function getCashfreeConfig() {
  const appId = process.env.CASHFREE_APP_ID?.trim() || "";
  const secretKey = process.env.CASHFREE_SECRET_KEY?.trim() || "";
  const envMode =
    process.env.NEXT_PUBLIC_CASHFREE_ENV === "production"
      ? "production"
      : "sandbox";
  const baseUrl =
    envMode === "production"
      ? "https://api.cashfree.com/pg"
      : "https://sandbox.cashfree.com/pg";

  return { appId, secretKey, envMode, baseUrl };
}

export function isCashfreeConfigured(): boolean {
  const { appId, secretKey } = getCashfreeConfig();
  return Boolean(
    appId &&
      secretKey &&
      !appId.includes("your-cashfree") &&
      !secretKey.includes("your-cashfree")
  );
}

function getCashfreeHeaders() {
  const { appId, secretKey } = getCashfreeConfig();
  if (!appId || !secretKey) {
    throw new Error("Cashfree API credentials are not configured.");
  }
  return {
    "Content-Type": "application/json",
    "x-api-version": CASHFREE_API_VERSION,
    "x-client-id": appId,
    "x-client-secret": secretKey,
  };
}

export interface CreateCashfreeOrderInput {
  orderId: string;
  orderAmountInr: number;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  returnUrl: string;
  notifyUrl?: string;
  orderNote?: string;
}

export interface CashfreeOrderResponse {
  cf_order_id?: string | number;
  order_id: string;
  order_status: string;
  order_amount: number;
  payment_session_id: string;
}

export async function createCashfreeOrder(
  input: CreateCashfreeOrderInput
): Promise<CashfreeOrderResponse> {
  const { baseUrl } = getCashfreeConfig();
  const payload = {
    order_id: input.orderId,
    order_amount: Number(input.orderAmountInr.toFixed(2)),
    order_currency: "INR",
    customer_details: {
      customer_id: input.customerId,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      customer_email: input.customerEmail,
    },
    order_meta: {
      return_url: input.returnUrl,
      ...(input.notifyUrl ? { notify_url: input.notifyUrl } : {}),
    },
    ...(input.orderNote ? { order_note: input.orderNote } : {}),
  };

  const res = await fetch(`${baseUrl}/orders`, {
    method: "POST",
    headers: getCashfreeHeaders(),
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as CashfreeOrderResponse & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Cashfree CreateOrder failed (${res.status})`);
  }
  return data;
}

export async function fetchCashfreeOrder(orderId: string) {
  const { baseUrl } = getCashfreeConfig();
  const res = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: getCashfreeHeaders(),
  });
  const data = (await res.json()) as CashfreeOrderResponse & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Cashfree GetOrder failed (${res.status})`);
  }
  return data;
}

export interface CashfreePaymentAttempt {
  cf_payment_id?: string | number;
  payment_status?: string;
  payment_amount?: number;
  payment_group?: string;
  payment_message?: string;
  payment_method?: Record<string, unknown>;
}

export async function fetchCashfreePayments(
  orderId: string
): Promise<CashfreePaymentAttempt[]> {
  const { baseUrl } = getCashfreeConfig();
  const res = await fetch(
    `${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`,
    {
      method: "GET",
      headers: getCashfreeHeaders(),
    }
  );
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? (data as CashfreePaymentAttempt[]) : [];
}

export async function createCashfreeRefund(params: {
  orderId: string;
  refundId: string;
  refundAmount: number;
  refundNote: string;
}) {
  const { baseUrl } = getCashfreeConfig();
  const res = await fetch(
    `${baseUrl}/orders/${encodeURIComponent(params.orderId)}/refunds`,
    {
      method: "POST",
      headers: getCashfreeHeaders(),
      body: JSON.stringify({
        refund_id: params.refundId,
        refund_amount: Number(params.refundAmount.toFixed(2)),
        refund_note: params.refundNote,
      }),
    }
  );
  const data = (await res.json()) as Record<string, unknown> & {
    message?: string;
  };
  if (!res.ok) {
    throw new Error(
      (data.message as string) || `Cashfree Refund failed (${res.status})`
    );
  }
  return data;
}

export async function verifyCashfreeWebhookSignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null
): Promise<boolean> {
  if (!signature || !timestamp) return false;
  const { secretKey } = getCashfreeConfig();
  if (!secretKey) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signedPayload = encoder.encode(`${timestamp}${rawBody}`);
  const macBuffer = await crypto.subtle.sign("HMAC", key, signedPayload);
  const bytes = new Uint8Array(macBuffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const computedBase64 = btoa(binary);

  if (computedBase64.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < computedBase64.length; i++) {
    diff |= computedBase64.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}
