import React, { useState } from 'react';
import {
  ShieldCheck,
  X,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useFashionKart } from '../context/FashionKartContext';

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

export const RazorpayModal: React.FC<RazorpayModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { pricing, cart, authToken, appliedCouponCode, completeOrder } = useFashionKart();
  const [activeTab, setActiveTab] = useState<'upi' | 'card' | 'netbanking' | 'cod'>('upi');
  
  // UPI State
  const [upiId, setUpiId] = useState('success@razorpay');
  const [selectedUpiApp, setSelectedUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'other'>('gpay');

  // Card State
  const [cardNumber, setCardNumber] = useState('4111 1111 1111 1111');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');
  const [cardHolder, setCardHolder] = useState('Rahul Sharma');

  // Netbanking State
  const [selectedBank, setSelectedBank] = useState('HDFC');

  // Processing & Simulation State
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'select' | 'success' | 'failure'>('select');
  const [failureReason, setFailureReason] = useState<string>('');

  if (!isOpen) return null;

  const handleQuickFillUPI = (vpa: string) => {
    setUpiId(vpa);
  };

  const handleQuickFillCard = () => {
    setCardNumber('4111 1111 1111 1111');
    setCardExpiry('10/28');
    setCardCvv('789');
    setCardHolder('Rahul Sharma');
  };

  const triggerPaymentProcessing = async (method: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING' | 'COD') => {
    setIsProcessing(true);
    if (method === 'COD') {
      const res = await completeOrder('COD');
      setIsProcessing(false);
      if (res.success && res.order) {
        setStep('success');
        setTimeout(() => onSuccess(res.order!.id), 1200);
      } else {
        setFailureReason(res.message);
        setStep('failure');
      }
      return;
    }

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
        throw new Error(createPayload.error || 'Unable to start Razorpay checkout');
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
        prefill: { name: cardHolder },
        theme: { color: '#2874F0' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyResponse = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const verifyPayload = await verifyResponse.json();
            if (!verifyResponse.ok || !verifyPayload.success) {
              throw new Error(verifyPayload.error || 'Payment verification failed');
            }
            const result = await completeOrder(method, {
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              razorpayOrderId: response.razorpay_order_id,
            });
            if (!result.success || !result.order) throw new Error(result.message);
            setIsProcessing(false);
            setStep('success');
            setTimeout(() => onSuccess(result.order!.id), 1200);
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
        
        {/* Razorpay Brand Header */}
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
              <p className="text-xs text-slate-400 mt-0.5">Powered by Razorpay · HMAC-SHA256 Verified</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400">Amount</span>
            <div className="text-xl font-extrabold text-emerald-400 tabular-nums">
              ₹{pricing.finalTotal.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Modal Body */}
        {step === 'select' && (
          <div className="p-0">
            {/* Payment Method Switcher Tabs */}
            <div className="grid grid-cols-4 border-b border-slate-200 text-xs font-semibold bg-slate-50">
              <button
                onClick={() => setActiveTab('upi')}
                className={`flex flex-col items-center py-3 px-2 border-b-2 transition-colors ${
                  activeTab === 'upi'
                    ? 'border-[#2874F0] text-[#2874F0] bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-4 h-4 mb-1" />
                UPI / QR
              </button>
              <button
                onClick={() => setActiveTab('card')}
                className={`flex flex-col items-center py-3 px-2 border-b-2 transition-colors ${
                  activeTab === 'card'
                    ? 'border-[#2874F0] text-[#2874F0] bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <CreditCard className="w-4 h-4 mb-1" />
                Cards
              </button>
              <button
                onClick={() => setActiveTab('netbanking')}
                className={`flex flex-col items-center py-3 px-2 border-b-2 transition-colors ${
                  activeTab === 'netbanking'
                    ? 'border-[#2874F0] text-[#2874F0] bg-white font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4 mb-1" />
                Net Banking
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
                Cash on Del
              </button>
            </div>

            <div className="p-5">
              {/* Tab 1: UPI */}
              {activeTab === 'upi' && (
                <div className="space-y-4">
                  <div className="text-xs text-slate-500 font-medium">Select Instant UPI Provider:</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'gpay', name: 'Google Pay', icon: '🟢 GPay' },
                      { id: 'phonepe', name: 'PhonePe', icon: '🟣 PhonePe' },
                      { id: 'paytm', name: 'Paytm', icon: '🔵 Paytm' },
                    ].map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => setSelectedUpiApp(app.id as any)}
                        className={`p-2.5 rounded-lg border text-xs font-semibold text-center transition-all ${
                          selectedUpiApp === app.id
                            ? 'border-[#2874F0] bg-blue-50/50 text-[#2874F0] ring-1 ring-[#2874F0]'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {app.icon}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      UPI ID / VPA
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. mobile@upi or success@razorpay"
                        className="w-full text-xs px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleQuickFillUPI('success@razorpay')}
                        className="absolute right-2 top-2 text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-semibold hover:bg-blue-100"
                      >
                        Auto-Fill
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Test simulation: Enter <code className="text-slate-700 font-bold">success@razorpay</code> for automatic approval.
                    </p>
                  </div>

                  <div className="pt-2">
                    <button
                      disabled={isProcessing}
                      onClick={() => triggerPaymentProcessing('RAZORPAY_UPI')}
                      className="w-full py-3 bg-[#2874F0] text-white font-bold rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
                    >
                      {isProcessing ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" /> Verifying UPI with NPCI...
                        </>
                      ) : (
                        <>Pay ₹{pricing.finalTotal.toLocaleString('en-IN')}</>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Cards */}
              {activeTab === 'card' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-700">Card Number</label>
                    <button
                      type="button"
                      onClick={handleQuickFillCard}
                      className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-semibold hover:bg-blue-100"
                    >
                      Fill Test Card
                    </button>
                  </div>

                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4111 1111 1111 1111"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono tracking-wider"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                      <input
                        type="password"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="123"
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Name on Card
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Cardholder Name"
                      className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    disabled={isProcessing}
                    onClick={() => triggerPaymentProcessing('RAZORPAY_CARD')}
                    className="w-full mt-2 py-3 bg-[#2874F0] text-white font-bold rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Communicating with Card Network...
                      </>
                    ) : (
                      <>Pay ₹{pricing.finalTotal.toLocaleString('en-IN')}</>
                    )}
                  </button>
                </div>
              )}

              {/* Tab 3: Net Banking */}
              {activeTab === 'netbanking' && (
                <div className="space-y-4">
                  <div className="text-xs text-slate-500 font-medium">Popular Indian Banks:</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'HDFC', name: 'HDFC Bank' },
                      { id: 'SBI', name: 'State Bank of India' },
                      { id: 'ICICI', name: 'ICICI Bank' },
                      { id: 'AXIS', name: 'Axis Bank' },
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBank(b.id)}
                        className={`p-3 rounded-lg border text-xs font-semibold text-left transition-all ${
                          selectedBank === b.id
                            ? 'border-[#2874F0] bg-blue-50 text-[#2874F0] font-bold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>

                  <button
                    disabled={isProcessing}
                    onClick={() => triggerPaymentProcessing('RAZORPAY_NETBANKING')}
                    className="w-full py-3 bg-[#2874F0] text-white font-bold rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Redirecting to {selectedBank}...
                      </>
                    ) : (
                      <>Authorize & Pay with {selectedBank}</>
                    )}
                  </button>
                </div>
              )}

              {/* Tab 4: Cash On Delivery (COD) */}
              {activeTab === 'cod' && (
                <div className="space-y-4">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs">
                    <p className="font-semibold mb-1">Cash on Delivery Verification</p>
                    <p className="text-amber-700">
                      Pay cash or UPI directly to our delivery executive when your parcel arrives. Please keep exact change ready.
                    </p>
                  </div>

                  <div className="text-xs text-slate-600">
                    <div className="flex justify-between py-1">
                      <span>Order Payable:</span>
                      <span className="font-bold text-slate-900">₹{pricing.finalTotal}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>COD Handling Fee:</span>
                      <span className="text-emerald-600 font-bold">FREE</span>
                    </div>
                  </div>

                  <button
                    disabled={isProcessing}
                    onClick={() => triggerPaymentProcessing('COD')}
                    className="w-full py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
                  >
                    {isProcessing ? 'Confirming Order...' : 'Confirm Cash on Delivery Order'}
                  </button>
                </div>
              )}

            </div>
          </div>
        )}

        {/* Step: Success Animation */}
        {step === 'success' && (
          <div className="p-8 text-center space-y-3">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Payment Captured Successfully!</h3>
            <p className="text-xs text-slate-500">
              Your signature has been cryptographically verified on the FashionKart server. Redirecting to your order confirmation...
            </p>
          </div>
        )}

        {/* Step: Failure Screen */}
        {step === 'failure' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Payment Could Not Be Processed</h3>
              <p className="text-xs text-rose-600 mt-1 font-medium">{failureReason}</p>
              <p className="text-xs text-slate-400 mt-2">
                No money was deducted. You can choose another payment method or retry.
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
                Retry Payment
              </button>
            </div>
          </div>
        )}

        {/* Razorpay Footer Trust Marker */}
        <div className="bg-slate-50 border-t border-slate-100 px-5 py-2.5 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Secured by 256-Bit Razorpay Encryption</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
