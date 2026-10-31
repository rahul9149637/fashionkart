import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  Minus,
  Tag,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  Check,
  MapPin,
  Gift,
  Zap,
  Truck,
  Star,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';

interface MobileCartScreenProps {
  onNavigateTab: (tab: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenRazorpay: () => void;
}

export const MobileCartScreen: React.FC<MobileCartScreenProps> = ({
  onNavigateTab,
  onSelectProduct,
  onOpenRazorpay,
}) => {
  const {
    products,
    cart,
    updateCartQuantity,
    removeFromCart,
    pricing,
    appliedCouponCode,
    applyCoupon,
    removeCoupon,
    addresses,
    selectedAddressId,
  } = useFashionKart();

  const [couponInput, setCouponInput] = useState('');
  const currentAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    applyCoupon(couponInput);
    setCouponInput('');
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-24 h-24 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-full flex items-center justify-center mb-5 shadow-inner">
          <ShoppingBag className="w-11 h-11 text-blue-500" />
        </div>
        <h2 className="text-lg font-extrabold text-slate-800">Your Cart is Empty</h2>
        <p className="text-xs text-slate-400 mt-2 max-w-xs leading-relaxed">
          Explore trending streetwear, pure cotton kurtas, denim jackets, and lifestyle sneakers.
        </p>
        <button
          onClick={() => onNavigateTab('home')}
          className="mt-6 px-8 py-3.5 bg-gradient-to-r from-[#2874F0] to-indigo-600 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-blue-300/40 hover:shadow-blue-400/50 cursor-pointer transition-all hover:scale-105 active:scale-95"
        >
          Start Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="pb-28 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div>
          <h1 className="text-sm font-extrabold text-slate-900">Shopping Cart</h1>
          <p className="text-[10px] text-slate-400 mt-0.5">{pricing.itemsCount} {pricing.itemsCount === 1 ? 'item' : 'items'} in bag</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-400">Total</p>
          <span className="text-sm font-extrabold text-slate-900 tabular-nums">â‚¹{pricing.finalTotal.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Free Delivery Progress */}
      {pricing.shipping > 0 && (
        <div className="mx-3 mt-3 bg-blue-50 border border-blue-200 rounded-2xl p-3">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-700 mb-2">
            <Truck className="w-3.5 h-3.5" />
            <span>Add â‚¹{(999 - (pricing.subtotal - pricing.discount)).toLocaleString('en-IN')} more for FREE delivery!</span>
          </div>
          <div className="w-full bg-blue-100 rounded-full h-1.5">
            <div
              className="bg-gradient-to-r from-blue-500 to-indigo-500 h-1.5 rounded-full transition-all"
              style={{ width: `${Math.min(100, ((pricing.subtotal - pricing.discount) / 999) * 100)}%` }}
            />
          </div>
        </div>
      )}
      {pricing.shipping === 0 && pricing.subtotal > 0 && (
        <div className="mx-3 mt-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center gap-2">
          <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-extrabold text-emerald-700">You've unlocked FREE delivery! ðŸŽ‰</span>
        </div>
      )}

      {/* Delivery Address */}
      <div className="bg-white mx-0 mt-3 p-3.5 border-y border-slate-200/80 flex items-center justify-between">
        <div className="flex items-start gap-2.5 max-w-[80%]">
          <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-slate-800">{currentAddress?.recipientName}</span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">
                {currentAddress?.type}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {currentAddress?.streetAddress}, {currentAddress?.city} â€” {currentAddress?.postalCode}
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigateTab('account')}
          className="text-xs font-extrabold text-blue-600 hover:underline cursor-pointer shrink-0 ml-2"
        >
          Change
        </button>
      </div>

