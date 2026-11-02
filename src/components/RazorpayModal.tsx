import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  X,
  CreditCard,
  Banknote,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { useFashionKart } from '../context/FashionKartContext';
import { getApiErrorMessage } from '../lib/apiError';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, callback: (response: { error?: { description?: string } }) => void) => void;
    };
  }
}

interface RazorpayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (orderId: string) => void;
}

type PaymentTab = 'online' | 'cod';
type PaymentStep = 'select' | 'success' | 'failure';

export const RazorpayModal: React.FC<RazorpayModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { pricing, cart, authToken, authUser, appliedCouponCode, completeOrder } = useFashionKart();
  const [activeTab, setActiveTab] = useState<PaymentTab>('online');
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<PaymentStep>('select');
  const [failureReason, setFailureReason] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('online');
    setStep('select');
    setIsProcessing(false);
    setFailureReason('');
  }, [isOpen]);

  if (!isOpen) return null;

  const finishSuccessfully = (orderId: string) => {
    setStep('success');
    setTimeout(() => onSuccess(orderId), 1200);
  };

  const startCashOnDelivery = async () => {
    setIsProcessing(true);
    const result = await completeOrder('COD');
    setIsProcessing(false);
    if (result.success && result.order) {
      finishSuccessfully(result.order.id);
      return;
    }
    setFailureReason(result.message);
    setStep('failure');
  };

  const startOnlinePayment = async () => {
    if (!authToken) {
      setFailureReason('Please sign in before continuing to payment.');
      setStep('failure');
      return;
    }

    setIsProcessing(true);

    try {
      const createResponse = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          items: cart,
          couponCode: appliedCouponCode,
          receiptId: `fk_${Date.now()}`,
        }),
      });
      const createPayload = await createResponse.json();
      if (!createResponse.ok || !createPayload.success) {
        throw new Error(getApiErrorMessage(createPayload, 'Unable to start Razorpay checkout'));
      }

      await new Promise<void>((resolve, reject) => {
        if (window.Razorpay) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Unable to load Razorpay Checkout'));
        document.body.appendChild(script);
      });

      if (!window.Razorpay) throw new Error('Razorpay Checkout is unavailable');

      const checkout = new window.Razorpay({
        key: createPayload.keyId,
        amount: createPayload.order.amount,
        currency: createPayload.order.currency,
        name: 'FashionKart',
        description: 'FashionKart order',
        order_id: createPayload.order.id,
        prefill: authUser
          ? { name: authUser.name, email: authUser.email, contact: authUser.phone }
          : undefined,
        theme: { color: '#2874F0' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setIsProcessing(true);
          try {
            const verifyResponse = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const verifyPayload = await verifyResponse.json();
            if (!verifyResponse.ok || !verifyPayload.success) {
              throw new Error(getApiErrorMessage(verifyPayload, 'Payment verification failed'));
            }
            const result = await completeOrder('RAZORPAY_UPI', {
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              razorpayOrderId: response.razorpay_order_id,
              order: verifyPayload.order,
            });
            if (!result.success || !result.order) throw new Error(result.message);
            setIsProcessing(false);
            finishSuccessfully(result.order.id);
          } catch (error) {
            setIsProcessing(false);
            setFailureReason(error instanceof Error ? error.message : 'Payment verification failed');
            setStep('failure');
          }
        },
      });

      checkout.on('payment.failed', response => {
        setIsProcessing(false);
        setFailureReason(response.error?.description || 'Payment was declined');
        setStep('failure');
      });

      checkout.open();
      setIsProcessing(false);
    } catch (error) {
      setIsProcessing(false);
      setFailureReason(error instanceof Error ? error.message : 'Unable to start payment');
      setStep('failure');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200/80">
        <div className="bg-gradient-to-r from-[#0b1a30] via-[#0d2240] to-[#0b1a30] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2874F0] to-indigo-600 flex items-center justify-center font-extrabold text-white text-lg shadow-lg shadow-blue-900/40">
              FK
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-slate-100 tracking-tight">FashionKart Checkout</span>
                <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded-full">
                  SECURE
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Payments processed by Razorpay</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400">Amount</span>
            <div className="text-xl font-extrabold text-emerald-400 tabular-nums">
              ₹{pricing.finalTotal.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {step === 'select' && (
          <div className="p-0">
            <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-semibold bg-slate-50">
              <button
                onClick={() => setActiveTab('online')}
                className={`flex flex-col items-center py-3 px-2 border-b-2 transition-colors ${
                  activeTab === 'online'
                    ? 'border-[#2874F0] text-[#2874F0] bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <CreditCard className="w-4 h-4 mb-1" />
                Pay Online
              </button>
              <button
                onClick={() => setActiveTab('cod')}
                className={`flex flex-col items-center py-3 px-2 border-b-2 transition-colors ${
                  activeTab === 'cod'
                    ? 'border-[#2874F0] text-[#2874F0] bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Banknote className="w-4 h-4 mb-1" />
                Cash on Delivery
              </button>
            </div>

            <div className="p-5">
              {activeTab === 'online' && (
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-950 text-xs">
                    <div className="flex items-start gap-2">
                      <Lock className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-bold">Secure Razorpay Checkout</p>
                        <p className="text-blue-700 mt-1">
                          Choose UPI, credit/debit card, net banking, or wallet on the Razorpay payment page.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600">
                    <div className="flex justify-between py-1">
                      <span>Order Total:</span>
                      <span className="font-bold text-slate-900">₹{pricing.finalTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>Payment processing:</span>
                      <span className="text-emerald-600 font-bold">Razorpay</span>
                    </div>
                  </div>

                  <button
                    disabled={isProcessing}
                    onClick={startOnlinePayment}
                    className="w-full py-3 bg-[#2874F0] text-white font-bold rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 text-sm shadow-md disabled:opacity-60"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Opening secure checkout...
                      </>
                    ) : (
                      <>Pay ₹{pricing.finalTotal.toLocaleString('en-IN')} Securely</>
                    )}
                  </button>
                </div>
              )}

              {activeTab === 'cod' && (
                <div className="space-y-4">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs">
                    <p className="font-semibold mb-1">Cash on Delivery</p>
                    <p className="text-amber-700">
                      Pay cash or UPI directly to our delivery executive when your parcel arrives. Please keep exact change ready.
                    </p>
                  </div>

                  <div className="text-xs text-slate-600">
                    <div className="flex justify-between py-1">
                      <span>Order Payable:</span>
                      <span className="font-bold text-slate-900">₹{pricing.finalTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>COD Handling Fee:</span>
                      <span className="text-emerald-600 font-bold">FREE</span>
                    </div>
                  </div>

                  <button
                    disabled={isProcessing}
                    onClick={startCashOnDelivery}
                    className="w-full py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 text-sm shadow-md disabled:opacity-60"
                  >
                    {isProcessing ? 'Confirming Order...' : 'Confirm Cash on Delivery Order'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="p-8 text-center space-y-3">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Order Confirmed!</h3>
            <p className="text-xs text-slate-500">
              Your order has been placed successfully. Redirecting to your order confirmation...
            </p>
          </div>
        )}

        {step === 'failure' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Payment Could Not Be Completed</h3>
              <p className="text-xs text-rose-600 mt-1 font-medium">{failureReason}</p>
              <p className="text-xs text-slate-400 mt-2">
                No payment was taken. You can retry or choose Cash on Delivery.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={onClose}
                className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => setStep('select')}
                className="flex-1 py-2 text-xs font-bold text-white bg-[#2874F0] rounded-lg hover:bg-blue-600"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        <div className="bg-slate-50 border-t border-slate-100 px-5 py-2.5 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Secured by Razorpay</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
