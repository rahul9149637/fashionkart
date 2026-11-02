import { CartItem, Product, Order, User } from '../types';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000').replace(/\/$/, '');

export function assetUrl(assetPath: string) {
  if (assetPath.startsWith('http')) return assetPath;
  if (assetPath.startsWith('/src/assets')) return `${API_BASE_URL}/assets${assetPath.replace('/src/assets', '')}`;
  return `${API_BASE_URL}${assetPath}`;
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const apiError = payload?.error;
    const message = typeof apiError === 'string'
      ? apiError
      : (apiError && typeof apiError.message === 'string' ? apiError.message : payload?.message);
    throw new Error(message || 'FashionKart request failed');
  }
  return payload as T;
}

export const mobileApi = {
  products: () => request<{ data: Product[] }>('/products?limit=100'),
  login: (identity: string, password: string) => request<{ user: User; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(identity.includes('@') ? { email: identity, password } : { phone: identity, password }),
  }),
  register: (details: { name: string; phone: string; email: string; password: string }) => request<{ user: User; token: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(details),
  }),
  orders: (token: string) => request<{ orders: Order[] }>('/orders', {}, token),
  validateCoupon: (code: string, subtotal: number) => request<{ coupon: { code: string }; discountAmount: number }>('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  }),
  createPaymentOrder: (token: string, items: CartItem[], couponCode?: string) => request<{
    keyId: string;
    order: { id: string; amount: number; currency: string };
  }>('/payments/razorpay/create-order', {
    method: 'POST',
    body: JSON.stringify({ items, couponCode, receiptId: `mobile_${Date.now()}` }),
  }, token),
  verifyPayment: (payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => request('/payments/razorpay/verify', {
    method: 'POST',
    body: JSON.stringify(payment),
  }),
  placeOrder: (token: string, order: Record<string, unknown>) => request<{ order: Order }>('/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  }, token),
};
