/**
 * AdminDashboard â€” Single unified admin page.
 * Tabs: Overview Â· Orders Â· Products Â· Inventory Â· Coupons Â· Flipkart Sync
 * Accessible at /admin (requires ADMIN or MERCHANT role)
 */
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Package, Warehouse, Tag, Globe,
  LogOut, Bell, Search, Edit2, AlertTriangle, CheckCircle2,
  RefreshCw, Download, Zap, XCircle, DollarSign, TrendingUp,
  Clock, ArrowRight, Star, Check, BarChart3, Users, Menu, X,
  Plus, ArrowUpRight, ShieldCheck,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Order } from '../../data/fashionData';
import { AddProductModal } from '../../components/admin/AddProductModal';

// â”€â”€â”€ Tab type â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
type Tab = 'overview' | 'orders' | 'products' | 'inventory' | 'coupons' | 'flipkart';

const TABS: { id: Tab; label: string; icon: React.ElementType; badge?: () => number }[] = [
  { id: 'overview',   label: 'Overview',      icon: LayoutDashboard },
  { id: 'orders',     label: 'Orders',        icon: ShoppingCart },
  { id: 'products',   label: 'Products',      icon: Package },
  { id: 'inventory',  label: 'Inventory',     icon: Warehouse },
  { id: 'coupons',    label: 'Coupons',       icon: Tag },
  { id: 'flipkart',   label: 'Flipkart Sync', icon: Globe },
];

const ORDER_STATUSES: Order['orderStatus'][] = [
  'CONFIRMED','PROCESSING','SHIPPED','OUT_FOR_DELIVERY','DELIVERED','CANCELLED',
];
const STATUS_COLOR: Record<string, string> = {
  DELIVERED:        'text-emerald-400 bg-emerald-900/30 border-emerald-700/40',
  SHIPPED:          'text-blue-400 bg-blue-900/30 border-blue-700/40',
  OUT_FOR_DELIVERY: 'text-blue-400 bg-blue-900/30 border-blue-700/40',
  CONFIRMED:        'text-amber-400 bg-amber-900/30 border-amber-700/40',
  PROCESSING:       'text-amber-400 bg-amber-900/30 border-amber-700/40',
  CANCELLED:        'text-rose-400 bg-rose-900/30 border-rose-700/40',
};

// â”€â”€â”€ Flipkart categories â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const FK_CATS = [
  { id: 'clo/ash', label: 'Topwear (All)' },
  { id: 'clo/cfv', label: 'Kurtas & Ethnic Sets' },
  { id: 'clo/8on', label: 'Sarees' },
  { id: 'clo/qvw', label: 'Winter Wear' },
  { id: 'clo/vua', label: 'Bottomwear' },
  { id: 'clo/odx', label: 'Dresses & Gowns' },
];

