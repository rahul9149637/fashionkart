import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ShoppingBag, Heart, User, Menu, X, ChevronDown,
  Sparkles, MapPin, Truck, RefreshCw, ShieldCheck, Phone,
  Mail, CheckCircle2,
} from 'lucide-react';
import { useFashionKart } from '../context/FashionKartContext';
import { AIStylistDrawer } from '../components/ai/AIStylistDrawer';
import { RazorpayModal } from '../components/RazorpayModal';
import { LegalModal } from '../components/legal/LegalModal';
import { Product } from '../data/fashionData';

type FooterLink = { label: string; to?: string; href?: string };

const FOOTER_SECTIONS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'Men', to: '/products?gender=Men' },
      { label: 'Women', to: '/products?gender=Women' },
      { label: 'Ethnic Wear', to: '/products?category=Ethnic+Wear' },
      { label: 'Sneakers', to: '/products?category=Sneakers' },
      { label: 'Footwear', to: '/products?category=Footwear' },
      { label: 'Casual Wear', to: '/products?category=Casual+Wear' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Track Order', to: '/account' },
      { label: 'Returns & Exchanges', to: '/account' },
      { label: 'Contact Us', href: 'mailto:support@fashionkart.in' },
      { label: 'FAQs', href: 'mailto:support@fashionkart.in?subject=FAQ' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About FashionKart', to: '/' },
      { label: 'Careers', href: 'mailto:careers@fashionkart.in' },
      { label: 'Press', href: 'mailto:press@fashionkart.in' },
      { label: 'Affiliate Program', href: 'mailto:partners@fashionkart.in' },
      { label: 'Sustainability', href: 'mailto:support@fashionkart.in?subject=Sustainability' },
    ],
  },
];

const NAV_CATEGORIES = [
  { label: 'Men',        path: '/products?gender=Men' },
  { label: 'Women',      path: '/products?gender=Women' },
  { label: 'Ethnic Wear',path: '/products?category=Ethnic+Wear' },
  { label: 'Sneakers',   path: '/products?category=Sneakers' },
  { label: 'Footwear',   path: '/products?category=Footwear' },
  { label: 'Casual Wear',path: '/products?category=Casual+Wear' },
];

