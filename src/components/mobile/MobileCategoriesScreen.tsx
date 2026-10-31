import React, { useState, useMemo } from 'react';
import {
  SlidersHorizontal,
  Star,
  Heart,
  ArrowUpDown,
  Search,
  Check,
  X,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Product } from '../../data/fashionData';

interface MobileCategoriesScreenProps {
  onSelectProduct: (product: Product) => void;
  selectedCategoryName: string | null;
  onClearCategory: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export const MobileCategoriesScreen: React.FC<MobileCategoriesScreenProps> = ({
  onSelectProduct,
  selectedCategoryName,
  onClearCategory,
  searchQuery,
  setSearchQuery,
}) => {
  const { products, toggleWishlist, isInWishlist } = useFashionKart();

  const [activeGender, setActiveGender] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>(selectedCategoryName || 'All');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'rating'>('recommended');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [priceRange, setPriceRange] = useState<number>(5000);

  const categories = ['All', 'Sneakers', 'Ethnic Wear', 'Casual Wear', 'Footwear'];
  const genders = ['All', 'Men', 'Women', 'Unisex'];

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search Filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchBrand = p.brand.toLowerCase().includes(q);
          const matchCategory = p.category.toLowerCase().includes(q);
          if (!matchTitle && !matchBrand && !matchCategory) return false;
        }

        // Category Filter
        if (selectedCategory !== 'All' && p.category !== selectedCategory) {
          return false;
        }

        // Gender Filter
        if (activeGender !== 'All' && p.gender !== activeGender && p.gender !== 'Unisex') {
          return false;
        }

        // Price Filter
        const effectivePrice = Math.round(p.basePrice * (1 - p.discountPercent / 100));
        if (effectivePrice > priceRange) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const priceA = Math.round(a.basePrice * (1 - a.discountPercent / 100));
        const priceB = Math.round(b.basePrice * (1 - b.discountPercent / 100));

