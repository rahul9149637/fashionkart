import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight, Star, Zap, Clock, ArrowRight, Sparkles,
  ShieldCheck, Truck, RefreshCw, TrendingUp, Heart,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';

function useCountdown(seconds: number) {
  const [r, setR] = useState(seconds);
  useEffect(() => {
    const t = setInterval(() => setR(v => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return `${String(Math.floor(r / 3600)).padStart(2, '0')}:${String(Math.floor((r % 3600) / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
}

const HERO_SLIDES = [
  {
    headline: 'Summer Festival Sale',
    sub: 'Up to 60% off on kurtas, denim, sneakers & more',
    badge: 'Live Sale',
    cta: 'Shop Now',
    link: '/products',
    bg: 'from-slate-900 via-blue-950 to-indigo-950',
    accent: 'text-amber-400',
    image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1200&q=80',
  },
  {
    headline: 'New Ethnic Collection',
    sub: 'Handcrafted kurtas & festive wear for every occasion',
    badge: 'New Arrivals',
    cta: 'Explore Ethnic',
    link: '/products?category=Ethnic+Wear',
    bg: 'from-rose-950 via-slate-900 to-slate-950',
    accent: 'text-rose-400',
    image: 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=1200&q=80',
  },
];

const CATEGORY_TILES = [
  { label: 'Men',         image: 'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=400&q=80',   link: '/products?gender=Men' },
  { label: 'Women',       image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400&q=80', link: '/products?gender=Women' },
  { label: 'Sneakers',    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80',   link: '/products?category=Sneakers' },
  { label: 'Footwear',    image: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=400&q=80', link: '/products?category=Footwear' },
  { label: 'Ethnic Wear', image: 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=400&q=80', link: '/products?category=Ethnic+Wear' },
  { label: 'Casual Wear', image: 'https://images.unsplash.com/photo-1548126032-079a0fb0099d?w=400&q=80',   link: '/products?category=Casual+Wear' },
];

function ProductCard({ product }: { product: Product }) {
  const { toggleWishlist, isInWishlist, addToCart } = useFashionKart();
  const navigate = useNavigate();
  const price = Math.round(product.basePrice * (1 - product.discountPercent / 100));
  const liked = isInWishlist(product.id);

  return (
    <div className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      {/* Image */}
      <div
        className="relative aspect-[3/4] bg-slate-100 cursor-pointer overflow-hidden"
        onClick={() => navigate(`/products/${product.id}`)}
      >
        <img
          src={product.images[0]}
          alt={product.title}
          referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {product.discountPercent > 0 && (
          <div className="absolute top-3 left-3 bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow">
            {product.discountPercent}% OFF
          </div>
        )}
        {product.isNewArrival && (
          <div className="absolute top-3 right-10 bg-blue-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow">
            NEW
          </div>
        )}
        <button
          onClick={e => { e.stopPropagation(); toggleWishlist(product.id); }}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center shadow transition-all ${liked ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-500 hover:bg-rose-50 hover:text-rose-500'}`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-white' : ''}`} />
        </button>
      </div>

      {/* Info */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">{product.brand}</p>
          <h3
            className="text-sm font-bold text-slate-900 mt-0.5 line-clamp-2 leading-snug cursor-pointer hover:text-blue-600"
            onClick={() => navigate(`/products/${product.id}`)}
          >
            {product.title}
          </h3>
          <div className="flex items-center gap-1.5 mt-1.5">
            <div className="flex items-center gap-0.5 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              <Star className="w-2.5 h-2.5 fill-white" />
              {product.rating}
            </div>
            <span className="text-[10px] text-slate-400">({product.ratingCount.toLocaleString('en-IN')})</span>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900 tabular-nums">â‚¹{price.toLocaleString('en-IN')}</span>
            {product.discountPercent > 0 && (
              <span className="text-xs text-slate-400 line-through tabular-nums">â‚¹{product.basePrice.toLocaleString('en-IN')}</span>
            )}
          </div>
          <button
            onClick={() => {
              const v = product.variants[0];
              if (v) addToCart(product.id, v.id, 1);
            }}
            className="mt-2.5 w-full py-2 bg-slate-900 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl transition-colors"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  const { products } = useFashionKart();
  const navigate = useNavigate();
  const countdown = useCountdown(8 * 3600 + 42 * 60 + 19);
  const [heroIdx, setHeroIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setHeroIdx(i => (i + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(t);
  }, []);

  const deals = products.filter(p => p.isDealOfTheDay);
  const newArrivals = products.filter(p => p.isNewArrival);
  const featured = products.filter(p => p.isFeatured);
  const hero = HERO_SLIDES[heroIdx];

  return (
    <div className="bg-slate-50">
      {/* â”€â”€ Hero Banner â”€â”€ */}
      <section className="relative overflow-hidden">
        <div className={`bg-gradient-to-r ${hero.bg} transition-all duration-700`}>
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 items-center min-h-[480px] lg:min-h-[540px] gap-8 py-12">
              <div className="text-white z-10">
                <div className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-900 text-[11px] font-extrabold px-3 py-1 rounded-full mb-4 uppercase tracking-widest shadow">
                  <Zap className="w-3 h-3 fill-slate-900" /> {hero.badge}
                </div>
                <h1 className="text-4xl lg:text-6xl font-extrabold leading-tight tracking-tight mb-4">
                  {hero.headline}
                </h1>
                <p className="text-slate-300 text-lg mb-8 max-w-md">{hero.sub}</p>
                <div className="flex items-center gap-3 flex-wrap">
                  <Link
                    to={hero.link}
                    className="inline-flex items-center gap-2 bg-white text-slate-900 font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg hover:bg-amber-50 transition-all hover:scale-105 active:scale-95"
                  >
                    {hero.cta} <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/products"
                    className="inline-flex items-center gap-2 border border-white/30 text-white font-semibold text-sm px-5 py-3.5 rounded-xl hover:bg-white/10 transition-all"
                  >
                    Browse All
                  </Link>
                </div>
              </div>
              <div className="relative hidden lg:block">
                <div className="absolute inset-0 bg-gradient-to-l from-transparent to-slate-900/20 z-10 rounded-2xl" />
                <img
                  src={hero.image}
                  alt={hero.headline}
                  referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                  className="w-full h-[480px] object-cover rounded-2xl shadow-2xl"
                />
              </div>
            </div>
          </div>
        </div>
        {/* Dot indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setHeroIdx(i)}
              className={`rounded-full transition-all cursor-pointer ${i === heroIdx ? 'w-6 h-2 bg-white' : 'w-2 h-2 bg-white/40'}`}
            />
          ))}
        </div>
      </section>

      {/* â”€â”€ Category grid â”€â”€ */}
      <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-extrabold text-slate-900">Shop by Category</h2>
          <Link to="/products" className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">
            All Products <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
          {CATEGORY_TILES.map(cat => (
            <Link
              key={cat.label}
              to={cat.link}
              className="group flex flex-col items-center gap-2"
            >
              <div className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 group-hover:border-blue-500 transition-all shadow-sm group-hover:shadow-lg">
                <img
                  src={cat.image}
                  alt={cat.label}
                  referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <span className="text-xs font-extrabold text-slate-700 group-hover:text-blue-600 transition-colors">{cat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* â”€â”€ Deals of the Day â”€â”€ */}
      {deals.length > 0 && (
        <section className="bg-white py-12 border-y border-slate-200">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-extrabold text-slate-900">Deals of the Day</h2>
                  <div className="flex items-center gap-1.5 bg-rose-600 text-white text-xs font-extrabold px-3 py-1 rounded-full">
                    <Clock className="w-3.5 h-3.5" />
                    Ends in {countdown}
                  </div>
                </div>
                <p className="text-sm text-slate-500 mt-1">Today's best discounts â€” hurry before they sell out</p>
              </div>
              <Link to="/products" className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
              {deals.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* â”€â”€ Promo strip â”€â”€ */}
      <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl overflow-hidden relative">
          <div className="absolute right-0 inset-y-0 w-40 opacity-10 flex items-center justify-center">
            <Sparkles className="w-full h-full text-white" />
          </div>
          <div>
            <p className="text-indigo-200 text-xs font-bold uppercase tracking-widest mb-1">Exclusive Offer</p>
            <h3 className="text-white font-extrabold text-2xl">Use code <span className="font-mono bg-white/10 px-2 py-0.5 rounded text-amber-300">FASHION200</span></h3>
            <p className="text-indigo-200 text-sm mt-1">Flat â‚¹200 off on orders above â‚¹999 â€” first order special</p>
          </div>
          <Link
            to="/products"
            className="bg-white text-indigo-700 font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg hover:bg-amber-50 transition-all hover:scale-105 active:scale-95 shrink-0"
          >
            Shop &amp; Save
          </Link>
        </div>
      </section>

      {/* â”€â”€ New Arrivals â”€â”€ */}
      {newArrivals.length > 0 && (
        <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" /> New Arrivals
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">Fresh drops this season</p>
            </div>
            <Link to="/products" className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">
              See All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
            {newArrivals.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* â”€â”€ Featured â”€â”€ */}
      {featured.length > 0 && (
        <section className="bg-white border-t border-slate-200 py-12">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-600" /> Trending Now
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">Editor's picks â€” the best sellers this week</p>
              </div>
              <Link to="/products" className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
              {featured.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* â”€â”€ Trust section â”€â”€ */}
      <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, title: '100% Authentic Products', desc: 'Every product sourced directly from brands and verified sellers. No counterfeits, guaranteed.' },
            { icon: Truck, title: 'Pan-India Fast Delivery', desc: 'Ships to 15,000+ pincodes. Free delivery on orders above â‚¹999 via BlueDart & Delhivery.' },
            { icon: RefreshCw, title: 'Easy 7-Day Returns', desc: 'Changed your mind? Return or exchange within 7 days of delivery, no questions asked.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
                <Icon className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-extrabold text-slate-900 mb-2">{title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
