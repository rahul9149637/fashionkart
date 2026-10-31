import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User, Package, MapPin, CreditCard, Plus, CheckCircle2,
  ChevronDown, ChevronUp, ShieldCheck, LogOut, ShoppingBag,
  LocateFixed, Loader2, AlertCircle,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Order, Address } from '../../data/fashionData';

const STATUS_COLOR: Record<string, string> = {
  DELIVERED:        'text-emerald-700 bg-emerald-50 border-emerald-200',
  SHIPPED:          'text-blue-700 bg-blue-50 border-blue-200',
  OUT_FOR_DELIVERY: 'text-blue-700 bg-blue-50 border-blue-200',
  CONFIRMED:        'text-amber-700 bg-amber-50 border-amber-200',
  PROCESSING:       'text-amber-700 bg-amber-50 border-amber-200',
  CANCELLED:        'text-rose-700 bg-rose-50 border-rose-200',
};

export function AccountPage() {
  const { orders, addresses, selectedAddressId, selectAddress, addAddress, cancelOrder, requestReturn, authUser, login, register, logout } = useFashionKart();

  const [section, setSection]   = useState<'orders' | 'addresses' | 'payment'>('orders');
  const [expandedId, setExpanded] = useState<string | null>(orders[0]?.id ?? null);
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authFields, setAuthFields] = useState({ identity: '', password: '', name: '', phone: '', email: '' });
  const [authMsg, setAuthMsg] = useState('');

  // Address form state
  const [addrForm, setAddrForm] = useState({ recipientName:'', phoneNumber:'+91 ', streetAddress:'', city:'', state:'Karnataka', postalCode:'', type:'Home' as 'Home'|'Work' });

  // â”€â”€ Geolocation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError,   setGeoError]   = useState<string | null>(null);
  const [geoSuccess, setGeoSuccess] = useState(false);

  const fetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    setGeoSuccess(false);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // OpenStreetMap Nominatim â€” free, no key required
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data = await res.json();
          const a = data.address || {};

          // Extract fields â€” Nominatim returns different keys based on location type
          const streetNumber = a.house_number || '';
          const road         = a.road || a.pedestrian || a.footway || a.street || '';
          const suburb       = a.suburb || a.neighbourhood || a.quarter || '';
          const streetAddress = [streetNumber, road, suburb].filter(Boolean).join(', ');

          const city      = a.city || a.town || a.village || a.county || '';
          const state     = a.state || '';
          const postalCode = a.postcode || '';

          setAddrForm(f => ({
            ...f,
            streetAddress: streetAddress || f.streetAddress,
            city:          city          || f.city,
            state:         state         || f.state,
            postalCode:    postalCode    || f.postalCode,
          }));
          setGeoSuccess(true);
          // Auto-clear success after 3s
          setTimeout(() => setGeoSuccess(false), 3000);
        } catch {
          setGeoError('Could not fetch address from coordinates. Fill in manually.');
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setGeoError('Location permission denied. Please allow access and try again.');
            break;
          case err.POSITION_UNAVAILABLE:
            setGeoError('Location unavailable. Check your GPS or network.');
            break;
          case err.TIMEOUT:
            setGeoError('Location request timed out. Try again.');
            break;
          default:
            setGeoError('Unable to get location. Fill in manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = authMode === 'login'
      ? await login(authFields.identity, authFields.password)
      : await register({ name: authFields.name, phone: authFields.phone, email: authFields.email, password: authFields.password });
    setAuthMsg(result.message);
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    addAddress({ ...addrForm, isDefault: false });
    setShowAddAddr(false);
    setGeoError(null);
    setGeoSuccess(false);
    setAddrForm({ recipientName:'', phoneNumber:'+91 ', streetAddress:'', city:'', state:'Karnataka', postalCode:'', type:'Home' });
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid lg:grid-cols-[280px_1fr] gap-8">
        {/* â”€â”€ Sidebar â”€â”€ */}
        <aside className="space-y-4">
          {/* Profile card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg">
                {authUser ? authUser.name.slice(0, 2).toUpperCase() : '?'}
              </div>
              <div>
                <p className="font-extrabold text-slate-900">{authUser?.name || 'Guest'}</p>
                <p className="text-xs text-slate-500">{authUser?.email || 'Sign in to continue'}</p>
                {authUser && <span className="text-[10px] font-extrabold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{authUser.role}</span>}
              </div>
            </div>
            {authUser && (
              <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            )}
            {authUser?.role === 'ADMIN' && (
              <Link to="/admin" className="w-full flex items-center gap-2 px-3 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50 rounded-xl transition-colors mt-1 block">
                <ShieldCheck className="w-4 h-4" /> Admin Dashboard
              </Link>
            )}
          </div>

          {/* Nav */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {[
              { id: 'orders',    icon: Package,    label: `My Orders (${orders.length})` },
              { id: 'addresses', icon: MapPin,      label: `Addresses (${addresses.length})` },
              { id: 'payment',   icon: CreditCard,  label: 'Payment Info' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setSection(id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-sm font-bold transition-colors border-b border-slate-100 last:border-0 ${section === id ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
        </aside>

        {/* â”€â”€ Main content â”€â”€ */}
        <div>
          {/* Auth form if not logged in */}
          {!authUser && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-slate-900">{authMode === 'login' ? 'Sign In' : 'Create Account'}</h3>
                <button onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthMsg(''); }} className="text-sm font-bold text-blue-600">
                  {authMode === 'login' ? 'New here? Register' : 'Have an account? Sign in'}
                </button>
              </div>
              <form onSubmit={handleAuth} className="space-y-3">
                {authMode === 'register' && (
                  <>
                    <input value={authFields.name} onChange={e => setAuthFields(f => ({...f, name: e.target.value}))} placeholder="Full name" required className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
                    <input value={authFields.phone} onChange={e => setAuthFields(f => ({...f, phone: e.target.value}))} placeholder="+91 phone number" required className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
                    <input value={authFields.email} onChange={e => setAuthFields(f => ({...f, email: e.target.value}))} type="email" placeholder="Email address" required className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
                  </>
                )}
                {authMode === 'login' && (
                  <input value={authFields.identity} onChange={e => setAuthFields(f => ({...f, identity: e.target.value}))} placeholder="Email or phone" required className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
                )}
                <input value={authFields.password} onChange={e => setAuthFields(f => ({...f, password: e.target.value}))} type="password" minLength={8} placeholder="Password (8+ chars)" required className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500" />
                <button type="submit" className="w-full py-3 bg-blue-600 text-white font-extrabold text-sm rounded-xl hover:bg-blue-700 transition-colors">{authMode === 'login' ? 'Sign In' : 'Create Account'}</button>
                {authMsg && <p className="text-sm text-slate-500 text-center">{authMsg}</p>}
              </form>
            </div>
          )}

          {/* Orders */}
          {section === 'orders' && authUser && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">Order History</h2>
              {orders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="font-bold text-slate-700">No orders yet</p>
                  <p className="text-sm text-slate-400 mt-1">Your purchases will appear here</p>
                  <Link to="/products" className="mt-4 inline-block bg-blue-600 text-white text-sm font-bold px-6 py-2.5 rounded-xl hover:bg-blue-700 transition-colors">Start Shopping</Link>
                </div>
              ) : (
                orders.map(order => {
                  const isEx = expandedId === order.id;
                  return (
                    <div key={order.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                      <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50" onClick={() => setExpanded(isEx ? null : order.id)}>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-sm text-slate-900">{order.orderNumber}</span>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_COLOR[order.orderStatus] || 'text-slate-700 bg-slate-50 border-slate-200'}`}>
                              {order.orderStatus.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })} Â· {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-extrabold text-slate-900 tabular-nums">â‚¹{order.totalAmount.toLocaleString('en-IN')}</span>
                          {isEx ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </div>

                      {isEx && (
                        <div className="border-t border-slate-100 p-4 space-y-4">
                          {/* Items */}
                          <div className="space-y-3">
                            {order.items.map(item => (
                              <div key={item.id} className="flex gap-3">
                                <img src={item.image} alt={item.productTitle} referrerPolicy="no-referrer" className="w-14 h-16 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0" onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }} />
                                <div>
                                  <p className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">{item.brand}</p>
                                  <p className="text-sm font-bold text-slate-900">{item.productTitle}</p>
                                  <p className="text-xs text-slate-500 mt-0.5">Size: {item.size} Â· Qty: {item.quantity} Â· â‚¹{item.totalPrice.toLocaleString('en-IN')}</p>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Tracking */}
                          <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-xs font-extrabold text-slate-900 mb-2">Tracking: <span className="font-mono font-bold text-blue-600">{order.trackingNumber}</span></p>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className={`px-2 py-0.5 rounded-full border ${STATUS_COLOR[order.orderStatus] || ''}`}>{order.orderStatus}</span>
                              <span>Â·</span>
                              <span className={order.paymentStatus === 'PAID' ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>{order.paymentStatus}</span>
                              <span>Â·</span>
                              <span>Est. {order.estimatedDelivery}</span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            {order.orderStatus === 'CONFIRMED' && (
                              <button onClick={() => cancelOrder(order.id, 'Customer request')} className="px-4 py-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors">Cancel Order</button>
                            )}
                            {order.orderStatus === 'DELIVERED' && (
                              <button onClick={() => requestReturn(order.id, 'Size exchange')} className="px-4 py-2 text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition-colors">Request Return</button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Addresses */}
          {section === 'addresses' && authUser && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">Saved Addresses</h2>
                <button onClick={() => setShowAddAddr(true)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-extrabold rounded-xl hover:bg-blue-700 transition-colors">
                  <Plus className="w-4 h-4" /> Add Address
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {addresses.map(addr => {
                  const sel = selectedAddressId === addr.id;
                  return (
                    <div key={addr.id} onClick={() => selectAddress(addr.id)} className={`bg-white border-2 rounded-2xl p-4 cursor-pointer transition-all ${sel ? 'border-blue-600 shadow-md shadow-blue-100' : 'border-slate-200 hover:border-slate-300'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">{addr.recipientName}</span>
                          <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">{addr.type}</span>
                        </div>
                        {sel && <span className="text-[10px] font-bold text-blue-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Default</span>}
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{addr.streetAddress}, {addr.city}, {addr.state} â€” {addr.postalCode}</p>
                      <p className="text-sm font-semibold text-slate-800 mt-1">{addr.phoneNumber}</p>
                    </div>
                  );
                })}
              </div>

              {showAddAddr && (
                <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
                    {/* Modal header */}
                    <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-lg">Add New Address</h3>
                        <p className="text-xs text-slate-400 mt-0.5">Deliver to a new location</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setShowAddAddr(false); setGeoError(null); setGeoSuccess(false); }}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
                      >
                        âœ•
                      </button>
                    </div>

                    <div className="px-6 pb-6 pt-4 space-y-4">
                      {/* â”€â”€ Use Current Location button â”€â”€ */}
                      <div>
                        <button
                          type="button"
                          onClick={fetchCurrentLocation}
                          disabled={geoLoading}
                          className={`w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                            geoSuccess
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                              : geoError
                              ? 'border-rose-300 bg-rose-50 text-rose-600'
                              : 'border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                        >
                          {geoLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Detecting your locationâ€¦
                            </>
                          ) : geoSuccess ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              Location detected â€” fields filled!
                            </>
                          ) : (
                            <>
                              <LocateFixed className="w-4 h-4" />
                              Use My Current Location
                            </>
                          )}
                        </button>

                        {/* Geo error message */}
                        {geoError && (
                          <div className="mt-2 flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-rose-600 font-medium leading-relaxed">{geoError}</p>
                          </div>
                        )}

                        {/* Divider */}
                        <div className="flex items-center gap-3 mt-4">
                          <div className="flex-1 h-px bg-slate-200" />
                          <span className="text-xs text-slate-400 font-semibold">or fill in manually</span>
                          <div className="flex-1 h-px bg-slate-200" />
                        </div>
                      </div>

                      {/* â”€â”€ Address Form â”€â”€ */}
                      <form onSubmit={handleAddAddress} className="space-y-3">
                        {/* Name */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                          <input
                            required
                            value={addrForm.recipientName}
                            onChange={e => setAddrForm(f => ({...f, recipientName: e.target.value}))}
                            placeholder="Rahul Sharma"
                            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                          />
                        </div>

                        {/* Phone */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                          <input
                            required
                            value={addrForm.phoneNumber}
                            onChange={e => setAddrForm(f => ({...f, phoneNumber: e.target.value}))}
                            placeholder="+91 98765 43210"
                            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                          />
                        </div>

                        {/* Street Address â€” pre-filled by geo */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                            Street Address / Flat / Area *
                            {geoSuccess && addrForm.streetAddress && (
                              <span className="text-emerald-600 font-bold text-[10px] flex items-center gap-0.5">
                                <LocateFixed className="w-2.5 h-2.5" /> Auto-filled
                              </span>
                            )}
                          </label>
                          <input
                            required
                            value={addrForm.streetAddress}
                            onChange={e => setAddrForm(f => ({...f, streetAddress: e.target.value}))}
                            placeholder="Flat 101, Green Glen Layout, Outer Ring Road"
                            className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${geoSuccess && addrForm.streetAddress ? 'border-emerald-400 bg-emerald-50/30' : 'border-slate-300'}`}
                          />
                        </div>

                        {/* City + State */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                              City *
                              {geoSuccess && addrForm.city && <LocateFixed className="w-2.5 h-2.5 text-emerald-500" />}
                            </label>
                            <input
                              required
                              value={addrForm.city}
                              onChange={e => setAddrForm(f => ({...f, city: e.target.value}))}
                              placeholder="Bengaluru"
                              className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${geoSuccess && addrForm.city ? 'border-emerald-400 bg-emerald-50/30' : 'border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                              State *
                              {geoSuccess && addrForm.state && <LocateFixed className="w-2.5 h-2.5 text-emerald-500" />}
                            </label>
                            <input
                              required
                              value={addrForm.state}
                              onChange={e => setAddrForm(f => ({...f, state: e.target.value}))}
                              placeholder="Karnataka"
                              className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${geoSuccess && addrForm.state ? 'border-emerald-400 bg-emerald-50/30' : 'border-slate-300'}`}
                            />
                          </div>
                        </div>

                        {/* PIN + Type */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                              PIN Code *
                              {geoSuccess && addrForm.postalCode && <LocateFixed className="w-2.5 h-2.5 text-emerald-500" />}
                            </label>
                            <input
                              required
                              maxLength={6}
                              value={addrForm.postalCode}
                              onChange={e => setAddrForm(f => ({...f, postalCode: e.target.value.replace(/\D/g,'')}))}
                              placeholder="560001"
                              className={`w-full px-4 py-2.5 border rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${geoSuccess && addrForm.postalCode ? 'border-emerald-400 bg-emerald-50/30' : 'border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Address Type</label>
                            <select
                              value={addrForm.type}
                              onChange={e => setAddrForm(f => ({...f, type: e.target.value as any}))}
                              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-blue-500 bg-white"
                            >
                              <option value="Home">ðŸ  Home</option>
                              <option value="Work">ðŸ¢ Work</option>
                            </select>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => { setShowAddAddr(false); setGeoError(null); setGeoSuccess(false); }}
                            className="flex-1 py-3 text-sm font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="flex-1 py-3 text-sm font-extrabold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-md shadow-blue-200 cursor-pointer"
                          >
                            Save Address
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Payment info */}
          {section === 'payment' && authUser && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-slate-900">Razorpay Secure Checkout</h3>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 text-sm text-slate-600 space-y-2 font-mono">
                <div><span className="font-bold text-slate-800">Gateway:</span> Razorpay Standard / Webhook Verified</div>
                <div><span className="font-bold text-slate-800">Currency:</span> INR (paise calculated server-side)</div>
                <div><span className="font-bold text-slate-800">Supported:</span> UPI Â· Debit/Credit Cards Â· Net Banking Â· COD</div>
                <div><span className="font-bold text-slate-800">Test VPA:</span> success@razorpay</div>
              </div>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                All payments are verified using cryptographic HMAC-SHA256 signature. Your card data never touches our servers.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