// =============================================================================
export function AdminDashboard() {
  const { products, orders, coupons, authUser, logout, authToken, addProduct, updateOrderStatus, updateVariantStock, updateProductPricing } = useFashionKart();
  const navigate = useNavigate();

  const [tab, setTab]           = useState<Tab>('overview');
  const [sidebarOpen, setSidebar] = useState(false);

  // Orders tab state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [orderPage, setOrderPage]     = useState(1);

  // Products tab state
  const [productSearch, setProductSearch] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [editPricing, setEditPricing] = useState({ basePrice: 0, discountPercent: 0 });
  const [productPage, setProductPage] = useState(1);

  // Flipkart sync state
  const [fkCat, setFkCat]       = useState('clo/ash');
  const [fkPage, setFkPage]     = useState(1);
  const [fkMax, setFkMax]       = useState(15);
  const [fkSyncing, setFkSyncing]     = useState(false);
  const [fkAllLoading, setFkAllLoading] = useState(false);
  const [fkResult, setFkResult] = useState<any>(null);
  const [fkError, setFkError]   = useState<string | null>(null);

  // ML events
  const [events, setEvents]     = useState<any[]>([]);
  useEffect(() => {
    if (!authToken) return;
    fetch('/api/events', { headers: { Authorization: `Bearer ${authToken}` } })
      .then(r => r.json()).then(d => { if (d.success) setEvents(d.events); }).catch(() => {});
  }, [authToken, tab]);

  // â”€â”€ Computed KPIs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const revenue       = orders.filter(o => o.paymentStatus === 'PAID').reduce((s, o) => s + o.totalAmount, 0);
  const pendingCount  = orders.filter(o => ['CONFIRMED','PROCESSING'].includes(o.orderStatus)).length;
  const lowStockCount = products.flatMap(p => p.variants).filter(v => v.stockQuantity <= 5).length;

  // â”€â”€ Orders â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const PER_O = 15;
  const filteredOrders = orders.filter(o => {
    const q = orderSearch.toLowerCase();
    const mQ = !q || o.orderNumber.toLowerCase().includes(q) || o.shippingAddress.recipientName.toLowerCase().includes(q);
    const mF = orderFilter === 'ALL' || o.orderStatus === orderFilter;
    return mQ && mF;
  });
  const pagedOrders = filteredOrders.slice((orderPage - 1) * PER_O, orderPage * PER_O);
  const orderTotalPages = Math.ceil(filteredOrders.length / PER_O);

  // â”€â”€ Products â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const PER_P = 20;
  const filteredProducts = products.filter(p => {
    const q = productSearch.toLowerCase();
    return !q || p.title.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
  });
  const pagedProducts = filteredProducts.slice((productPage - 1) * PER_P, productPage * PER_P);
  const productTotalPages = Math.ceil(filteredProducts.length / PER_P);

  // â”€â”€ Flipkart sync â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const doFkSync = async () => {
    setFkSyncing(true); setFkResult(null); setFkError(null);
    try {
      const r = await fetch('/api/flipkart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ categoryId: fkCat, page: fkPage, maxProducts: fkMax }),
      });
      const d = await r.json();
      d.success ? setFkResult(d) : setFkError(d.error);
    } catch (e) { setFkError(e instanceof Error ? e.message : 'Network error'); }
    finally { setFkSyncing(false); }
  };

  const doFkSyncAll = async () => {
    setFkAllLoading(true); setFkResult(null); setFkError(null);
    try {
      const r = await fetch('/api/flipkart/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ maxPerCategory: 10 }),
      });
      const d = await r.json();
      d.success ? setFkResult(d) : setFkError(d.error);
    } catch (e) { setFkError(e instanceof Error ? e.message : 'Network error'); }
    finally { setFkAllLoading(false); }
  };

  const doFkClearCache = async () => {
    await fetch('/api/flipkart/cache', { method: 'DELETE', headers: { Authorization: `Bearer ${authToken}` } });
    setFkResult({ message: 'Cache cleared. Next sync will fetch fresh data.' });
  };

  // â”€â”€ Sidebar nav item â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const NavItem = ({ item }: { item: typeof TABS[number] }) => {
    const Icon = item.icon;
    const active = tab === item.id;
    const badge = item.id === 'orders' ? pendingCount : item.id === 'inventory' ? lowStockCount : 0;
    return (
      <button
        onClick={() => { setTab(item.id); setSidebar(false); }}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
          active ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' : 'text-slate-400 hover:text-white hover:bg-slate-800'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="flex-1 text-left">{item.label}</span>
        {badge > 0 && (
          <span className={`text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center ${item.id === 'inventory' ? 'bg-rose-500' : 'bg-amber-500'} text-white`}>
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 flex font-sans">
      {/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Sidebar */}
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 shrink-0 bg-slate-900 border-r border-slate-800/80">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-5 border-b border-slate-800">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center font-extrabold text-white text-sm shadow-md">FK</div>
          <div>
            <p className="font-extrabold text-white text-sm leading-tight">FashionKart</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Admin Console</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {TABS.map(t => <NavItem key={t.id} item={t} />)}
        </nav>

        {/* Bottom links */}
        <div className="px-2 pb-4 pt-3 border-t border-slate-800 space-y-0.5">
          <Link
            to="/"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Visit Storefront</span>
          </Link>
          <button
            onClick={() => { logout(); navigate('/'); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-900/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-60 bg-slate-900 border-r border-slate-800 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center font-extrabold text-white text-sm">FK</div>
                <p className="font-extrabold text-white text-sm">Admin</p>
              </div>
              <button onClick={() => setSidebar(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 px-2 py-4 space-y-0.5">
              {TABS.map(t => <NavItem key={t.id} item={t} />)}
            </nav>
            <div className="px-2 pb-4 pt-3 border-t border-slate-800 space-y-0.5">
              <Link to="/" onClick={() => setSidebar(false)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors block">
                <ShieldCheck className="w-4 h-4 shrink-0 inline mr-0" /> Visit Storefront
              </Link>
              <button onClick={() => { logout(); navigate('/'); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-900/20 transition-colors cursor-pointer">
                <LogOut className="w-4 h-4 shrink-0" /> Sign Out
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebar(false)} />
        </div>
      )}

      {/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-slate-900 border-b border-slate-800/80 flex items-center justify-between px-4 sm:px-6 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebar(true)} className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"><Menu className="w-5 h-5" /></button>
            <h1 className="font-extrabold text-white capitalize">{TABS.find(t => t.id === tab)?.label ?? 'Dashboard'}</h1>
          </div>
          <div className="flex items-center gap-3">
            {pendingCount > 0 && (
              <div className="relative">
                <Bell className="w-5 h-5 text-slate-400" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full text-white text-[9px] font-extrabold flex items-center justify-center">{pendingCount}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white font-extrabold text-xs">
                {authUser?.name.slice(0, 2).toUpperCase() ?? 'AD'}
              </div>
              <span className="hidden sm:block text-sm font-bold text-slate-300">{authUser?.name}</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• TAB: OVERVIEW â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {tab === 'overview' && (
            <div className="space-y-6 max-w-screen-xl">
              {/* KPI cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: 'Gross Revenue',  value: `â‚¹${revenue.toLocaleString('en-IN')}`, sub: 'Paid orders only', icon: DollarSign, color: 'bg-emerald-900/40 text-emerald-400' },
                  { label: 'Total Orders',   value: orders.length,                          sub: 'All time',         icon: ShoppingCart, color: 'bg-blue-900/40 text-blue-400' },
                  { label: 'Pending',        value: pendingCount,                           sub: 'Awaiting dispatch',icon: Clock,        color: 'bg-amber-900/40 text-amber-400' },
                  { label: 'Products',       value: products.length,                        sub: `${lowStockCount} low stock`, icon: Package, color: 'bg-violet-900/40 text-violet-400' },
                ].map(({ label, value, sub, icon: Icon, color }) => (
                  <div key={label} className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 hover:border-slate-600 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">{label}</span>
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-4 h-4" /></div>
                    </div>
                    <p className="text-2xl font-extrabold text-white tabular-nums">{value}</p>
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><ArrowUpRight className="w-3 h-3 text-emerald-400" />{sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Recent Orders */}
                <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
                    <h3 className="font-extrabold text-white text-sm flex items-center gap-2"><ShoppingCart className="w-4 h-4 text-blue-400" /> Recent Orders</h3>
                    <button onClick={() => setTab('orders')} className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer">View All <ArrowRight className="w-3 h-3" /></button>
                  </div>
                  <div className="divide-y divide-slate-700/50">
                    {orders.length === 0
                      ? <p className="text-slate-500 text-sm text-center py-8">No orders yet</p>
                      : [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6).map(o => (
                        <div key={o.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-800/40 transition-colors">
                          <div>
                            <p className="font-mono font-extrabold text-white text-xs">{o.orderNumber}</p>
                            <p className="text-xs text-slate-400">{o.shippingAddress.recipientName} Â· {o.shippingAddress.city}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-extrabold text-white text-sm tabular-nums">â‚¹{o.totalAmount.toLocaleString('en-IN')}</p>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_COLOR[o.orderStatus] || 'text-slate-400 bg-slate-800 border-slate-700'}`}>{o.orderStatus}</span>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                </div>

                {/* Low Stock */}
                <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
                    <h3 className="font-extrabold text-white text-sm flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-rose-400" /> Low Stock Alerts</h3>
                    <button onClick={() => setTab('inventory')} className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer">Manage <ArrowRight className="w-3 h-3" /></button>
                  </div>
                  <div className="divide-y divide-slate-700/50">
                    {products.filter(p => p.variants.some(v => v.stockQuantity <= 5)).length === 0
                      ? <p className="text-slate-500 text-sm text-center py-8 flex items-center justify-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> All stock healthy</p>
                      : products.filter(p => p.variants.some(v => v.stockQuantity <= 5)).slice(0, 6).map(p => {
                          const low = p.variants.filter(v => v.stockQuantity <= 5);
                          return (
                            <div key={p.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-800/40">
                              <img src={p.images[0]} alt={p.title} referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover bg-slate-700 shrink-0" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-white truncate">{p.title}</p>
                                <p className="text-xs text-slate-400">{p.brand}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-xs font-extrabold text-rose-400">{low.length} size{low.length > 1 ? 's' : ''} low</p>
                                <p className="text-[10px] text-slate-500">{low.map(v => v.size).join(', ')}</p>
                              </div>
                            </div>
                          );
                        })
                    }
                  </div>
                </div>
              </div>

              {/* Revenue by category */}
              {(() => {
                const catRev: Record<string, number> = {};
                orders.filter(o => o.paymentStatus === 'PAID').forEach(o => o.items.forEach(i => {
                  const p = products.find(pp => pp.id === i.productId);
                  const cat = p?.category || 'Other';
                  catRev[cat] = (catRev[cat] || 0) + i.totalPrice;
                }));
                const cats = Object.entries(catRev).sort((a, b) => b[1] - a[1]);
                const max = Math.max(...Object.values(catRev), 1);
                return cats.length > 0 ? (
                  <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
                    <h3 className="font-extrabold text-white text-sm mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-violet-400" /> Revenue by Category</h3>
                    <div className="space-y-3">
                      {cats.map(([cat, rev]) => (
                        <div key={cat}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-slate-300 font-semibold">{cat}</span>
                            <span className="text-white font-extrabold tabular-nums">â‚¹{rev.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="bg-slate-900 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${(rev / max) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null;
              })()}
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• TAB: ORDERS â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {tab === 'orders' && (
            <div className="space-y-4 max-w-screen-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-extrabold text-white text-lg">Order Management <span className="text-slate-400 font-bold text-base">({orders.length})</span></h2>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input value={orderSearch} onChange={e => { setOrderSearch(e.target.value); setOrderPage(1); }} placeholder="Order # or customerâ€¦" className="pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-48" />
                  </div>
                  <select value={orderFilter} onChange={e => { setOrderFilter(e.target.value); setOrderPage(1); }} className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer">
                    <option value="ALL">All Statuses</option>
                    {ORDER_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>

              <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-slate-300">
                    <thead className="bg-slate-900/70 text-slate-400 text-xs font-bold uppercase tracking-widest border-b border-slate-700">
                      <tr>
                        <th className="px-5 py-3.5 text-left">Order</th>
                        <th className="px-5 py-3.5 text-left">Customer</th>
                        <th className="px-5 py-3.5 text-left hidden md:table-cell">Items</th>
                        <th className="px-5 py-3.5 text-left">Amount</th>
                        <th className="px-5 py-3.5 text-left">Payment</th>
                        <th className="px-5 py-3.5 text-left">Status</th>
                        <th className="px-5 py-3.5 text-right">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {pagedOrders.length === 0
                        ? <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No orders match</td></tr>
                        : pagedOrders.map(o => (
                          <tr key={o.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="px-5 py-3">
                              <p className="font-mono font-extrabold text-white text-xs">{o.orderNumber}</p>
                              <p className="text-xs text-slate-500 mt-0.5">{new Date(o.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                            </td>
                            <td className="px-5 py-3">
                              <p className="font-semibold text-slate-200 text-sm">{o.shippingAddress.recipientName}</p>
                              <p className="text-xs text-slate-500">{o.shippingAddress.city}</p>
                            </td>
                            <td className="px-5 py-3 hidden md:table-cell text-xs text-slate-400 max-w-[160px] truncate">
                              {o.items.map(i => `${i.productTitle} (${i.size})`).join(', ')}
                            </td>
                            <td className="px-5 py-3">
                              <p className="font-extrabold text-white tabular-nums">â‚¹{o.totalAmount.toLocaleString('en-IN')}</p>
                              <p className="text-xs text-slate-500">{o.paymentMethod.replace('RAZORPAY_', '')}</p>
                            </td>
                            <td className="px-5 py-3">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${o.paymentStatus === 'PAID' ? 'text-emerald-400 bg-emerald-900/30 border-emerald-700/40' : 'text-amber-400 bg-amber-900/30 border-amber-700/40'}`}>
                                {o.paymentStatus}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${STATUS_COLOR[o.orderStatus] || 'text-slate-400 bg-slate-800 border-slate-700'}`}>
                                {o.orderStatus.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <select
                                value={o.orderStatus}
                                onChange={e => updateOrderStatus(o.id, e.target.value as Order['orderStatus'])}
                                className="text-xs bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
                              >
                                {ORDER_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                              </select>
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
                {orderTotalPages > 1 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-slate-700 text-sm">
                    <span className="text-slate-400">{filteredOrders.length} orders Â· page {orderPage}/{orderTotalPages}</span>
                    <div className="flex gap-2">
                      <button disabled={orderPage === 1} onClick={() => setOrderPage(p => p - 1)} className="px-3 py-1.5 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-40 cursor-pointer">Prev</button>
                      <button disabled={orderPage === orderTotalPages} onClick={() => setOrderPage(p => p + 1)} className="px-3 py-1.5 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-40 cursor-pointer">Next</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• TAB: PRODUCTS â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {tab === 'products' && (
            <div className="space-y-4 max-w-screen-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-extrabold text-white text-lg">Product Catalog <span className="text-slate-400 font-bold text-base">({products.length})</span></h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input value={productSearch} onChange={e => { setProductSearch(e.target.value); setProductPage(1); }} placeholder="Search productsâ€¦" className="pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-48" />
                  </div>
                  <button onClick={() => setShowAddProduct(true)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-extrabold rounded-xl transition-colors cursor-pointer">
                    <Plus className="w-4 h-4" /> Add Product
                  </button>
                </div>
              </div>

              <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-slate-300">
                    <thead className="bg-slate-900/70 text-slate-400 text-xs font-bold uppercase tracking-widest border-b border-slate-700">
                      <tr>
                        <th className="px-5 py-3.5 text-left">Product</th>
                        <th className="px-5 py-3.5 text-left">Category</th>
                        <th className="px-5 py-3.5 text-left">MRP</th>
                        <th className="px-5 py-3.5 text-left">Selling Price</th>
                        <th className="px-5 py-3.5 text-left">Stock</th>
                        <th className="px-5 py-3.5 text-center">Rating</th>
                        <th className="px-5 py-3.5 text-right">Edit Pricing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {pagedProducts.length === 0
                        ? <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No products found</td></tr>
                        : pagedProducts.map(p => {
                            const totalStock = p.variants.reduce((s, v) => s + v.stockQuantity, 0);
                            const isLow = p.variants.some(v => v.stockQuantity <= 5);
                            const sellPrice = Math.round(p.basePrice * (1 - p.discountPercent / 100));
                            const isEd = editingProduct === p.id;
                            return (
                              <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-3">
                                    <img src={p.images[0]} alt={p.title} referrerPolicy="no-referrer" className="w-10 h-10 rounded-lg object-cover bg-slate-700 shrink-0" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
                                    <div>
                                      <p className="font-semibold text-white text-xs line-clamp-1">{p.title}</p>
                                      <p className="text-xs text-slate-400">{p.brand}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-5 py-3">
                                  <span className="text-xs bg-slate-700 px-2 py-0.5 rounded-full">{p.category}</span>
                                  <span className="text-xs text-slate-500 ml-1">{p.gender}</span>
                                </td>
                                <td className="px-5 py-3">
                                  {isEd
                                    ? <input type="number" value={editPricing.basePrice} onChange={e => setEditPricing(f => ({...f, basePrice: Number(e.target.value)}))} className="w-24 px-2 py-1 bg-slate-900 border border-slate-600 rounded text-xs text-white" />
                                    : <span className="font-bold text-white tabular-nums">â‚¹{p.basePrice.toLocaleString('en-IN')}</span>
                                  }
                                </td>
                                <td className="px-5 py-3">
                                  {isEd
                                    ? <div className="flex items-center gap-1"><input type="number" min={0} max={90} value={editPricing.discountPercent} onChange={e => setEditPricing(f => ({...f, discountPercent: Number(e.target.value)}))} className="w-16 px-2 py-1 bg-slate-900 border border-slate-600 rounded text-xs text-white" /><span className="text-xs text-slate-400">%</span></div>
                                    : <span className="font-extrabold text-emerald-400 tabular-nums">â‚¹{sellPrice.toLocaleString('en-IN')} <span className="text-slate-500 font-normal">({p.discountPercent}% off)</span></span>
                                  }
                                </td>
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-1.5">
                                    {isLow && <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                                    <span className={`font-bold text-xs ${isLow ? 'text-rose-400' : 'text-white'}`}>{totalStock} units</span>
                                  </div>
                                  <p className="text-[10px] text-slate-500">{p.variants.length} sizes</p>
                                </td>
                                <td className="px-5 py-3 text-center">
                                  <span className="text-amber-400 font-bold text-xs">â˜… {p.rating}</span>
                                  <p className="text-[10px] text-slate-500">({p.ratingCount})</p>
                                </td>
                                <td className="px-5 py-3 text-right">
                                  {isEd
                                    ? <div className="flex items-center justify-end gap-1.5">
                                        <button onClick={() => { updateProductPricing(p.id, editPricing.basePrice, editPricing.discountPercent); setEditingProduct(null); }} className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-500 cursor-pointer">Save</button>
                                        <button onClick={() => setEditingProduct(null)} className="px-3 py-1.5 bg-slate-700 text-slate-300 text-xs font-bold rounded-lg hover:bg-slate-600 cursor-pointer">Cancel</button>
                                      </div>
                                    : <button onClick={() => { setEditingProduct(p.id); setEditPricing({ basePrice: p.basePrice, discountPercent: p.discountPercent }); }} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"><Edit2 className="w-3.5 h-3.5" /></button>
                                  }
                                </td>
                              </tr>
                            );
                          })
                      }
                    </tbody>
                  </table>
                </div>
                {productTotalPages > 1 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-slate-700 text-sm">
                    <span className="text-slate-400">{filteredProducts.length} products Â· page {productPage}/{productTotalPages}</span>
                    <div className="flex gap-2">
                      <button disabled={productPage === 1} onClick={() => setProductPage(p => p - 1)} className="px-3 py-1.5 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-40 cursor-pointer">Prev</button>
                      <button disabled={productPage === productTotalPages} onClick={() => setProductPage(p => p + 1)} className="px-3 py-1.5 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-40 cursor-pointer">Next</button>
                    </div>
                  </div>
                )}
              </div>
              <AddProductModal isOpen={showAddProduct} onClose={() => setShowAddProduct(false)} onAddProduct={addProduct} />
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• TAB: INVENTORY â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {tab === 'inventory' && (
            <div className="space-y-4 max-w-screen-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-white text-lg">Inventory & Stock Control</h2>
                <span className="text-xs text-slate-400 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
                  Edit qty and press Tab/Enter to save
                </span>
              </div>

              {products.map(p => {
                const totalStock = p.variants.reduce((s, v) => s + v.stockQuantity, 0);
                const hasLow = p.variants.some(v => v.stockQuantity <= 5);
                return (
                  <div key={p.id} className={`bg-slate-800/60 border rounded-2xl p-5 ${hasLow ? 'border-rose-700/40' : 'border-slate-700/60'}`}>
                    <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-700">
                      <img src={p.images[0]} alt={p.title} referrerPolicy="no-referrer" className="w-11 h-11 rounded-xl object-cover bg-slate-700 shrink-0" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-extrabold text-blue-400 uppercase tracking-wider">{p.brand}</p>
                        <p className="font-bold text-white truncate">{p.title}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs text-slate-400">Total Stock</p>
                        <p className={`text-lg font-extrabold tabular-nums ${hasLow ? 'text-rose-400' : 'text-emerald-400'}`}>{totalStock}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2.5">
                      {p.variants.map(v => (
                        <div key={v.id} className={`rounded-xl p-2.5 border text-center ${v.stockQuantity <= 0 ? 'bg-rose-900/20 border-rose-700/40' : v.stockQuantity <= 5 ? 'bg-amber-900/20 border-amber-700/40' : 'bg-slate-900/50 border-slate-700/40'}`}>
                          <p className="text-xs font-extrabold text-white mb-1.5">{v.size}</p>
                          <input
                            type="number"
                            min={0}
                            defaultValue={v.stockQuantity}
                            onBlur={e => updateVariantStock(p.id, v.id, Number(e.target.value))}
                            className={`w-full text-center py-1 rounded-lg font-extrabold text-sm focus:outline-none border ${v.stockQuantity <= 5 ? 'bg-slate-900 text-rose-300 border-rose-700/50' : 'bg-slate-800 text-emerald-300 border-slate-600'}`}
                          />
                          <p className="text-[9px] text-slate-500 mt-1">units</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• TAB: COUPONS â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {tab === 'coupons' && (
            <div className="space-y-5 max-w-screen-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-white text-lg">Coupons & Promotions</h2>
                <span className="text-xs text-slate-400">{coupons.length} active codes</span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.map(c => {
                  const used  = orders.filter(o => o.couponCode === c.code).length;
                  const saved = orders.filter(o => o.couponCode === c.code).reduce((s, o) => s + o.discountAmount, 0);
                  return (
                    <div key={c.code} className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 hover:border-slate-600 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-mono text-xl font-extrabold text-amber-300 tracking-widest">{c.code}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider">Active</span>
                          </div>
                        </div>
                        <span className="text-xs font-bold bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">{c.discountType}</span>
                      </div>
                      <p className="text-sm text-slate-300 mb-3">{c.description}</p>
                      <div className="text-xs font-mono text-slate-400 space-y-1">
                        <div className="flex justify-between"><span>Discount</span><span className="text-white font-bold">{c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `â‚¹${c.discountValue}`}</span></div>
                        <div className="flex justify-between"><span>Min Order</span><span className="text-white">â‚¹{c.minOrderValue.toLocaleString('en-IN')}</span></div>
                        {c.maxDiscountAmount && <div className="flex justify-between"><span>Max Cap</span><span className="text-white">â‚¹{c.maxDiscountAmount.toLocaleString('en-IN')}</span></div>}
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-700 grid grid-cols-2 gap-3 text-center">
                        <div><p className="text-2xl font-extrabold text-white">{used}</p><p className="text-xs text-slate-400">Times Used</p></div>
                        <div><p className="text-2xl font-extrabold text-emerald-400 tabular-nums">â‚¹{saved.toLocaleString('en-IN')}</p><p className="text-xs text-slate-400">Total Saved</p></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-slate-800/40 border border-slate-700/40 rounded-2xl p-4 text-sm text-slate-400">
                <p className="font-bold text-slate-300 mb-1">â„¹ï¸ Adding New Coupons</p>
                <p>Coupons are server-validated. To add new codes, update <code className="text-slate-200 font-mono bg-slate-800 px-1.5 py-0.5 rounded">INITIAL_COUPONS</code> in <code className="text-slate-200 font-mono bg-slate-800 px-1.5 py-0.5 rounded">src/data/fashionData.ts</code> and restart the server.</p>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• TAB: FLIPKART SYNC â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {tab === 'flipkart' && (
            <div className="space-y-5 max-w-screen-lg">
              <div className="flex items-center gap-3">
                <Globe className="w-6 h-6 text-blue-400" />
                <div>
                  <h2 className="font-extrabold text-white text-lg">Flipkart Live Catalog Sync</h2>
                  <p className="text-sm text-slate-400">Import real Flipkart products via RapidAPI â€” {products.length} products in catalog</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {/* Single category */}
                <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
                  <h3 className="font-extrabold text-white flex items-center gap-2"><Download className="w-4 h-4 text-blue-400" /> Sync by Category</h3>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Category</label>
                    <select value={fkCat} onChange={e => setFkCat(e.target.value)} className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer">
                      {FK_CATS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Page #</label>
                      <input type="number" min={1} max={10} value={fkPage} onChange={e => setFkPage(Number(e.target.value))} className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Max Products</label>
                      <input type="number" min={1} max={40} value={fkMax} onChange={e => setFkMax(Number(e.target.value))} className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none tabular-nums" />
                    </div>
                  </div>
                  <button onClick={doFkSync} disabled={fkSyncing} className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-sm rounded-xl disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    {fkSyncing ? <><RefreshCw className="w-4 h-4 animate-spin" /> Fetching from Flipkartâ€¦</> : <><Download className="w-4 h-4" /> Sync {fkMax} Products</>}
                  </button>
                </div>

                {/* Sync all */}
                <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
                  <h3 className="font-extrabold text-white flex items-center gap-2"><Zap className="w-4 h-4 text-amber-400" /> Sync All Categories</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">Import top 10 products from all 6 categories in one click (~6 API calls).</p>
                  <div className="bg-amber-900/20 border border-amber-700/30 rounded-xl p-3 text-xs text-amber-300">
                    Free RapidAPI tier has limited monthly quota. Sync all uses ~6 calls.
                  </div>
                  <button onClick={doFkSyncAll} disabled={fkAllLoading} className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-sm rounded-xl disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    {fkAllLoading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Syncing allâ€¦</> : <><Zap className="w-4 h-4" /> Sync All 6 Categories</>}
                  </button>
                  <button onClick={doFkClearCache} className="w-full py-2.5 border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 text-sm font-semibold rounded-xl transition-colors cursor-pointer">
                    Clear API Cache
                  </button>
                </div>
              </div>

              {/* Error */}
              {fkError && (
                <div className="bg-rose-900/30 border border-rose-700/50 rounded-2xl p-4 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-rose-300 text-sm mb-1">Sync Failed</p>
                    <p className="text-xs text-rose-400 font-mono">{fkError}</p>
                    <p className="text-xs text-slate-400 mt-2">Check your <code className="text-slate-200 font-mono">RAPIDAPI_KEY</code> in <code className="text-slate-200 font-mono">.env.local</code> and verify your subscription is active.</p>
                  </div>
                </div>
              )}

              {/* Result */}
              {fkResult && (
                <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-400" /><p className="font-extrabold text-emerald-300">{fkResult.message}</p></div>
                  {fkResult.totalProductsNow && <p className="text-xs text-slate-400">Total in catalog: <strong className="text-white">{fkResult.totalProductsNow}</strong></p>}
                  {fkResult.results && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {Object.entries(fkResult.results).map(([id, r]: [string, any]) => (
                        <div key={id} className="bg-slate-800 rounded-xl p-2.5 text-xs">
                          <p className="font-bold text-slate-300 truncate">{r.label}</p>
                          {r.error ? <p className="text-rose-400 mt-0.5">{r.error}</p> : <p className="text-emerald-400 mt-0.5">+{r.imported} products</p>}
                        </div>
                      ))}
                    </div>
                  )}
                  {fkResult.imported?.length > 0 && (
                    <div className="max-h-48 overflow-y-auto space-y-1 mt-1">
                      {fkResult.imported.map((p: any) => (
                        <div key={p.id} className="flex justify-between text-xs text-slate-300 bg-slate-900/50 px-3 py-1.5 rounded-lg">
                          <span className="truncate max-w-[70%]">{p.title}</span>
                          <span className="font-mono text-emerald-400 ml-2 shrink-0">â‚¹{p.price?.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
