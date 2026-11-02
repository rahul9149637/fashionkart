import React, { useState, useEffect } from 'react';
import {
  Package,
  ShoppingCart,
  TrendingUp,
  Tag,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Search,
  Plus,
  Edit2,
  Trash2,
  Sliders,
  DollarSign,
  ArrowUpRight,
  Shield,
  Activity,
  FileText,
  Sparkles,
  Download,
  Zap,
  Globe,
  CheckCircle2,
  XCircle,
  Loader,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { getApiErrorMessage } from '../../lib/apiError';
import { Order, Product } from '../../data/fashionData';
import { AddProductModal } from './AddProductModal';

// ─── Flipkart category meta (mirrors server/services/flipkartApi.ts) ───────
const FLIPKART_CATS = [
  { id: 'clo',    label: 'Clothing & Accessories' },
  { id: 'mcloth', label: "Men's Clothing"          },
  { id: 'wcloth', label: "Women's Clothing"        },
  { id: 'sport',  label: 'Sportswear'              },
  { id: 'shoe',   label: 'Footwear'                },
  { id: 'ethn',   label: 'Ethnic Wear'             },
  { id: 'snkr',   label: 'Sneakers'                },
];

export const AdminDashboardView: React.FC = () => {
  const {
    products,
    orders,
    coupons,
    updateOrderStatus,
    updateVariantStock,
    updateProductPricing,
    addProduct,
    authToken,
  } = useFashionKart();

  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'coupons' | 'analytics' | 'events' | 'flipkart'>('orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [editingVariant, setEditingVariant] = useState<{ productId: string; variantId: string; stock: number } | null>(null);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [eventsList, setEventsList] = useState<any[]>([]);

  // ── Flipkart Sync State ──
  const [fkSyncCategory, setFkSyncCategory] = useState('clo');
  const [fkSyncPage, setFkSyncPage] = useState(1);
  const [fkMaxProducts, setFkMaxProducts] = useState(15);
  const [fkSyncing, setFkSyncing] = useState(false);
  const [fkSyncAllLoading, setFkSyncAllLoading] = useState(false);
  const [fkResult, setFkResult] = useState<any | null>(null);
  const [fkError, setFkError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/events', { headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} })
      .then(r => r.json())
      .then(d => { if (d.success) setEventsList(d.events); })
      .catch(() => {});
  }, [activeTab, authToken]);

  // ── Flipkart sync handlers ──
  const handleFlipkartSync = async () => {
    setFkSyncing(true);
    setFkResult(null);
    setFkError(null);
    try {
      const res = await fetch('/api/flipkart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ categoryId: fkSyncCategory, page: fkSyncPage, maxProducts: fkMaxProducts }),
      });
      const data = await res.json();
      if (data.success) {
        setFkResult(data);
        // Refresh products in context
        fetch('/api/products?limit=200')
          .then(r => r.json())
          .then(d => { if (d.success) window.location.reload(); })
          .catch(() => {});
      } else {
        setFkError(getApiErrorMessage(data, 'Sync failed'));
      }
    } catch (err) {
      setFkError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setFkSyncing(false);
    }
  };

  const handleFlipkartSyncAll = async () => {
    setFkSyncAllLoading(true);
    setFkResult(null);
    setFkError(null);
    try {
      const res = await fetch('/api/flipkart/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ maxPerCategory: 10 }),
      });
      const data = await res.json();
      if (data.success) {
        setFkResult(data);
        setTimeout(() => window.location.reload(), 1500);
      } else {
        setFkError(getApiErrorMessage(data, 'Sync-all failed'));
      }
    } catch (err) {
      setFkError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setFkSyncAllLoading(false);
    }
  };

  const handleClearCache = async () => {
    await fetch('/api/flipkart/cache', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    setFkResult({ message: 'Cache cleared successfully.' });
  };

  // Statistics Calculations
  const totalRevenue = orders.reduce((sum, o) => sum + (o.paymentStatus === 'PAID' ? o.totalAmount : 0), 0);
  const totalOrdersCount = orders.length;
  const pendingFulfillmentCount = orders.filter((o) => ['CONFIRMED', 'PROCESSING'].includes(o.orderStatus)).length;
  const lowStockVariantsCount = products.flatMap((p) => p.variants).filter((v) => v.stockQuantity <= 10).length;

  const filteredOrders = orders.filter((o) => {
    if (!orderSearch.trim()) return true;
    const q = orderSearch.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.shippingAddress.recipientName.toLowerCase().includes(q) ||
      o.shippingAddress.city.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Admin Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-2xl tracking-tight text-white">FashionKart</span>
              <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded tracking-wider">
                ADMIN CONSOLE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Live fulfillment, SKU inventory levels, and Razorpay transaction dashboard
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              Logged in as <b className="text-slate-200">System Admin</b> (Role: ADMIN)
            </span>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" title="Warehouse Engine Active" />
          </div>
        </div>

        {/* High-Level KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Gross GMV</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-white tabular-nums">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
            <span className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-semibold">
              <ArrowUpRight className="w-3 h-3" /> Razorpay Verified
            </span>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Orders</span>
              <ShoppingCart className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-extrabold text-white tabular-nums">
              {totalOrdersCount}
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Lifetime customer orders</span>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">To Dispatch</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-extrabold text-amber-400 tabular-nums">
              {pendingFulfillmentCount}
            </div>
            <span className="text-[11px] text-amber-300 mt-1 block">Awaiting Courier Handover</span>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Low Stock SKUs</span>
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-extrabold text-rose-400 tabular-nums">
              {lowStockVariantsCount}
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Variants under 10 units</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-slate-800 pb-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'orders', label: 'Order Fulfillment & Tracking', icon: ShoppingCart },
            { id: 'inventory', label: 'Warehouse Inventory & Pricing', icon: Package },
            { id: 'coupons', label: 'Promo Coupons', icon: Tag },
            { id: 'analytics', label: 'Gateway & Security Rules', icon: Shield },
            { id: 'events', label: 'ML Events & Analytics', icon: Activity },
            { id: 'flipkart', label: '🛒 Flipkart Live Sync', icon: Globe },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Orders Fulfillment */}
        {activeTab === 'orders' && (
          <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl overflow-hidden shadow-lg">
            <div className="p-4 border-b border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <h3 className="font-bold text-sm text-white">Live Customer Orders Table</h3>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order # or Customer..."
                  className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="p-3.5">Order ID & Date</th>
                    <th className="p-3.5">Customer & City</th>
                    <th className="p-3.5">Items</th>
                    <th className="p-3.5">Amount & Payment</th>
                    <th className="p-3.5">Fulfillment Status</th>
                    <th className="p-3.5 text-right">Update Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-white block">
                          {ord.orderNumber}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(ord.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-200 block">
                          {ord.shippingAddress.recipientName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {ord.shippingAddress.city} - {ord.shippingAddress.postalCode}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="text-[11px] text-slate-300 font-medium max-w-[200px] truncate">
                          {ord.items.map((i) => `${i.productTitle} (${i.size}) × ${i.quantity}`).join(', ')}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-extrabold text-white block tabular-nums">
                          ₹{ord.totalAmount.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-semibold uppercase">
                          {ord.paymentStatus} ({ord.paymentMethod})
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          ord.orderStatus === 'DELIVERED'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : ord.orderStatus === 'SHIPPED'
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : ord.orderStatus === 'CANCELLED'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <select
                          value={ord.orderStatus}
                          onChange={(e) => updateOrderStatus(ord.id, e.target.value as any)}
                          className="text-xs bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1 focus:outline-hidden font-semibold cursor-pointer"
                        >
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="PROCESSING">PROCESSING</option>
                          <option value="SHIPPED">SHIPPED</option>
                          <option value="OUT_FOR_DELIVERY">OUT FOR DELIVERY</option>
                          <option value="DELIVERED">DELIVERED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Inventory & Stock Editor */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-3">
                <div>
                  <h3 className="font-bold text-sm text-white">Real-Time SKU Variant Stock Levels</h3>
                  <p className="text-xs text-slate-400">
                    Update warehouse inventory quantities. Any customer checkout decrements these stocks in real-time.
                  </p>
                </div>
                <button
                  onClick={() => setIsAddProductOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" /> Add New Product
                </button>
              </div>

              <div className="space-y-4">
                {products.map((prod) => (
                  <div key={prod.id} className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3 pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.images[0]}
                          alt={prod.title}
                          className="w-10 h-10 rounded object-cover border border-slate-700"
                        />
                        <div>
                          <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">{prod.brand}</span>
                          <h4 className="text-xs font-bold text-white">{prod.title}</h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-400">Base Price:</span>
                        <input
                          type="number"
                          defaultValue={prod.basePrice}
                          onBlur={(e) => updateProductPricing(prod.id, Number(e.target.value), prod.discountPercent)}
                          className="w-20 px-2 py-1 bg-slate-800 border border-slate-700 rounded text-right font-mono"
                        />
                        <span className="text-slate-400 ml-2">Discount %:</span>
                        <input
                          type="number"
                          defaultValue={prod.discountPercent}
                          onBlur={(e) => updateProductPricing(prod.id, prod.basePrice, Number(e.target.value))}
                          className="w-16 px-2 py-1 bg-slate-800 border border-slate-700 rounded text-right font-mono"
                        />
                      </div>
                    </div>

                    {/* Variants stock grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {prod.variants.map((v) => (
                        <div key={v.id} className="p-2.5 bg-slate-800/80 rounded-lg border border-slate-700/60 text-xs">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-white">{v.size}</span>
                            <span className="text-[10px] font-mono text-slate-400">{v.sku}</span>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-[10px] text-slate-400">Stock Qty:</span>
                            <input
                              type="number"
                              min={0}
                              defaultValue={v.stockQuantity}
                              onBlur={(e) => updateVariantStock(prod.id, v.id, Number(e.target.value))}
                              className={`w-14 text-center py-0.5 rounded font-bold font-mono ${
                                v.stockQuantity <= 5
                                  ? 'bg-rose-900/60 text-rose-300 border border-rose-700'
                                  : 'bg-slate-900 text-emerald-400 border border-slate-700'
                              }`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Coupons Manager */}
        {activeTab === 'coupons' && (
          <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm text-white">Active Promotional Coupon Codes</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {coupons.map((c) => (
                <div key={c.code} className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-mono text-base font-extrabold text-amber-400 tracking-wider">
                      {c.code}
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded">
                      ACTIVE
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-medium mb-3">{c.description}</p>
                  <div className="text-[11px] text-slate-400 space-y-1 font-mono">
                    <div>Type: {c.discountType}</div>
                    <div>Min Order Value: ₹{c.minOrderValue}</div>
                    {c.maxDiscountAmount && <div>Max Cap: ₹{c.maxDiscountAmount}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Security & Gateway Architecture */}
        {activeTab === 'analytics' && (
          <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-sm text-white">Security & Gateway Invariants</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-emerald-400">1. Server-Side Price Authority</h4>
                <p className="text-slate-400 leading-relaxed">
                  Prices, discounts, coupons, and delivery charges are calculated on the backend from product records. The mobile client never sends the final amount, preventing price manipulation.
                </p>
              </div>

              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-blue-400">2. Razorpay Signature Verification</h4>
                <p className="text-slate-400 leading-relaxed">
                  Every transaction verifies the cryptographic HMAC-SHA256 signature generated with the merchant secret key. Orders are only transitioned to PAID once verified.
                </p>
              </div>

              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-amber-400">3. Stock Decrement Atomicity</h4>
                <p className="text-slate-400 leading-relaxed">
                  Inventory changes occur within a database transaction block. Concurrent orders for the same SKU cannot over-allocate beyond real warehouse physical stock.
                </p>
              </div>

              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-purple-400">4. Idempotent Webhook Handling</h4>
                <p className="text-slate-400 leading-relaxed">
                  Razorpay webhook deliveries for <code className="text-purple-300">payment.captured</code> and <code className="text-purple-300">order.paid</code> check existing order state to prevent double fulfillment.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: ML Events Stream (Fuel for Recommendation & Size Models) */}
        {activeTab === 'events' && (
          <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl overflow-hidden shadow-lg">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" /> Real-Time Customer Event Stream
                </h3>
                <p className="text-xs text-slate-400">
                  Logs every user interaction (Views, Cart Adds, Searches, AI Chats, Orders). Used to train Recommenders & Size Models.
                </p>
              </div>
              <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-full font-bold">
                {eventsList.length} Events Captured
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-700">
                  <tr>
                    <th className="p-3.5">Event ID</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">User</th>
                    <th className="p-3.5">Payload Details</th>
                    <th className="p-3.5 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                  {eventsList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500 font-sans">
                        No events logged yet. Browse products or ask the AI Stylist to generate real-time events!
                      </td>
                    </tr>
                  ) : (
                    eventsList.map((evt) => (
                      <tr key={evt.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-3.5 text-slate-400">{evt.id}</td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            evt.eventType === 'ORDER_PLACED'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : evt.eventType === 'AI_CHAT'
                              ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                              : evt.eventType === 'ADD_TO_CART'
                              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              : 'bg-slate-700/50 text-slate-300'
                          }`}>
                            {evt.eventType}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-300">{evt.userId?.slice(0, 20) || 'anonymous'}</td>
                        <td className="p-3.5 text-slate-300 max-w-xs truncate">
                          {JSON.stringify(evt.payload)}
                        </td>
                        <td className="p-3.5 text-right text-slate-400 font-sans">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

        {/* ── Tab 6: Flipkart Live Sync ── */}
        {activeTab === 'flipkart' && (
          <div className="space-y-5">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-800 to-indigo-900/60 border border-indigo-700/40 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-extrabold text-white text-base">Flipkart Live Catalog Sync</h3>
                  <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Real-Time API
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Import live Flipkart products directly into your FashionKart catalog.
                  Powered by RapidAPI Real-Time Flipkart Data v2.
                </p>
              </div>
              <div className="text-right text-xs text-slate-400 shrink-0">
                <div className="font-bold text-white text-lg">{products.length}</div>
                <div>Products in catalog</div>
              </div>
            </div>

            {/* Sync Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Single Category Sync */}
              <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-5 space-y-4">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-400" />
                  Sync by Category
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Category</label>
                    <select
                      value={fkSyncCategory}
                      onChange={e => setFkSyncCategory(e.target.value)}
                      className="w-full text-xs bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      {FLIPKART_CATS.map(c => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Page #</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={fkSyncPage}
                        onChange={e => setFkSyncPage(Number(e.target.value))}
                        className="w-full text-xs bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 focus:outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Max Products</label>
                      <input
                        type="number"
                        min={1}
                        max={40}
                        value={fkMaxProducts}
                        onChange={e => setFkMaxProducts(Number(e.target.value))}
                        className="w-full text-xs bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleFlipkartSync}
                    disabled={fkSyncing}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer transition-all"
                  >
                    {fkSyncing ? (
                      <><RefreshCw className="w-4 h-4 animate-spin" /> Fetching from Flipkart...</>
                    ) : (
                      <><Download className="w-4 h-4" /> Sync {fkMaxProducts} Products</>
                    )}
                  </button>
                </div>
              </div>

              {/* Sync All Categories */}
              <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-5 space-y-4">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Sync All Categories
                </h4>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Import top 10 products from every category (Clothing, Men, Women,
                  Footwear, Ethnic Wear, Sneakers, Sportswear) in a single operation.
                  Uses ~7 API calls.
                </p>

                <div className="p-3 bg-amber-900/20 border border-amber-700/30 rounded-lg text-xs text-amber-300">
                  <strong>Note:</strong> Free RapidAPI tier has limited monthly requests.
                  Sync all will use ~7 calls. Check your quota before running.
                </div>

                <button
                  onClick={handleFlipkartSyncAll}
                  disabled={fkSyncAllLoading}
                  className="w-full py-3 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer transition-all"
                >
                  {fkSyncAllLoading ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Syncing All Categories...</>
                  ) : (
                    <><Zap className="w-4 h-4" /> Sync All 7 Categories</>
                  )}
                </button>

                <button
                  onClick={handleClearCache}
                  className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                >
                  Clear API Cache (Force Fresh Fetch)
                </button>
              </div>
            </div>

            {/* Result Panel */}
            {fkError && (
              <div className="bg-rose-900/30 border border-rose-700/50 rounded-xl p-4 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-rose-300">Sync Failed</p>
                  <p className="text-xs text-rose-400 mt-1 font-mono">{fkError}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    Common fixes: Check your <code className="text-slate-300">RAPIDAPI_KEY</code> in{' '}
                    <code className="text-slate-300">.env.local</code>, verify your RapidAPI subscription
                    is active, and make sure you haven't exceeded monthly quota.
                  </p>
                </div>
              </div>
            )}

            {fkResult && (
              <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <p className="text-sm font-bold text-emerald-300">Sync Successful!</p>
                </div>
                <p className="text-xs text-emerald-200">{fkResult.message}</p>
                {fkResult.totalProductsNow && (
                  <p className="text-xs text-slate-400">
                    Total products in catalog now: <strong className="text-white">{fkResult.totalProductsNow}</strong>
                  </p>
                )}

                {/* Per-category breakdown for sync-all */}
                {fkResult.results && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                    {Object.entries(fkResult.results).map(([id, r]: [string, any]) => (
                      <div key={id} className="bg-slate-800 rounded-lg p-2 text-xs">
                        <div className="font-bold text-slate-300">{r.label}</div>
                        {r.error
                          ? <div className="text-rose-400 mt-0.5">{r.error}</div>
                          : <div className="text-emerald-400 mt-0.5">+{r.imported} products</div>
                        }
                      </div>
                    ))}
                  </div>
                )}

                {/* Imported product list */}
                {fkResult.imported?.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
                    {fkResult.imported.map((p: any) => (
                      <div key={p.id} className="flex justify-between text-xs text-slate-300 bg-slate-900/50 px-3 py-1.5 rounded">
                        <span className="truncate max-w-[70%]">{p.title}</span>
                        <span className="font-mono text-emerald-400 shrink-0 ml-2">₹{p.price}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* How it works */}
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 text-xs text-slate-400 space-y-2">
              <p className="font-bold text-slate-300 text-sm">How It Works</p>
              <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                <li>Select a Flipkart category and click <strong className="text-slate-200">Sync Products</strong></li>
                <li>The server calls the Real-Time Flipkart Data API via RapidAPI</li>
                <li>Products are normalized to FashionKart's schema (title, price, images, sizes, specs)</li>
                <li>New products are saved to SQLite — duplicates are skipped automatically</li>
                <li>The product catalog refreshes immediately in the storefront</li>
                <li>API responses are cached for 30 minutes to conserve your quota</li>
              </ol>
            </div>
          </div>
        )}

      {/* Add Product Modal */}
      <AddProductModal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        onAddProduct={addProduct}
      />
    </div>
  );
};