      {/* Cart Items */}
      <div className="space-y-3 px-3 mt-3">
        {cart.map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          const variant = product.variants.find((v) => v.id === item.variantId);
          if (!variant) return null;

          const unitPrice =
            Math.round(product.basePrice * (1 - product.discountPercent / 100)) +
            variant.additionalPrice;

          return (
            <div
              key={item.variantId}
              className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex gap-3 transition-all hover:shadow-md"
            >
              {/* Thumbnail */}
              <div
                onClick={() => onSelectProduct(product)}
                className="w-20 h-24 bg-slate-50 rounded-xl overflow-hidden shrink-0 cursor-pointer border border-slate-100 hover:border-blue-300 transition-colors"
              >
                <img
                  src={product.images[0]}
                  alt={product.title}
                  referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Info */}
              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest">{product.brand}</span>
                      <h3
                        onClick={() => onSelectProduct(product)}
                        className="text-xs font-extrabold text-slate-800 line-clamp-2 hover:text-blue-600 cursor-pointer leading-snug mt-0.5"
                      >
                        {product.title}
                      </h3>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.variantId)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                      {variant.size}
                    </span>
                    <span className="text-[10px] text-slate-500">{variant.colorName}</span>
                  </div>

                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span className="font-extrabold text-sm text-slate-900 tabular-nums">
                      â‚¹{(unitPrice * item.quantity).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-400 line-through tabular-nums">
                      â‚¹{(product.basePrice * item.quantity).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-extrabold">{product.discountPercent}% off</span>
                  </div>
                </div>

                {/* Qty Stepper */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-1.5">
                  <div className="flex items-center bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                    <button
                      onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                      className="px-2.5 py-1.5 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors font-bold"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 text-xs font-extrabold text-slate-900 tabular-nums min-w-8 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                      className="px-2.5 py-1.5 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors font-bold"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {variant.stockQuantity} in stock
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Coupon Section */}
      <div className="mt-3 mx-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 mb-3">
          <div className="w-7 h-7 bg-emerald-50 rounded-xl flex items-center justify-center">
            <Gift className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <span>Apply Coupon Code</span>
        </div>

        {appliedCouponCode ? (
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-emerald-900 font-mono tracking-widest">{appliedCouponCode}</span>
                <p className="text-[10px] text-emerald-700 mt-0.5">
                  {pricing.appliedCoupon?.description || 'Coupon applied successfully!'}
                </p>
              </div>
            </div>
            <button
              onClick={removeCoupon}
              className="text-xs font-bold text-rose-600 hover:underline cursor-pointer ml-2 shrink-0"
            >
              Remove
            </button>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="e.g. FASHION200"
              className="flex-1 text-xs px-3.5 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono uppercase tracking-wider"
            />
            <button
              type="submit"
              disabled={!couponInput.trim()}
              className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-extrabold rounded-xl disabled:opacity-40 cursor-pointer shadow hover:shadow-md transition-all"
            >
              Apply
            </button>
          </form>
        )}

        {/* Quick coupon chips */}
        {!appliedCouponCode && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 overflow-x-auto no-scrollbar">
            <span className="text-[10px] text-slate-400 shrink-0 font-medium">Try:</span>
            {['FASHION200', 'SUMMER20'].map((code) => (
              <button
                key={code}
                onClick={() => applyCoupon(code)}
                className="text-[10px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full cursor-pointer hover:bg-blue-100 font-mono whitespace-nowrap shrink-0 transition-colors"
              >
                {code}
              </button>
            ))}
          </div>
        )}

        {pricing.discountMessage && (
          <p className="text-[11px] text-amber-600 font-bold mt-2 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
            {pricing.discountMessage}
          </p>
        )}
      </div>

      {/* Bill Details */}
      <div className="mt-3 mx-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-blue-600" />
          Price Breakdown
        </h4>

        <div className="space-y-2.5">
          <div className="flex justify-between text-xs text-slate-600">
            <span>MRP Total ({pricing.itemsCount} items)</span>
            <span className="font-bold text-slate-800 tabular-nums">â‚¹{pricing.subtotal.toLocaleString('en-IN')}</span>
          </div>

          {pricing.discount > 0 && (
            <div className="flex justify-between text-xs font-bold text-emerald-700">
              <span>Coupon Discount ({appliedCouponCode})</span>
              <span className="tabular-nums">âˆ’ â‚¹{pricing.discount.toLocaleString('en-IN')}</span>
            </div>
          )}

          <div className="flex justify-between text-xs text-slate-600">
            <span>Delivery Charges</span>
            <span className={`font-bold tabular-nums ${pricing.shipping === 0 ? 'text-emerald-600' : 'text-slate-800'}`}>
              {pricing.shipping === 0 ? 'FREE' : `â‚¹${pricing.shipping}`}
            </span>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

          <div className="flex justify-between items-center">
            <span className="text-sm font-extrabold text-slate-900">Total Payable</span>
            <span className="text-lg font-extrabold text-slate-900 tabular-nums">â‚¹{pricing.finalTotal.toLocaleString('en-IN')}</span>
          </div>

          {pricing.discount > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600 shrink-0" />
              <span className="text-xs font-extrabold text-emerald-700">
                You save â‚¹{pricing.discount.toLocaleString('en-IN')} on this order!
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Trust Strip */}
      <div className="mx-4 mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>Secured by Razorpay Â· 256-bit SSL Â· Easy 7-day returns</span>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 p-3 flex items-center justify-between shadow-2xl max-w-md mx-auto">
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Payable Amount</span>
          <span className="text-lg font-extrabold text-slate-900 tabular-nums">â‚¹{pricing.finalTotal.toLocaleString('en-IN')}</span>
          {pricing.discount > 0 && (
            <span className="text-[10px] text-emerald-600 font-bold block">Saved â‚¹{pricing.discount}</span>
          )}
        </div>

        <button
          onClick={onOpenRazorpay}
          className="bg-gradient-to-r from-[#FB641B] to-[#e05413] text-white px-7 py-3.5 rounded-xl text-xs font-extrabold uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-orange-400/30 hover:shadow-orange-400/50 cursor-pointer transition-all hover:scale-105 active:scale-95"
        >
          <span>Place Order</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
