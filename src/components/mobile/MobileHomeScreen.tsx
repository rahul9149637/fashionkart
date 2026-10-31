import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ChevronRight,
  Star,
  Clock,
  ShieldCheck,
  RefreshCw,
  Truck,
  Zap,
  Heart,
  TrendingUp,
  Tag,
  Award,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';

interface MobileHomeScreenProps {
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (category: string) => void;
  onNavigateTab: (tab: string) => void;
}

// Countdown timer hook
function useCountdown(seconds: number) {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    const interval = setInterval(() => setRemaining(r => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(interval);
  }, []);
  const h = String(Math.floor(remaining / 3600)).padStart(2, '0');
  const m = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
  const s = String(remaining % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export const MobileHomeScreen: React.FC<MobileHomeScreenProps> = ({
  onSelectProduct,
  onSelectCategory,
  onNavigateTab,
}) => {
  const { products, toggleWishlist, isInWishlist } = useFashionKart();
  const countdown = useCountdown(8 * 3600 + 42 * 60 + 19);

  const dealsOfTheDay = products.filter((p) => p.isDealOfTheDay);
  const newArrivals = products.filter((p) => p.isNewArrival);
  const featured = products.filter((p) => p.isFeatured);

  const categories = [
    { name: 'Men',         image: 'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=300&q=80',   color: 'from-blue-500 to-blue-700' },
    { name: 'Women',       image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=300&q=80', color: 'from-rose-500 to-pink-700' },
    { name: 'Sneakers',    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&q=80',   color: 'from-indigo-500 to-indigo-700' },
    { name: 'Footwear',    image: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=300&q=80', color: 'from-amber-500 to-orange-600' },
    { name: 'Ethnic Wear', image: 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=300&q=80', color: 'from-emerald-500 to-teal-700' },
    { name: 'Casual Wear', image: 'https://images.unsplash.com/photo-1548126032-079a0fb0099d?w=300&q=80',   color: 'from-violet-500 to-purple-700' },
  ];

  return (
    <div className="pb-20 bg-slate-50 min-h-screen">
      {/* â”€â”€ Category Icons Row â”€â”€ */}
      <div className="bg-white py-4 border-b border-slate-100 shadow-sm overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-3 px-4 min-w-max">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => onSelectCategory(cat.name)}
              className="flex flex-col items-center group cursor-pointer focus:outline-none"
            >
              <div className={`w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br ${cat.color} p-0.5 shadow-md group-hover:shadow-lg transition-all group-hover:scale-105`}>
                <div className="w-full h-full rounded-xl overflow-hidden bg-white/10">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-700 mt-1.5 group-hover:text-[#2874F0] whitespace-nowrap tracking-tight">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* â”€â”€ Hero Banner â”€â”€ */}
      <div className="p-3">
        <div className="relative rounded-2xl overflow-hidden shadow-xl bg-slate-900">
          <img
            src="https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1200&q=80"
            alt="FashionKart Grand Summer Festival"
            referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
            className="w-full aspect-[16/7] object-cover"
          />
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/40 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center p-5">
            <div className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 text-[10px] font-extrabold px-2.5 py-1 rounded-full w-fit mb-2 uppercase tracking-widest shadow-md">
              <Zap className="w-3 h-3 fill-slate-950" /> Live Festival Sale
            </div>
            <h2 className="text-white font-extrabold text-xl leading-tight drop-shadow-lg max-w-[65%]">
              Contemporary Indian &amp; Western Wear
            </h2>
            <p className="text-amber-300 text-xs font-bold mt-1">Flat 40â€“60% OFF Â· Top Brands</p>
            <button
              onClick={() => onNavigateTab('categories')}
              className="mt-3 bg-white text-slate-900 text-xs font-extrabold px-4 py-2 rounded-xl shadow-lg hover:bg-amber-50 flex items-center gap-1.5 w-fit cursor-pointer transition-all hover:scale-105 active:scale-95"
            >
              Shop Now <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* â”€â”€ Trust Badges â”€â”€ */}
      <div className="mx-3 bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm grid grid-cols-3 gap-2 text-center">
        {[
          { icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50', title: '100% Authentic', sub: 'Direct from Brands' },
          { icon: Truck, color: 'text-blue-600', bg: 'bg-blue-50', title: 'Free Delivery', sub: 'Orders > â‚¹999' },
          { icon: RefreshCw, color: 'text-amber-600', bg: 'bg-amber-50', title: '7-Day Returns', sub: 'Hassle-Free' },
        ].map(({ icon: Icon, color, bg, title, sub }) => (
          <div key={title} className="flex flex-col items-center gap-1">
            <div className={`w-8 h-8 rounded-xl ${bg} flex items-center justify-center`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <span className="text-[10px] font-extrabold text-slate-800 leading-tight">{title}</span>
            <span className="text-[9px] text-slate-400">{sub}</span>
          </div>
        ))}
      </div>

      {/* â”€â”€ Deals of the Day â”€â”€ */}
      <div className="mt-3 bg-white pt-4 pb-4 border-y border-slate-200/80 shadow-sm">
        <div className="px-4 flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-sm tracking-tight">Deals of the Day</h3>
              <div className="flex items-center gap-1 bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                <Clock className="w-2.5 h-2.5" />
                <span>{countdown}</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Best discounts on footwear &amp; jackets</p>
          </div>
          <button
            onClick={() => onNavigateTab('categories')}
            className="text-[11px] font-bold text-blue-600 flex items-center gap-0.5 hover:underline cursor-pointer"
          >
            View All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-3 px-4 overflow-x-auto no-scrollbar pb-1">
          {dealsOfTheDay.map((prod) => {
            const effectivePrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
            const liked = isInWishlist(prod.id);
            return (
              <div
                key={prod.id}
                className="w-44 shrink-0 bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all cursor-pointer flex flex-col group"
                onClick={() => onSelectProduct(prod)}
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={prod.images[0]}
                    alt={prod.title}
                    referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 bg-gradient-to-r from-rose-600 to-rose-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow">
                    {prod.discountPercent}% OFF
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(prod.id); }}
                    className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all shadow ${liked ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-500 hover:bg-rose-50 hover:text-rose-500'}`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-white' : ''}`} />
                  </button>
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{prod.brand}</span>
                    <h4 className="text-xs font-bold text-slate-800 line-clamp-2 mt-0.5 leading-snug">{prod.title}</h4>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-extrabold text-sm text-slate-900 tabular-nums">â‚¹{effectivePrice.toLocaleString('en-IN')}</span>
                      <span className="text-[10px] text-slate-400 line-through tabular-nums">â‚¹{prod.basePrice}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <div className="flex items-center gap-0.5 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        <Star className="w-2.5 h-2.5 fill-white" />
                        <span>{prod.rating}</span>
                      </div>
                      <span className="text-[9px] text-slate-400">({prod.ratingCount.toLocaleString('en-IN')})</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* â”€â”€ Promo Coupon Strip â”€â”€ */}
      <div className="mx-3 mt-3 bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 rounded-2xl p-4 shadow-lg overflow-hidden relative">
        <div className="absolute right-0 top-0 bottom-0 w-24 opacity-10">
          <Tag className="w-full h-full text-white" />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white text-[10px] font-bold uppercase tracking-widest opacity-80">Exclusive Promo</p>
            <p className="text-white font-extrabold text-lg tracking-widest mt-0.5 font-mono">FASHION200</p>
            <p className="text-indigo-200 text-[11px] mt-0.5">Save â‚¹200 on your first order above â‚¹999</p>
          </div>
          <button
            onClick={() => onNavigateTab('cart')}
            className="bg-white text-indigo-700 text-xs font-extrabold px-4 py-2 rounded-xl shadow hover:bg-indigo-50 cursor-pointer transition-all active:scale-95 shrink-0"
          >
            Use Now
          </button>
        </div>
      </div>

      {/* â”€â”€ New Arrivals Grid â”€â”€ */}
      <div className="mt-3 bg-white p-4 border-y border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm tracking-tight flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              New Arrivals
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Curated trending styles this season</p>
          </div>
          <button
            onClick={() => onNavigateTab('categories')}
            className="text-[11px] font-bold text-blue-600 flex items-center gap-0.5 hover:underline cursor-pointer"
          >
            Explore All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {newArrivals.map((prod) => {
            const effectivePrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
            const liked = isInWishlist(prod.id);
            return (
              <div
                key={prod.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
                onClick={() => onSelectProduct(prod)}
              >
                <div className="relative aspect-[3/4] bg-slate-100 overflow-hidden">
                  <img
                    src={prod.images[0]}
                    alt={prod.title}
                    referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {/* NEW badge */}
                  <div className="absolute top-2 left-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full shadow uppercase tracking-widest">
                    New
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(prod.id); }}
                    className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all shadow ${liked ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-500 hover:bg-rose-50 hover:text-rose-500'}`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-white' : ''}`} />
                  </button>
                  {/* Rating overlay */}
                  <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1">
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {prod.rating}
                  </div>
                </div>

                <div className="p-3">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{prod.brand}</span>
                  <h4 className="text-xs font-bold text-slate-800 line-clamp-2 mt-0.5 leading-snug">{prod.title}</h4>

                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-extrabold text-sm text-slate-900 tabular-nums">â‚¹{effectivePrice.toLocaleString('en-IN')}</span>
                    <span className="text-[10px] text-slate-400 line-through tabular-nums">â‚¹{prod.basePrice}</span>
                    <span className="text-[10px] text-emerald-600 font-extrabold">{prod.discountPercent}% off</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* â”€â”€ All Products (Featured) â”€â”€ */}
      {featured.length > 0 && (
        <div className="mt-3 bg-white p-4 border-y border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm tracking-tight flex items-center gap-1.5">
                <Award className="w-4 h-4 text-blue-600" />
                Top Picks for You
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Editor's choice â€” handpicked fashion</p>
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {featured.map((prod) => {
              const effectivePrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
              const liked = isInWishlist(prod.id);
              return (
                <div
                  key={prod.id}
                  className="w-36 shrink-0 bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
                  onClick={() => onSelectProduct(prod)}
                >
                  <div className="relative aspect-square bg-slate-100 overflow-hidden">
                    <img
                      src={prod.images[0]}
                      alt={prod.title}
                      referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(prod.id); }}
                      className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-all shadow ${liked ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-500'}`}
                    >
                      <Heart className={`w-3 h-3 ${liked ? 'fill-white' : ''}`} />
                    </button>
                  </div>
                  <div className="p-2.5">
                    <h4 className="text-[11px] font-bold text-slate-800 line-clamp-1">{prod.title}</h4>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="font-extrabold text-xs text-slate-900">â‚¹{effectivePrice.toLocaleString('en-IN')}</span>
                      <span className="text-[9px] text-emerald-600 font-bold">{prod.discountPercent}% off</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* â”€â”€ Bottom Footer Strip â”€â”€ */}
      <div className="mx-3 mt-3 mb-2 text-center">
        <p className="text-[10px] text-slate-400">
          Â© FashionKart Retail Pvt Ltd Â· India Â· 100% Authentic Products
        </p>
      </div>
    </div>
  );
};
