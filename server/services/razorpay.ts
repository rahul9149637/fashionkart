import crypto from 'crypto';

export interface RazorpayOrderResponse {
  id: string; // e.g. order_EKwx7puA5S57e4
  entity: 'order';
  amount: number; // in paise (e.g. 236400 for ₹2364)
  amount_paid: number;
  amount_due: number;
  currency: 'INR';
  receipt: string;
  status: 'created' | 'attempted' | 'paid';
  attempts: number;
  created_at: number;
}

const getRazorpayKeySecret = () => process.env.RAZORPAY_KEY_SECRET;

export function getRazorpayKeyId(): string {
  return process.env.RAZORPAY_KEY_ID || '';
}

// 1. Create a real Razorpay order on the server.
export async function createRazorpayOrder(amountRupees: number, receiptId?: string): Promise<RazorpayOrderResponse> {
  const amountPaise = Math.round(amountRupees * 100);
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();

  if (!Number.isFinite(amountRupees) || amountPaise <= 0) {
    throw new Error('A positive payment amount is required');
  }
  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials are not configured');
  }

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: (receiptId || `rcpt_${Date.now()}`).slice(0, 40),
      payment_capture: 1,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload && typeof payload === 'object' && 'error' in payload
      ? JSON.stringify(payload.error)
      : 'Razorpay order creation failed';
    throw new Error(message);
  }

  return payload as RazorpayOrderResponse;
}

// 2. Cryptographic signature verification (HMAC SHA-256)
// Generated as: hmac_sha256(order_id + "|" + razorpay_payment_id, secret)
export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  receivedSignature: string
): boolean {
  if (!orderId || !paymentId || !receivedSignature) return false;
  const keySecret = getRazorpayKeySecret();
  if (!keySecret) return false;

  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  if (generatedSignature.length !== receivedSignature.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(generatedSignature, 'utf8'),
    Buffer.from(receivedSignature, 'utf8'),
  );
}
