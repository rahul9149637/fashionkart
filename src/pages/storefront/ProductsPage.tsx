import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  SlidersHorizontal, Search, X, Star, Heart, ChevronDown,
  ArrowUpDown, Check, Package,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';
import { ProductImage } from '../../components/storefront/ProductImage';

const CATEGORIES = ['All', 'Men', 'Women', 'Sneakers', 'Footwear', 'Ethnic Wear', 'Casual Wear', 'Accessories'];
const GENDERS    = ['All', 'Men', 'Women', 'Unisex'];
const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price_asc',   label: 'Price: Low to High' },
  { value: 'price_desc',  label: 'Price: High to Low' },
  { value: 'rating',      label: 'Top Rated' },
  { value: 'discount',    label: 'Biggest Discount' },
  { value: 'newest',      label: 'Newest First' },
];

function ProductCard({ product }: { product: Product }) {
  const { toggleWishlist, isInWishlist, addToCart } = useFashionKart();
  const navigate = useNavigate();
  const price = Math.round(product.basePrice * (1 - product.discountPercent / 100));
  const liked = isInWishlist(product.id);

  return (
    <div className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <div
        className="relative aspect-[3/4] bg-slate-100 cursor-pointer overflow-hidden"
        onClick={() => navigate(`/products/${product.id}`)}
      >
        <img
          src={product.images[0]}
          alt={product.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={e => { (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
        />
        {product.discountPercent > 0 && (
          <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
            {product.discountPercent}% OFF
          </span>
        )}
        {product.isNewArrival && (
          <span className="absolute top-2 right-10 bg-blue-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">NEW</span>
        )}
        <button
          onClick={e => { e.stopPropagation(); toggleWishlist(product.id); }}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center shadow transition-all ${liked ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-500 hover:bg-rose-50 hover:text-rose-500'}`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-white' : ''}`} />
        </button>
        {/* Hover overlay */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform p-3">
          <button
            onClick={e => { e.stopPropagation(); const v = product.variants[0]; if (v) addToCart(product.id, v.id); }}
            className="w-full py-2 bg-slate-900/90 backdrop-blur-sm text-white text-xs font-extrabold rounded-xl hover:bg-blue-700 transition-colors"
          >
            Quick Add
          </button>
        </div>
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{product.brand}</p>
          <h3
            className="text-sm font-semibold text-slate-900 mt-0.5 line-clamp-2 leading-snug cursor-pointer hover:text-blue-600"
            onClick={() => navigate(`/products/${product.id}`)}
          >
            {product.title}
          </h3>
          <div className="flex items-center gap-1 mt-1">
            <div className="flex items-center gap-0.5 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              <Star className="w-2.5 h-2.5 fill-white" /> {product.rating}
            </div>
            <span className="text-[10px] text-slate-400">({product.ratingCount.toLocaleString('en-IN')})</span>
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-sm font-extrabold text-slate-900">₹{price.toLocaleString('en-IN')}</span>
          {product.discountPercent > 0 && (
            <span className="text-xs text-slate-400 line-through">₹{product.basePrice.toLocaleString('en-IN')}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductsPage() {
  const { products } = useFashionKart();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramCategory = searchParams.get('category') || 'All';
  const paramGender   = searchParams.get('gender')   || 'All';
  const paramSearch   = searchParams.get('search')   || '';

  const [category, setCategory] = useState(CATEGORIES.includes(paramCategory) ? paramCategory : 'All');
  const [gender, setGender]     = useState(GENDERS.includes(paramGender) ? paramGender : 'All');
  const [sortBy, setSortBy]     = useState('recommended');
  const [maxPrice, setMaxPrice] = useState(20000);
  const [search, setSearch]     = useState(paramSearch);
  const [showFilters, setShowFilters] = useState(true);
  const [page, setPage]         = useState(1);
  const PER_PAGE = 20;

  // Sync URL params
  useEffect(() => {
    setCategory(CATEGORIES.includes(paramCategory) ? paramCategory : 'All');
    setGender(GENDERS.includes(paramGender) ? paramGender : 'All');
    setSearch(paramSearch);
    setPage(1);
  }, [paramCategory, paramGender, paramSearch]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    if (category !== 'All') list = list.filter(p => p.category === category);
    if (gender !== 'All')   list = list.filter(p => p.gender === gender || p.gender === 'Unisex');
    list = list.filter(p => Math.round(p.basePrice * (1 - p.discountPercent / 100)) <= maxPrice);

    switch (sortBy) {
      case 'price_asc':  return list.sort((a, b) => Math.round(a.basePrice * (1-a.discountPercent/100)) - Math.round(b.basePrice * (1-b.discountPercent/100)));
      case 'price_desc': return list.sort((a, b) => Math.round(b.basePrice * (1-b.discountPercent/100)) - Math.round(a.basePrice * (1-a.discountPercent/100)));
      case 'rating':     return list.sort((a, b) => b.rating - a.rating);
      case 'discount':   return list.sort((a, b) => b.discountPercent - a.discountPercent);
      case 'newest':     return list.filter(p => p.isNewArrival).concat(list.filter(p => !p.isNewArrival));
      default:           return list;
    }
  }, [products, search, category, gender, maxPrice, sortBy]);

  const totalPages = Math.ceil(filteredProducts.length / PER_PAGE);
  const paginated  = filteredProducts.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const handleCategoryChange = (c: string) => {
    setCategory(c); setPage(1);
    const p = new URLSearchParams(searchParams);
    if (c === 'All') p.delete('category'); else p.set('category', c);
    setSearchParams(p);
  };
  const handleGenderChange = (g: string) => {
    setGender(g); setPage(1);
    const p = new URLSearchParams(searchParams);
    if (g === 'All') p.delete('gender'); else p.set('gender', g);
    setSearchParams(p);
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 mb-6 flex items-center gap-1.5">
        <Link to="/" className="hover:text-blue-600">Home</Link>
        <span>/</span>
        <span className="text-slate-900 font-semibold">
          {category !== 'All' ? category : gender !== 'All' ? gender : search ? `Search: "${search}"` : 'All Products'}
        </span>
      </nav>

      <div className="flex gap-8">
        {/* ── Sidebar Filters ── */}
        {showFilters && (
          <aside className="hidden lg:block w-56 shrink-0 space-y-7">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-widest mb-3">Category</h3>
              <div className="space-y-1">
                {CATEGORIES.map(c => (
                  <button
                    key={c}
                    onClick={() => handleCategoryChange(c)}
                    className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${category === c ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    {c}
                    {category === c && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-widest mb-3">Gender</h3>
              <div className="space-y-1">
                {GENDERS.map(g => (
                  <button
                    key={g}
                    onClick={() => handleGenderChange(g)}
                    className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${gender === g ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    {g}
                    {gender === g && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-widest mb-3">
                Max Price <span className="font-mono text-blue-600">₹{maxPrice.toLocaleString('en-IN')}</span>
              </h3>
              <input
                type="range"
                min={200}
                max={20000}
                step={100}
                value={maxPrice}
                onChange={e => { setMaxPrice(Number(e.target.value)); setPage(1); }}
                className="w-full accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>₹200</span>
                <span>₹20,000</span>
              </div>
            </div>

            {(category !== 'All' || gender !== 'All' || search || maxPrice < 20000) && (
              <button
                onClick={() => {
                  setCategory('All'); setGender('All'); setMaxPrice(20000); setSearch('');
                  setPage(1); setSearchParams({});
                }}
                className="w-full py-2 border border-rose-300 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-50 transition-colors"
              >
                Clear All Filters
              </button>
            )}
          </aside>
        )}

        {/* ── Product grid ── */}
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(v => !v)}
                className="hidden lg:flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {showFilters ? 'Hide' : 'Show'} Filters
              </button>
              <span className="text-sm text-slate-500">
                <strong className="text-slate-900">{filteredProducts.length}</strong> products
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Mobile filter chips */}
              <div className="lg:hidden flex gap-1 overflow-x-auto no-scrollbar">
                {CATEGORIES.slice(1).map(c => (
                  <button
                    key={c}
                    onClick={() => handleCategoryChange(category === c ? 'All' : c)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${category === c ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 text-slate-600 hover:border-blue-400'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {/* Sort */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={e => { setSortBy(e.target.value); setPage(1); }}
                  className="pl-3 pr-8 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:border-blue-500 cursor-pointer appearance-none"
                >
                  {SORT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active filters */}
          {(category !== 'All' || gender !== 'All' || search) && (
            <div className="flex flex-wrap gap-2 mb-4">
              {category !== 'All' && (
                <span className="flex items-center gap-1 bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full border border-blue-200">
                  {category}
                  <button onClick={() => handleCategoryChange('All')}><X className="w-3 h-3" /></button>
                </span>
              )}
              {gender !== 'All' && (
                <span className="flex items-center gap-1 bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full border border-blue-200">
                  {gender}
                  <button onClick={() => handleGenderChange('All')}><X className="w-3 h-3" /></button>
                </span>
              )}
              {search && (
                <span className="flex items-center gap-1 bg-amber-50 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-200">
                  "{search}"
                  <button onClick={() => { setSearch(''); const p = new URLSearchParams(searchParams); p.delete('search'); setSearchParams(p); }}><X className="w-3 h-3" /></button>
                </span>
              )}
            </div>
          )}

          {/* Grid */}
          {paginated.length === 0 ? (
            <div className="text-center py-24">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700">No products found</h3>
              <p className="text-slate-400 text-sm mt-1">Try adjusting your filters or search query</p>
              <button
                onClick={() => { setCategory('All'); setGender('All'); setMaxPrice(20000); setSearch(''); setPage(1); setSearchParams({}); }}
                className="mt-4 px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
              {paginated.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-xl text-sm font-bold transition-colors ${page === p ? 'bg-blue-600 text-white' : 'border border-slate-300 text-slate-600 hover:bg-slate-100'}`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