export function StorefrontLayout() {
  const { cart, wishlist, authUser, toastMessage, initiateCheckout, showToast } = useFashionKart();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isStylistOpen, setIsStylistOpen] = useState(false);
  const [isRazorpayOpen, setIsRazorpayOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  // Close mobile menu on route change
  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleOpenCheckout = () => {
    const check = initiateCheckout();
    if (check.success && authUser) {
      setIsRazorpayOpen(true);
    } else if (check.success) {
      showToast('Please sign in before checkout.');
      navigate('/account');
    } else {
      showToast(check.message || 'Cart is empty');
    }
  };

  const handleSelectProduct = (product: Product) => {
    navigate(`/products/${product.id}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans">
      {/* ── Top announcement bar ── */}
      <div className="bg-slate-900 text-white py-2 px-4 text-center text-xs font-medium tracking-wide hidden sm:flex items-center justify-between">
        <div className="flex items-center gap-4 text-slate-400">
          <a href="tel:+919876543210" className="flex items-center gap-1.5 hover:text-white"><Phone className="w-3 h-3" /> +91 98765 43210</a>
          <a href="mailto:support@fashionkart.in" className="flex items-center gap-1.5 hover:text-white"><Mail className="w-3 h-3" /> support@fashionkart.in</a>
        </div>
        <span className="flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-amber-400" />
          Free delivery on orders above ₹999 · Use code <strong className="font-mono text-amber-300 ml-1">FASHION200</strong> for ₹200 off
        </span>
      </div>

      {/* ── Main header ── */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center font-extrabold text-white text-sm shadow-md">
                FK
              </div>
              <div className="hidden sm:block">
                <div className="font-extrabold text-lg text-slate-900 tracking-tight leading-none">FashionKart</div>
                <div className="text-[10px] text-slate-400 font-medium">India's Fashion Store</div>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-1 ml-4">
              {NAV_CATEGORIES.map(cat => (
                <Link
                  key={cat.label}
                  to={cat.path}
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                >
                  {cat.label}
                </Link>
              ))}
            </nav>

            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden sm:flex">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search kurtas, sneakers, denim jackets…"
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
              </div>
            </form>

            {/* Right actions */}
            <div className="flex items-center gap-1 ml-auto lg:ml-0">
              {/* AI Stylist */}
              <button
                onClick={() => setIsStylistOpen(true)}
                className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors border border-indigo-200"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                AI Stylist
              </button>

              {/* Wishlist */}
              <Link
                to="/wishlist"
                className="relative p-2.5 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center leading-none">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <Link
                to="/cart"
                className="relative p-2.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-blue-600 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center leading-none">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Account */}
              <Link
                to="/account"
                className="hidden sm:flex items-center gap-1.5 p-2.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              >
                <User className="w-5 h-5" />
                {authUser && (
                  <span className="text-xs font-semibold text-slate-700 max-w-[80px] truncate hidden lg:block">
                    {authUser.name.split(' ')[0]}
                  </span>
                )}
              </Link>

              {/* Mobile menu toggle */}
              <button
                onClick={() => setMobileMenuOpen(v => !v)}
                className="lg:hidden p-2.5 rounded-xl text-slate-600 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile search */}
          <div className="sm:hidden pb-3">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search products…"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
              />
            </form>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-4 shadow-xl">
            <nav className="flex flex-col gap-1">
              {NAV_CATEGORIES.map(cat => (
                <Link
                  key={cat.label}
                  to={cat.path}
                  className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                >
                  {cat.label}
                </Link>
              ))}
              <div className="border-t border-slate-100 mt-2 pt-2">
                <Link to="/account" className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  {authUser ? authUser.name : 'Sign In / Register'}
                </Link>
                <button
                  onClick={() => setIsStylistOpen(true)}
                  className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold text-indigo-600 hover:bg-indigo-50 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-500" /> AI Stylist
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* ── Page content ── */}
      <main className="flex-1">
        <Outlet context={{ onOpenCheckout: handleOpenCheckout }} />
      </main>

      {/* ── Footer ── */}
      <footer className="bg-slate-900 text-slate-300 mt-16">
        {/* Trust badges */}
        <div className="border-b border-slate-800">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { icon: Truck, title: 'Free Delivery', sub: 'On orders above ₹999' },
              { icon: RefreshCw, title: '7-Day Returns', sub: 'Hassle-free exchanges' },
              { icon: ShieldCheck, title: '100% Authentic', sub: 'Direct from brands' },
              { icon: ShieldCheck, title: 'Secure Payments', sub: 'Razorpay · UPI · Cards' },
            ].map(({ icon: Icon, title, sub }) => (
              <div key={title} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{title}</div>
                  <div className="text-xs text-slate-400">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Links */}
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 sm:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-extrabold text-white text-xs">FK</div>
              <span className="font-extrabold text-white">FashionKart</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              India's premium fashion destination — kurtas, denim, sneakers, ethnic wear and more, delivered fast.
            </p>
          </div>
          {FOOTER_SECTIONS.map(section => (
            <div key={section.title}>
              <h4 className="text-sm font-extrabold text-white mb-4 uppercase tracking-wider">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map(link => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to} className="text-xs text-slate-400 hover:text-white transition-colors">{link.label}</Link>
                    ) : (
                      <a href={link.href} className="text-xs text-slate-400 hover:text-white transition-colors">{link.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-800 py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-screen-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>© 2026 FashionKart Retail Pvt Ltd · All rights reserved</span>
            <div className="flex items-center gap-4">
              <button onClick={() => setIsLegalOpen(true)} className="hover:text-white transition-colors">Privacy & Legal</button>
              <button onClick={() => setIsLegalOpen(true)} className="hover:text-white transition-colors">DPDP Act 2023</button>
              <button onClick={() => setIsLegalOpen(true)} className="hover:text-white transition-colors">Returns Policy</button>
            </div>
          </div>
        </div>
      </footer>

      {/* Global overlays */}
      <AIStylistDrawer isOpen={isStylistOpen} onClose={() => setIsStylistOpen(false)} onSelectProduct={handleSelectProduct} />
      <RazorpayModal isOpen={isRazorpayOpen} onClose={() => setIsRazorpayOpen(false)} onSuccess={() => { setIsRazorpayOpen(false); navigate('/account'); }} />
      <LegalModal isOpen={isLegalOpen} onClose={() => setIsLegalOpen(false)} />

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-slate-900/95 backdrop-blur-xl text-white pl-3 pr-4 py-2.5 rounded-full shadow-2xl border border-slate-700/80 flex items-center gap-2 text-sm font-semibold pointer-events-none">
          <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3 h-3 text-white" />
          </div>
          <span className="max-w-xs truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
