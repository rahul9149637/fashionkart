import React from 'react';
import { Heart, Trash2, ShoppingBag, Star, Sparkles } from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';

interface MobileWishlistScreenProps {
  onSelectProduct: (product: Product) => void;
  onNavigateTab: (tab: string) => void;
}

export const MobileWishlistScreen: React.FC<MobileWishlistScreenProps> = ({
  onSelectProduct,
  onNavigateTab,
}) => {
  const { wishlist, products, toggleWishlist, addToCart } = useFashionKart();
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  if (wishlistedProducts.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-24 h-24 bg-gradient-to-br from-rose-50 to-pink-100 rounded-full flex items-center justify-center mb-5 shadow-inner">
          <Heart className="w-11 h-11 text-rose-400" />
        </div>
        <h3 className="font-extrabold text-slate-800 text-lg">Your Wishlist is Empty</h3>
        <p className="text-xs text-slate-400 mt-2 max-w-xs leading-relaxed">
          Tap the â™¡ icon on any product to save it here for later.
        </p>
        <button
          onClick={() => onNavigateTab('home')}
          className="mt-6 px-8 py-3.5 bg-gradient-to-r from-[#2874F0] to-indigo-600 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-blue-300/40 hover:shadow-blue-400/50 cursor-pointer transition-all hover:scale-105 active:scale-95"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  return (
    <div className="pb-20 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-3.5 sticky top-0 z-20 shadow-sm">
        <h1 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
          My Wishlist
          <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
            {wishlistedProducts.length} {wishlistedProducts.length === 1 ? 'item' : 'items'}
          </span>
        </h1>
      </div>

      {/* Promo strip */}
      <div className="mx-3 mt-3 bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl p-3 flex items-center gap-2.5 shadow-sm">
        <Sparkles className="w-4 h-4 text-white shrink-0" />
        <p className="text-xs font-bold text-white">
          Limited stock! Add items to cart before they sell out.
        </p>
      </div>

      <div className="p-3 grid grid-cols-2 gap-3 mt-0">
        {wishlistedProducts.map((prod) => {
          const effectivePrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
          const savings = prod.basePrice - effectivePrice;

          return (
            <div
              key={prod.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group"
            >
              <div
                onClick={() => onSelectProduct(prod)}
                className="relative aspect-[3/4] bg-slate-100 cursor-pointer overflow-hidden"
              >
                <img
                  src={prod.images[0]}
                  alt={prod.title}
                  referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {/* Discount badge */}
                <div className="absolute top-2 left-2 bg-gradient-to-r from-rose-600 to-rose-500 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full shadow">
                  {prod.discountPercent}% OFF
                </div>
                {/* Remove from wishlist */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(prod.id);
                  }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center cursor-pointer hover:bg-rose-50 transition-colors shadow"
                  title="Remove from Wishlist"
                >
                  <Trash2 className="w-3 h-3 text-rose-500" />
                </button>
                {/* Rating */}
                <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1">
                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {prod.rating}
                </div>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{prod.brand}</span>
                  <h3
                    onClick={() => onSelectProduct(prod)}
                    className="text-xs font-extrabold text-slate-800 line-clamp-2 mt-0.5 cursor-pointer hover:text-blue-600 leading-snug"
                  >
                    {prod.title}
                  </h3>

                  <div className="mt-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-extrabold text-sm text-slate-900 tabular-nums">
                        â‚¹{effectivePrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] text-slate-400 line-through tabular-nums">
                        â‚¹{prod.basePrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-extrabold">Save â‚¹{savings}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (prod.variants[0]) {
                      addToCart(prod.id, prod.variants[0].id, 1);
                      onNavigateTab('cart');
                    }
                  }}
                  className="w-full mt-3 py-2.5 bg-gradient-to-r from-[#2874F0] to-indigo-600 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow hover:shadow-md transition-all hover:scale-[1.02] active:scale-95"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Move to Cart</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
