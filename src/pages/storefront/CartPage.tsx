import React, { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Trash2, Plus, Minus, Tag, ShieldCheck, ShoppingBag, ArrowRight, Check, MapPin, Gift, Truck, Zap, Star } from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';

export function CartPage() {
  const { products, cart, updateCartQuantity, removeFromCart, pricing, appliedCouponCode, applyCoupon, removeCoupon, addresses, selectedAddressId } = useFashionKart();
  const ctx = useOutletContext<{ onOpenCheckout?: () => void } | null>();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const addr = addresses.find(a => a.id === selectedAddressId) || addresses[0];

  const handleCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) { applyCoupon(couponInput); setCouponInput(''); }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShoppingBag className="w-12 h-12 text-blue-500" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-800">Your cart is empty</h2>
        <p className="text-slate-400 mt-2 max-w-sm mx-auto">Explore trending fashion and add items you love.</p>
        <Link to="/products" className="mt-6 inline-flex items-center gap-2 bg-blue-600 text-white font-extrabold text-sm px-8 py-3.5 rounded-xl shadow-lg hover:bg-blue-700 transition-colors">
          Start Shopping <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Shopping Cart <span className="text-slate-400 text-lg font-bold">({pricing.itemsCount} {pricing.itemsCount === 1 ? 'item' : 'items'})</span></h1>

      <div className="grid lg:grid-cols-[1fr_380px] gap-8">
        {/* â”€â”€ Cart items â”€â”€ */}
        <div className="space-y-4">
          {/* Delivery address banner */}
          {addr && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <p className="text-sm font-extrabold text-slate-900">Delivering to: {addr.recipientName}</p>
                  <p className="text-xs text-slate-500">{addr.streetAddress}, {addr.city} â€” {addr.postalCode}</p>
                </div>
              </div>
              <Link to="/account" className="text-xs font-bold text-blue-600 hover:underline shrink-0 ml-3">Change</Link>
            </div>
          )}

          {/* Free delivery progress */}
          {pricing.shipping > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-sm font-bold text-amber-800 mb-2">
                <span className="flex items-center gap-1.5"><Truck className="w-4 h-4" /> Add â‚¹{(999 - (pricing.subtotal - pricing.discount)).toLocaleString('en-IN')} more for FREE delivery</span>
              </div>
              <div className="bg-amber-100 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full transition-all" style={{ width: `${Math.min(100, ((pricing.subtotal - pricing.discount) / 999) * 100)}%` }} />
              </div>
            </div>
          )}
          {pricing.shipping === 0 && pricing.subtotal > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center gap-2">
              <Check className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-sm font-extrabold text-emerald-700">You've unlocked FREE delivery! ðŸŽ‰</span>
            </div>
          )}

          {cart.map(item => {
            const product = products.find(p => p.id === item.productId);
            if (!product) return null;
            const variant = product.variants.find(v => v.id === item.variantId);
            if (!variant) return null;
            const unitPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + variant.additionalPrice;

            return (
              <div key={item.variantId} className="bg-white border border-slate-200 rounded-2xl p-4 flex gap-4 hover:shadow-sm transition-shadow">
                <Link to={`/products/${product.id}`} className="w-24 h-28 sm:w-28 sm:h-32 shrink-0">
                  <img src={product.images[0]} alt={product.title} referrerPolicy="no-referrer" className="w-full h-full object-cover rounded-xl bg-slate-100" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-extrabold text-blue-600 uppercase tracking-wider">{product.brand}</p>
                      <Link to={`/products/${product.id}`} className="text-sm font-bold text-slate-900 hover:text-blue-600 line-clamp-2 leading-snug mt-0.5 block">{product.title}</Link>
                    </div>
                    <button onClick={() => removeFromCart(item.variantId)} className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">{variant.size}</span>
                    <span className="text-xs text-slate-400">{variant.colorName}</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-base font-extrabold text-slate-900 tabular-nums">â‚¹{(unitPrice * item.quantity).toLocaleString('en-IN')}</span>
                    {product.discountPercent > 0 && <span className="text-xs text-slate-400 line-through">â‚¹{(product.basePrice * item.quantity).toLocaleString('en-IN')}</span>}
                    {product.discountPercent > 0 && <span className="text-xs text-emerald-600 font-bold">{product.discountPercent}% off</span>}
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                      <button onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)} className="px-3 py-1.5 hover:bg-slate-100 text-slate-700 font-bold"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="px-4 text-sm font-extrabold tabular-nums">{item.quantity}</span>
                      <button onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)} className="px-3 py-1.5 hover:bg-slate-100 text-slate-700 font-bold"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <span className="text-xs text-slate-400">{variant.stockQuantity} in stock</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* â”€â”€ Order summary â”€â”€ */}
        <div className="space-y-4 lg:sticky lg:top-24 self-start">
          {/* Coupon */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2"><Gift className="w-4 h-4 text-emerald-600" /> Apply Coupon</h3>
            {appliedCouponCode ? (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-emerald-500 rounded-full flex items-center justify-center"><Check className="w-4 h-4 text-white" /></div>
                  <div>
                    <p className="text-sm font-extrabold text-emerald-900 font-mono">{appliedCouponCode}</p>
                    <p className="text-xs text-emerald-600">{pricing.appliedCoupon?.description}</p>
                  </div>
                </div>
                <button onClick={removeCoupon} className="text-xs font-bold text-rose-600 hover:underline">Remove</button>
              </div>
            ) : (
              <>
                <form onSubmit={handleCoupon} className="flex gap-2">
                  <input value={couponInput} onChange={e => setCouponInput(e.target.value.toUpperCase())} placeholder="e.g. FASHION200" className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500 uppercase" />
                  <button type="submit" disabled={!couponInput.trim()} className="px-4 py-2.5 bg-blue-600 text-white text-sm font-extrabold rounded-xl disabled:opacity-40 hover:bg-blue-700 transition-colors">Apply</button>
                </form>
                <div className="flex gap-2 mt-2">
                  {['FASHION200','SUMMER20','FIRSTKART'].map(c => (
                    <button key={c} onClick={() => applyCoupon(c)} className="text-[11px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full hover:bg-blue-100 font-mono transition-colors">{c}</button>
                  ))}
                </div>
              </>
            )}
            {pricing.discountMessage && <p className="text-xs text-amber-600 font-bold mt-2 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">{pricing.discountMessage}</p>}
          </div>

          {/* Bill */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5"><Zap className="w-4 h-4 text-blue-600" /> Price Breakdown</h3>
            <div className="flex justify-between text-sm text-slate-600"><span>MRP Total ({pricing.itemsCount} items)</span><span className="font-bold text-slate-900">â‚¹{pricing.subtotal.toLocaleString('en-IN')}</span></div>
            {pricing.discount > 0 && <div className="flex justify-between text-sm font-bold text-emerald-700"><span>Coupon Discount</span><span>âˆ’ â‚¹{pricing.discount.toLocaleString('en-IN')}</span></div>}
            <div className="flex justify-between text-sm text-slate-600"><span>Delivery</span><span className={`font-bold ${pricing.shipping === 0 ? 'text-emerald-600' : 'text-slate-900'}`}>{pricing.shipping === 0 ? 'FREE' : `â‚¹${pricing.shipping}`}</span></div>
            <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
              <span className="font-extrabold text-slate-900">Total Payable</span>
              <span className="text-xl font-extrabold text-slate-900 tabular-nums">â‚¹{pricing.finalTotal.toLocaleString('en-IN')}</span>
            </div>
            {pricing.discount > 0 && (
              <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                <Star className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                <span className="text-xs font-extrabold text-emerald-700">You save â‚¹{pricing.discount.toLocaleString('en-IN')}!</span>
              </div>
            )}
          </div>

          <button
            onClick={() => ctx?.onOpenCheckout ? ctx.onOpenCheckout() : navigate('/account')}
            className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-sm rounded-xl shadow-lg hover:shadow-orange-300/40 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Secured by Razorpay Â· 256-bit SSL
          </div>
        </div>
      </div>
    </div>
  );
}
