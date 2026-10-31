import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star, Heart, ShoppingBag, Ruler, Truck, ShieldCheck, RotateCcw,
  Check, Sparkles, MapPin, ChevronRight, Minus, Plus, Share2,
  ArrowLeft,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { ProductVariant } from '../../data/fashionData';
import { SizeChartModal } from '../../components/SizeChartModal';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, addToCart, toggleWishlist, isInWishlist } = useFashionKart();

  const product = products.find(p => p.id === id);

  const [activeImg, setActiveImg]       = useState(0);
  const [selectedVariant, setVariant]   = useState<ProductVariant | null>(null);
  const [qty, setQty]                   = useState(1);
  const [sizeChartOpen, setSizeChart]   = useState(false);
  const [pincode, setPincode]           = useState('560103');
  const [pincodeResult, setPincodeResult] = useState<{ message: string; ok: boolean } | null>(null);
  const [checkingPin, setCheckingPin]   = useState(false);
  const [addedAnim, setAddedAnim]       = useState(false);
  const [reviews, setReviews]           = useState<any[]>([]);

  useEffect(() => {
    if (!product) return;
    setVariant(product.variants[0] ?? null);
    setActiveImg(0);
    // Load reviews
    fetch(`/api/reviews/${product.id}`)
      .then(r => r.json())
      .then(d => { if (d.success) setReviews(d.reviews); })
      .catch(() => {});
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-screen-2xl mx-auto px-6 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-700">Product not found</h2>
        <button onClick={() => navigate('/products')} className="mt-4 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold">
          Browse Products
        </button>
      </div>
    );
  }

  const price = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + (selectedVariant?.additionalPrice ?? 0);
  const savings = product.basePrice - price;
  const liked = isInWishlist(product.id);

  const checkPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pincode.length !== 6) return;
    setCheckingPin(true); setPincodeResult(null);
    try {
      const r = await fetch('/api/shipping/check-pincode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode }),
      });
      const d = await r.json();
      if (d.success && d.data?.isServiceable) {
        setPincodeResult({ message: `${d.data.courierPartner} Â· Delivery by ${d.data.deliveryDateStr} Â· COD Available`, ok: true });
      } else {
        setPincodeResult({ message: 'Delivery not available to this pincode.', ok: false });
      }
    } catch {
      setPincodeResult({ message: 'Could not check. Please try again.', ok: false });
    } finally { setCheckingPin(false); }
  };

  const handleAddToCart = () => {
    if (!selectedVariant) return;
    const r = addToCart(product.id, selectedVariant.id, qty);
    if (r.success) { setAddedAnim(true); setTimeout(() => setAddedAnim(false), 1600); }
  };
  const handleBuyNow = () => {
    if (!selectedVariant) return;
    addToCart(product.id, selectedVariant.id, qty);
    navigate('/cart');
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 mb-6 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-blue-600">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-blue-600">Products</Link>
        <span>/</span>
        <Link to={`/products?category=${encodeURIComponent(product.category)}`} className="hover:text-blue-600">{product.category}</Link>
        <span>/</span>
        <span className="text-slate-900 font-medium line-clamp-1 max-w-xs">{product.title}</span>
      </nav>

      <div className="grid lg:grid-cols-[auto_1fr_380px] gap-8 xl:gap-12">
        {/* â”€â”€ Thumbnail strip (lg+) â”€â”€ */}
        <div className="hidden lg:flex flex-col gap-2 w-16">
          {product.images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActiveImg(i)}
              className={`w-16 h-20 rounded-xl overflow-hidden border-2 transition-all ${activeImg === i ? 'border-blue-600 shadow-md' : 'border-slate-200 opacity-60 hover:opacity-100'}`}
            >
              <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
            </button>
          ))}
        </div>

        {/* â”€â”€ Main image â”€â”€ */}
        <div className="relative">
          <div className="aspect-[3/4] max-h-[640px] bg-slate-100 rounded-2xl overflow-hidden">
            <img
              src={product.images[activeImg]}
              alt={product.title}
              referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
              className="w-full h-full object-cover"
            />
          </div>
          {product.discountPercent > 0 && (
            <div className="absolute top-4 left-4 bg-rose-600 text-white font-extrabold text-sm px-3 py-1 rounded-full shadow-lg">
              {product.discountPercent}% OFF
            </div>
          )}
          <button
            onClick={() => toggleWishlist(product.id)}
            className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all ${liked ? 'bg-rose-500 text-white' : 'bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-500'}`}
          >
            <Heart className={`w-5 h-5 ${liked ? 'fill-white' : ''}`} />
          </button>
          {/* Mobile thumbnail dots */}
          {product.images.length > 1 && (
            <div className="lg:hidden absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
              {product.images.map((_, i) => (
                <button key={i} onClick={() => setActiveImg(i)} className={`rounded-full transition-all ${i === activeImg ? 'w-5 h-2 bg-blue-600' : 'w-2 h-2 bg-slate-400'}`} />
              ))}
            </div>
          )}
        </div>

        {/* â”€â”€ Product info panel â”€â”€ */}
        <div className="space-y-6">
          <div>
            <p className="text-xs font-extrabold text-blue-600 uppercase tracking-widest">{product.brand}</p>
            <h1 className="text-2xl font-extrabold text-slate-900 leading-snug mt-1">{product.title}</h1>
            <div className="flex items-center gap-3 mt-2">
              <div className="flex items-center gap-1 bg-emerald-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-full">
                <Star className="w-3.5 h-3.5 fill-white" /> {product.rating}
              </div>
              <span className="text-sm text-slate-500">{product.ratingCount.toLocaleString('en-IN')} ratings Â· {reviews.length} reviews</span>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{product.category}</span>
            </div>
          </div>

          {/* Price */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-slate-900 tabular-nums">â‚¹{price.toLocaleString('en-IN')}</span>
              {product.discountPercent > 0 && (
                <>
                  <span className="text-base text-slate-400 line-through tabular-nums">â‚¹{product.basePrice.toLocaleString('en-IN')}</span>
                  <span className="text-base font-extrabold text-emerald-600">{product.discountPercent}% OFF</span>
                </>
              )}
            </div>
            {savings > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <Check className="w-3 h-3" /> You save â‚¹{savings.toLocaleString('en-IN')} on this order
              </div>
            )}
            <p className="text-xs text-slate-400 mt-2">Inclusive of all taxes Â· Free delivery eligible</p>
          </div>

          {/* Size selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-extrabold text-slate-900">
                Select Size
                {selectedVariant && <span className="text-blue-600 font-bold ml-1">({selectedVariant.size})</span>}
              </span>
              <button onClick={() => setSizeChart(true)} className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline">
                <Ruler className="w-3.5 h-3.5" /> Size Chart
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.variants.map(v => {
                const oos = v.stockQuantity <= 0;
                const sel = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    disabled={oos}
                    onClick={() => setVariant(v)}
                    className={`relative px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${
                      sel ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-md' :
                      oos ? 'border-slate-200 bg-slate-50 text-slate-300 line-through cursor-not-allowed' :
                      'border-slate-300 text-slate-700 hover:border-blue-400 hover:bg-blue-50/50'
                    }`}
                  >
                    {v.size}
                    {sel && <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-600 rounded-full flex items-center justify-center"><Check className="w-2 h-2 text-white" /></span>}
                    {v.stockQuantity > 0 && v.stockQuantity <= 5 && !oos && (
                      <span className="absolute -top-1.5 -right-1 bg-rose-500 text-white text-[8px] font-extrabold px-1 rounded-full">{v.stockQuantity}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {selectedVariant && selectedVariant.stockQuantity > 0 && selectedVariant.stockQuantity <= 5 && (
              <p className="text-xs font-bold text-rose-600 mt-2 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Only {selectedVariant.stockQuantity} left in this size!
              </p>
            )}
          </div>

          {/* Qty */}
          <div className="flex items-center gap-4">
            <span className="text-sm font-extrabold text-slate-900">Quantity</span>
            <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden">
              <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-slate-100 text-slate-700 font-bold transition-colors"><Minus className="w-4 h-4" /></button>
              <span className="px-4 py-2 font-extrabold tabular-nums min-w-10 text-center">{qty}</span>
              <button onClick={() => setQty(q => Math.min(selectedVariant?.stockQuantity ?? 10, q + 1))} className="px-3 py-2 hover:bg-slate-100 text-slate-700 font-bold transition-colors"><Plus className="w-4 h-4" /></button>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex gap-3">
            <button
              onClick={handleAddToCart}
              className={`flex-1 py-3.5 text-sm font-extrabold rounded-xl border-2 transition-all ${addedAnim ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-900 text-slate-900 hover:border-blue-600 hover:text-blue-600 hover:bg-blue-50'}`}
            >
              {addedAnim ? 'âœ“ Added to Cart!' : 'Add to Cart'}
            </button>
            <button
              onClick={handleBuyNow}
              className="flex-1 py-3.5 text-sm font-extrabold rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg hover:shadow-orange-300/50 hover:scale-[1.02] active:scale-95 transition-all"
            >
              Buy Now
            </button>
          </div>

          {/* Pincode */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
            <p className="text-sm font-extrabold text-slate-900 mb-2.5 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-600" /> Check Delivery
            </p>
            <form onSubmit={checkPin} className="flex gap-2">
              <div className="relative flex-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text" maxLength={6} value={pincode}
                  onChange={e => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <button type="submit" disabled={checkingPin || pincode.length !== 6} className="px-4 py-2.5 bg-slate-900 text-white text-sm font-extrabold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors">
                {checkingPin ? '...' : 'Check'}
              </button>
            </form>
            {pincodeResult && (
              <p className={`mt-2 text-xs font-bold flex items-center gap-1.5 p-2.5 rounded-xl ${pincodeResult.ok ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' : 'text-rose-700 bg-rose-50 border border-rose-200'}`}>
                <Truck className="w-3.5 h-3.5 shrink-0" /> {pincodeResult.message}
              </p>
            )}
          </div>

          {/* Service badges */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: ShieldCheck, label: '100% Authentic', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
              { icon: RotateCcw,   label: '7-Day Returns',  color: 'text-blue-600',    bg: 'bg-blue-50 border-blue-200' },
              { icon: Truck,       label: 'Fast Delivery',  color: 'text-amber-600',   bg: 'bg-amber-50 border-amber-200' },
            ].map(({ icon: Icon, label, color, bg }) => (
              <div key={label} className={`flex flex-col items-center gap-1.5 p-3 ${bg} rounded-xl border text-center`}>
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-[11px] font-bold text-slate-700">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* â”€â”€ Description + Specs â”€â”€ */}
      <div className="mt-12 grid lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 mb-3">Product Description</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>
        </div>
        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 mb-3">Specifications</h2>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              {Object.entries(product.specifications).map(([k, v], i) => (
                <div key={k} className={`flex gap-4 px-4 py-3 text-sm ${i % 2 === 0 ? 'bg-slate-50' : 'bg-white'}`}>
                  <span className="w-2/5 text-slate-500 font-medium shrink-0">{k}</span>
                  <span className="text-slate-900 font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* â”€â”€ Reviews â”€â”€ */}
      {reviews.length > 0 && (
        <div className="mt-12">
          <h2 className="text-lg font-extrabold text-slate-900 mb-6">Customer Reviews ({reviews.length})</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {reviews.slice(0, 6).map(rev => (
              <div key={rev.id} className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-slate-900">{rev.userName}</span>
                  <div className="flex items-center gap-1 bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    <Star className="w-3 h-3 fill-white" /> {rev.rating}
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{rev.fitFeedback}</span>
                  {rev.verifiedPurchase && <span className="text-[10px] font-bold text-emerald-600">âœ“ Verified Purchase</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <SizeChartModal isOpen={sizeChartOpen} onClose={() => setSizeChart(false)} sizeType={product.sizeType} productTitle={product.title} />
    </div>
  );
}
