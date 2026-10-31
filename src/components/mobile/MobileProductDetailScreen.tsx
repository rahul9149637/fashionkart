import React, { useState } from 'react';
import {
  ArrowLeft,
  Heart,
  ShoppingBag,
  Star,
  Ruler,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  Sparkles,
  MapPin,
  Share2,
  Package,
  Zap,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product, ProductVariant } from '../../data/fashionData';
import { SizeChartModal } from '../SizeChartModal';

interface MobileProductDetailScreenProps {
  product: Product;
  onBack: () => void;
  onNavigateTab: (tab: string) => void;
}

export const MobileProductDetailScreen: React.FC<MobileProductDetailScreenProps> = ({
  product,
  onBack,
  onNavigateTab,
}) => {
  const { addToCart, toggleWishlist, isInWishlist } = useFashionKart();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(product.variants[0]);
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);
  const [pincode, setPincode] = useState('560103');
  const [pincodeStatus, setPincodeStatus] = useState<{ message: string; ok: boolean } | null>({
    message: 'Fast Delivery by Wed, Oct 21',
    ok: true,
  });
  const [isCheckingPin, setIsCheckingPin] = useState(false);
  const [addedAnimation, setAddedAnimation] = useState(false);

  const effectivePrice =
    Math.round(product.basePrice * (1 - product.discountPercent / 100)) +
    (selectedVariant ? selectedVariant.additionalPrice : 0);

  const savings = product.basePrice - effectivePrice;
  const isLiked = isInWishlist(product.id);

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pincode.length !== 6) return;
    setIsCheckingPin(true);
    setPincodeStatus(null);
    try {
      const res = await fetch('/api/shipping/check-pincode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode }),
      });
      const data = await res.json();
      if (data.success && data.data?.isServiceable) {
        setPincodeStatus({
          message: `${data.data.courierPartner} Â· Delivery by ${data.data.deliveryDateStr} Â· COD Available`,
          ok: true,
        });
      } else {
        setPincodeStatus({ message: 'Delivery not available to this pincode.', ok: false });
      }
    } catch {
      setPincodeStatus({ message: 'Could not check pincode. Please try again.', ok: false });
    } finally {
      setIsCheckingPin(false);
    }
  };

  const handleAddToCart = () => {
    if (!selectedVariant) return;
    const result = addToCart(product.id, selectedVariant.id, 1);
    if (result.success) {
      setAddedAnimation(true);
      setTimeout(() => setAddedAnimation(false), 1500);
    }
  };

  const handleBuyNow = () => {
    if (!selectedVariant) return;
    addToCart(product.id, selectedVariant.id, 1);
    onNavigateTab('cart');
  };

  return (
    <div className="pb-24 bg-white min-h-screen">
      {/* Sticky Top Navbar */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-4 py-3 border-b border-slate-100 flex items-center justify-between shadow-sm">
        <button
          onClick={onBack}
          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <span className="text-xs font-extrabold text-slate-800 uppercase tracking-widest truncate max-w-[160px]">
          {product.brand}
        </span>

        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleWishlist(product.id)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-all ${
              isLiked ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-500'
            }`}
          >
            <Heart className={`w-5 h-5 ${isLiked ? 'fill-rose-600' : ''}`} />
          </button>
          <button
            onClick={() => onNavigateTab('cart')}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-600 flex items-center justify-center text-slate-600 cursor-pointer transition-all"
          >
            <ShoppingBag className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Image Gallery */}
      <div className="relative bg-slate-50 overflow-hidden">
        <div className="aspect-[4/3] w-full">
          <img
            src={product.images[activeImageIndex] || product.images[0]}
            alt={product.title}
            referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
            className="w-full h-full object-cover transition-all duration-300"
          />
        </div>

        {/* Discount badge */}
        <div className="absolute top-4 left-4 bg-gradient-to-r from-rose-600 to-rose-500 text-white text-xs font-extrabold px-3 py-1 rounded-full shadow-lg">
          {product.discountPercent}% OFF
        </div>

        {/* Image dots */}
        {product.images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-slate-900/60 backdrop-blur-md px-3 py-1.5 rounded-full">
            {product.images.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImageIndex(idx)}
                className={`transition-all rounded-full cursor-pointer ${
                  activeImageIndex === idx ? 'bg-amber-400 w-5 h-2' : 'bg-white/60 w-2 h-2'
                }`}
              />
            ))}
          </div>
        )}

        {/* Thumbnail strip */}
        {product.images.length > 1 && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-2">
            {product.images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImageIndex(idx)}
                className={`w-10 h-10 rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                  activeImageIndex === idx ? 'border-[#2874F0] shadow-lg scale-110' : 'border-white/70 opacity-70'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Details Content */}
      <div className="p-4 space-y-5">
        {/* Title & Rating */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-blue-600 uppercase tracking-widest">{product.brand}</span>
            <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{product.category} Â· {product.gender}</span>
          </div>

          <h1 className="text-base font-extrabold text-slate-900 leading-snug mt-1.5">{product.title}</h1>

          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-1 bg-emerald-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-full shadow-sm">
              <Star className="w-3 h-3 fill-white" />
              <span>{product.rating}</span>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              {product.ratingCount.toLocaleString('en-IN')} Ratings &amp; Reviews
            </span>
          </div>
        </div>

        {/* Pricing Card */}
        <div className="bg-gradient-to-r from-slate-50 to-blue-50/50 rounded-2xl border border-slate-200 p-4">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-3xl font-extrabold text-slate-900 tabular-nums">â‚¹{effectivePrice.toLocaleString('en-IN')}</span>
            <span className="text-sm text-slate-400 line-through tabular-nums">â‚¹{product.basePrice.toLocaleString('en-IN')}</span>
            <span className="text-sm font-extrabold text-emerald-600">{product.discountPercent}% OFF</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              <Zap className="w-3 h-3 fill-emerald-600" />
              <span>You save â‚¹{savings.toLocaleString('en-IN')} on this order!</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">Inclusive of all taxes Â· Free delivery eligible</p>
        </div>

        {/* Size Selector */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-slate-900">Select Size</span>
              {selectedVariant && (
                <span className="text-xs text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-full">
                  {selectedVariant.size}
                </span>
              )}
            </div>
            <button
              onClick={() => setIsSizeChartOpen(true)}
              className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline cursor-pointer bg-blue-50 px-2.5 py-1 rounded-full"
            >
              <Ruler className="w-3.5 h-3.5" />
              Size Chart
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {product.variants.map((variant) => {
              const isSelected = selectedVariant?.id === variant.id;
              const isOutOfStock = variant.stockQuantity <= 0;

              return (
                <button
                  key={variant.id}
                  disabled={isOutOfStock}
                  onClick={() => setSelectedVariant(variant)}
                  className={`min-w-14 py-2.5 px-3.5 rounded-xl text-xs font-extrabold border-2 transition-all relative cursor-pointer ${
                    isSelected
                      ? 'border-[#2874F0] bg-blue-50 text-[#2874F0] shadow-md shadow-blue-200'
                      : isOutOfStock
                      ? 'border-slate-200 bg-slate-50 text-slate-300 line-through cursor-not-allowed'
                      : 'border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-blue-50/50'
                  }`}
                >
                  {variant.size}
                  {isSelected && <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-600 rounded-full flex items-center justify-center"><Check className="w-2 h-2 text-white" /></span>}
                  {variant.stockQuantity > 0 && variant.stockQuantity <= 5 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[8px] font-extrabold px-1 rounded-full leading-none py-0.5">
                      {variant.stockQuantity}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedVariant && selectedVariant.stockQuantity > 0 && selectedVariant.stockQuantity <= 5 && (
            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
              <Sparkles className="w-3.5 h-3.5" />
              Only {selectedVariant.stockQuantity} left in size {selectedVariant.size}! Order soon.
            </div>
          )}
          {selectedVariant && selectedVariant.stockQuantity > 5 && (
            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              <Check className="w-3.5 h-3.5" />
              In Stock Â· Ready for Dispatch
            </div>
          )}
        </div>

        {/* Pincode Checker */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
          <label className="block text-xs font-extrabold text-slate-900 mb-2.5 flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-blue-600" />
            Check Delivery Options
          </label>
          <form onSubmit={handleCheckPincode} className="flex gap-2">
            <div className="relative flex-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit Pincode"
                className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={isCheckingPin || pincode.length !== 6}
              className="px-4 py-2.5 bg-slate-900 text-white text-xs font-extrabold rounded-xl hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isCheckingPin ? '...' : 'Check'}
            </button>
          </form>

          {pincodeStatus && (
            <div className={`mt-2.5 text-xs font-bold flex items-center gap-1.5 p-2.5 rounded-xl ${
              pincodeStatus.ok ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' : 'text-rose-700 bg-rose-50 border border-rose-200'
            }`}>
              <Truck className={`w-3.5 h-3.5 shrink-0 ${pincodeStatus.ok ? 'text-emerald-600' : 'text-rose-600'}`} />
              <span>{pincodeStatus.message}</span>
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-widest mb-2">Product Description</h3>
          <p className="text-xs text-slate-600 leading-relaxed">{product.description}</p>
        </div>

        {/* Specifications */}
        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-widest mb-2">Specifications</h3>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              {Object.entries(product.specifications).map(([key, value], i) => (
                <div key={key} className={`flex p-3 text-xs ${i % 2 === 0 ? 'bg-slate-50' : 'bg-white'}`}>
                  <span className="w-2/5 text-slate-500 font-medium">{key}</span>
                  <span className="w-3/5 text-slate-900 font-bold">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Service Guarantees */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', label: '100% Authentic' },
            { icon: RotateCcw, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200', label: '7-Day Returns' },
            { icon: Package, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', label: 'Brand Warranty' },
          ].map(({ icon: Icon, color, bg, label }) => (
            <div key={label} className={`flex flex-col items-center gap-1.5 p-3 ${bg} rounded-xl border text-xs text-center`}>
              <Icon className={`w-4 h-4 ${color}`} />
              <span className={`font-bold ${color.replace('text-', 'text-').replace('-600', '-800')}`}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 p-3 flex items-center gap-2.5 shadow-2xl max-w-md mx-auto">
        <button
          onClick={handleAddToCart}
          className={`flex-1 py-3.5 border-2 text-xs font-extrabold rounded-xl uppercase tracking-wide cursor-pointer transition-all ${
            addedAnimation
              ? 'bg-emerald-600 border-emerald-600 text-white scale-95'
              : 'bg-white border-slate-800 text-slate-900 hover:border-blue-600 hover:text-blue-600 hover:bg-blue-50'
          }`}
        >
          {addedAnimation ? 'âœ“ Added!' : 'Add to Cart'}
        </button>
        <button
          onClick={handleBuyNow}
          className="flex-1 py-3.5 bg-gradient-to-r from-[#FF9F00] to-[#FF6B00] text-white text-xs font-extrabold rounded-xl uppercase tracking-wide shadow-lg shadow-orange-300/40 hover:shadow-orange-400/50 cursor-pointer transition-all hover:scale-[1.02] active:scale-95"
        >
          Buy Now
        </button>
      </div>

      <SizeChartModal
        isOpen={isSizeChartOpen}
        onClose={() => setIsSizeChartOpen(false)}
        sizeType={product.sizeType}
        productTitle={product.title}
      />
    </div>
  );
};
