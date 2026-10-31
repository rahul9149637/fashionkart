import React from 'react';
import { Home, Grid, Sparkles, ShoppingBag, User, Heart } from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';

interface MobileBottomNavProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenStylist?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeTab, onSelectTab, onOpenStylist }) => {
  const { cart, wishlist } = useFashionKart();
  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'categories', label: 'Explore', icon: Grid },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlist.length },
    { id: 'cart', label: 'Cart', icon: ShoppingBag, badge: totalCartCount },
    { id: 'account', label: 'Account', icon: User },
  ];

  return (
    <nav className="bg-white/95 backdrop-blur-xl border-t border-slate-200/80 px-1 py-1.5 flex items-center justify-around sticky bottom-0 z-30 shadow-2xl">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all relative cursor-pointer group ${
              isActive ? 'text-[#2874F0]' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <div className="relative">
              {isActive && (
                <div className="absolute inset-0 bg-blue-100 rounded-xl scale-150 -z-10" />
              )}
              <Icon
                className={`w-5 h-5 transition-all ${
                  isActive ? 'stroke-[2.5px] scale-110' : 'stroke-[1.8px] group-hover:scale-105'
                }`}
              />
              {Boolean(tab.badge && tab.badge > 0) && (
                <span className={`absolute -top-1.5 -right-2 text-white text-[9px] font-extrabold min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5 leading-none shadow ${
                  tab.id === 'wishlist' ? 'bg-rose-500' : 'bg-[#2874F0]'
                }`}>
                  {(tab.badge || 0) > 9 ? '9+' : tab.badge}
                </span>
              )}
            </div>
            <span
              className={`text-[10px] mt-1 tracking-tight font-${isActive ? 'extrabold' : 'medium'}`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}

      {/* AI Stylist fab-style button in center (overlaid) */}
      <button
        onClick={onOpenStylist}
        className="flex flex-col items-center justify-center flex-1 py-1 cursor-pointer group relative"
        aria-label="AI Stylist"
      >
        {/* subtle glow */}
        <div className="relative">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-400/40 group-hover:shadow-indigo-400/60 transition-all group-hover:scale-110 active:scale-95">
            <Sparkles className="w-4.5 h-4.5 text-amber-300" />
          </div>
        </div>
        <span className="text-[10px] mt-1 font-extrabold text-indigo-600 tracking-tight">Stylist</span>
      </button>
    </nav>
  );
};
