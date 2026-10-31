import React from 'react';
import { Search, MapPin, Heart, ShoppingBag, X } from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';

interface MobileHeaderProps {
  onSearchClick: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  onSearchClick,
  searchQuery,
  setSearchQuery,
  onNavigateTab,
}) => {
  const { wishlist, cart, addresses, selectedAddressId } = useFashionKart();
  const currentAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
  const totalCartItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="bg-gradient-to-b from-[#1a5fbd] to-[#2874F0] text-white px-4 pt-3 pb-3.5 sticky top-0 z-30 shadow-xl">
      {/* Top Brand Row */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => onNavigateTab('home')}
          className="flex items-baseline gap-1.5 cursor-pointer"
        >
          <span className="font-extrabold text-[22px] tracking-tight italic text-white drop-shadow">
            FashionKart
          </span>
          <span className="text-[10px] font-black text-amber-300 italic tracking-widest">
            PLUS
          </span>
        </button>

        {/* Delivery Location */}
        <button
          onClick={() => onNavigateTab('account')}
          className="flex items-center gap-1.5 bg-blue-600/60 hover:bg-blue-600/80 cursor-pointer px-2.5 py-1 rounded-lg text-[11px] max-w-[140px] transition-colors"
        >
          <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
          <span className="truncate text-blue-100 font-medium">
            {currentAddress ? `${currentAddress.city} ${currentAddress.postalCode}` : 'Set Location'}
          </span>
        </button>

        {/* Action Icons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigateTab('wishlist')}
            className="relative p-1 text-white hover:text-amber-300 transition-colors cursor-pointer"
            title="Wishlist"
          >
            <Heart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute -top-1 -right-1.5 bg-rose-500 border-2 border-[#2874F0] text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center leading-none">
                {wishlist.length}
              </span>
            )}
          </button>
          <button
            onClick={() => onNavigateTab('cart')}
            className="relative p-1 text-white hover:text-amber-300 transition-colors cursor-pointer"
            title="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {totalCartItems > 0 && (
              <span className="absolute -top-1 -right-1.5 bg-amber-400 border-2 border-[#2874F0] text-slate-950 text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center leading-none">
                {totalCartItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={onSearchClick}
          placeholder="Search Kurtas, Sneakers, Denim, Brands..."
          className="w-full bg-white text-slate-800 placeholder-slate-400 text-xs pl-10 pr-9 py-2.5 rounded-xl shadow-inner focus:outline-none focus:ring-2 focus:ring-amber-400/70 font-medium"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