        if (sortBy === 'price_asc') return priceA - priceB;
        if (sortBy === 'price_desc') return priceB - priceA;
        if (sortBy === 'rating') return b.rating - a.rating;
        return 0; // recommended
      });
  }, [products, searchQuery, selectedCategory, activeGender, priceRange, sortBy]);

  return (
    <div className="pb-16 bg-slate-50 min-h-screen">
      {/* Top Filter & Sort Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 px-3 py-2.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          {/* Quick Gender Segmented Bar */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {genders.map((g) => (
              <button
                key={g}
                onClick={() => setActiveGender(g)}
                className={`px-3 py-1 text-xs font-semibold rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                  activeGender === g
                    ? 'bg-[#2874F0] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Filter & Sort Action Triggers */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowFilterDrawer(true)}
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Sub-Category Horizontal Scroll Chips */}
        <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar pt-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => {
                setSelectedCategory(c);
                if (c === 'All') onClearCategory();
              }}
              className={`px-3 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors border cursor-pointer ${
                selectedCategory === c
                  ? 'border-[#2874F0] text-[#2874F0] bg-blue-50/60 font-bold'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header Count & Sort Selector */}
      <div className="px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
        <span>Showing <b className="text-slate-900">{filteredProducts.length}</b> products</span>
        <div className="flex items-center gap-1">
          <ArrowUpDown className="w-3 h-3 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="text-xs text-slate-800 font-semibold bg-transparent border-0 focus:outline-hidden cursor-pointer"
          >
            <option value="recommended">Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="p-8 text-center bg-white mx-3 my-4 rounded-xl border border-slate-200">
          <Search className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="font-bold text-slate-800 text-sm">No products found</h4>
          <p className="text-xs text-slate-400 mt-1">
            Try adjusting your search keywords, price filters, or category selection.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('All');
              setActiveGender('All');
              setPriceRange(5000);
              setSearchQuery('');
              onClearCategory();
            }}
            className="mt-3 px-4 py-2 text-xs font-bold text-white bg-[#2874F0] rounded-lg cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 px-3">
          {filteredProducts.map((prod) => {
            const effectivePrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
            const inWish = isInWishlist(prod.id);
            const totalStock = prod.variants.reduce((acc, v) => acc + v.stockQuantity, 0);

            return (
              <div
                key={prod.id}
                onClick={() => onSelectProduct(prod)}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="relative aspect-4/3 bg-slate-50">
                  <img
                    src={prod.images[0]}
                    alt={prod.title}
                    referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                  />

                  {/* Wishlist Floating Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(prod.id);
                    }}
                    className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-xs transition-all ${
                      inWish
                        ? 'bg-rose-50 text-rose-600 shadow-sm'
                        : 'bg-white/80 text-slate-400 hover:text-rose-600'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${inWish ? 'fill-rose-600' : ''}`} />
                  </button>

                  {/* Discount Tag */}
                  <span className="absolute bottom-2 left-2 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs">
                    {prod.discountPercent}% OFF
                  </span>
                </div>

                <div className="p-2.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {prod.brand}
                      </span>
                      <div className="flex items-center gap-0.5 bg-emerald-50 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded">
                        <Star className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" />
                        <span>{prod.rating}</span>
                      </div>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-800 line-clamp-2 mt-0.5">
                      {prod.title}
                    </h4>
                  </div>

                  <div className="mt-2 pt-1 border-t border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-extrabold text-sm text-slate-900 tabular-nums">
                        â‚¹{effectivePrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] text-slate-400 line-through tabular-nums">
                        â‚¹{prod.basePrice}
                      </span>
                    </div>

                    {/* Stock Alert */}
                    <div className="mt-1">
                      {totalStock > 0 ? (
                        <span className="text-[10px] text-emerald-700 font-semibold">
                          Available in {prod.variants.length} sizes
                        </span>
                      ) : (
                        <span className="text-[10px] text-rose-600 font-bold">Out of Stock</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filter Slide Drawer */}
      {showFilterDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div className="w-4/5 max-w-sm h-full bg-white p-5 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-sm">Filter Products</h3>
                <button
                  onClick={() => setShowFilterDrawer(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Price Filter Slider */}
              <div className="mt-5">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-800">Max Price (â‚¹)</label>
                  <span className="text-xs font-bold text-blue-600">â‚¹{priceRange.toLocaleString('en-IN')}</span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={6000}
                  step={200}
                  value={priceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>â‚¹1,000</span>
                  <span>â‚¹6,000</span>
                </div>
              </div>

              {/* Gender Section */}
              <div className="mt-5">
                <label className="text-xs font-bold text-slate-800 mb-2 block">Gender Target</label>
                <div className="grid grid-cols-2 gap-2">
                  {genders.map((g) => (
                    <button
                      key={g}
                      onClick={() => setActiveGender(g)}
                      className={`py-2 text-xs font-semibold rounded-lg border text-center transition-colors cursor-pointer ${
                        activeGender === g
                          ? 'border-[#2874F0] bg-blue-50 text-[#2874F0]'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Section */}
              <div className="mt-5">
                <label className="text-xs font-bold text-slate-800 mb-2 block">Category</label>
                <div className="space-y-1.5">
                  {categories.map((c) => (
                    <button
                      key={c}
                      onClick={() => setSelectedCategory(c)}
                      className={`w-full py-2 px-3 text-xs font-semibold rounded-lg border text-left flex items-center justify-between cursor-pointer ${
                        selectedCategory === c
                          ? 'border-[#2874F0] bg-blue-50 text-[#2874F0]'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <span>{c}</span>
                      {selectedCategory === c && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Apply & Reset CTAs */}
            <div className="pt-4 border-t border-slate-200 flex gap-2">
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setActiveGender('All');
                  setPriceRange(5000);
                }}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Reset
              </button>
              <button
                onClick={() => setShowFilterDrawer(false)}
                className="flex-1 py-2.5 text-xs font-bold text-white bg-[#2874F0] rounded-lg hover:bg-blue-600 cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
