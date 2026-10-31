import React, { useState } from 'react';
import {
  User,
  Package,
  MapPin,
  CreditCard,
  Plus,
  CheckCircle2,
  Clock,
  Truck,
  RotateCcw,
  XCircle,
  HelpCircle,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useFashionKart } from '../../context/FashionKartContext';
import { Order, Address } from '../../data/fashionData';

export const MobileAccountScreen: React.FC = () => {
  const {
    orders,
    addresses,
    selectedAddressId,
    selectAddress,
    addAddress,
    cancelOrder,
    requestReturn,
    authUser,
    login,
    register,
    logout,
  } = useFashionKart();

  const [activeSection, setActiveSection] = useState<'orders' | 'addresses' | 'settings'>('orders');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(orders[0]?.id || null);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);

  // New Address Form State
  const [newRecipient, setNewRecipient] = useState('');
  const [newPhone, setNewPhone] = useState('+91 ');
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('');
  const [newPincode, setNewPincode] = useState('');
  const [newType, setNewType] = useState<'Home' | 'Work'>('Home');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authIdentity, setAuthIdentity] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authMessage, setAuthMessage] = useState('');

  const handleAuthSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = authMode === 'login'
      ? await login(authIdentity, authPassword)
      : await register({ name: authName, phone: authPhone, email: authEmail, password: authPassword });
    setAuthMessage(result.message);
    if (result.success) {
      setAuthIdentity('');
      setAuthPassword('');
    }
  };

  const handleCreateAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipient || !newPhone || !newStreet || !newCity || !newPincode) return;

    addAddress({
      recipientName: newRecipient,
      phoneNumber: newPhone,
      streetAddress: newStreet,
      city: newCity,
      state: newState || 'Karnataka',
      postalCode: newPincode,
      isDefault: false,
      type: newType,
    });

    setShowAddAddressModal(false);
    setNewRecipient('');
    setNewStreet('');
    setNewCity('');
    setNewPincode('');
  };

  const getStatusColor = (status: Order['orderStatus']) => {
    switch (status) {
      case 'DELIVERED':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'SHIPPED':
      case 'OUT_FOR_DELIVERY':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'CONFIRMED':
      case 'PROCESSING':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'CANCELLED':
        return 'text-rose-700 bg-rose-50 border-rose-200';
      default:
        return 'text-slate-700 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="pb-20 bg-slate-50 min-h-screen">
      {/* User Profile Header */}
      <div className="bg-[#2874F0] text-white p-4 pt-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center font-bold text-white text-lg border border-white/30">
            {authUser ? authUser.name.slice(0, 2).toUpperCase() : '?'}
          </div>
          <div>
            <h2 className="font-extrabold text-base leading-tight">{authUser?.name || 'Your FashionKart account'}</h2>
            <p className="text-xs text-blue-100">{authUser ? `${authUser.phone} Â· ${authUser.email}` : 'Sign in for orders, wishlist & more'}</p>
            {authUser && <span className="inline-block mt-1 text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-sm">{authUser.role}</span>}
          </div>
          {authUser && <button onClick={logout} className="ml-auto text-xs font-bold text-white/90 underline">Sign out</button>}
        </div>
      </div>

      {!authUser && (
        <form onSubmit={handleAuthSubmit} className="m-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">{authMode === 'login' ? 'Sign in to checkout' : 'Create your account'}</h3>
            <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthMessage(''); }} className="text-[11px] font-bold text-blue-600">
              {authMode === 'login' ? 'Create account' : 'I already have an account'}
            </button>
          </div>
          {authMode === 'register' && <>
            <input value={authName} onChange={event => setAuthName(event.target.value)} placeholder="Full name" className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg" required />
            <input value={authPhone} onChange={event => setAuthPhone(event.target.value)} placeholder="Phone number" className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg" required />
            <input value={authEmail} onChange={event => setAuthEmail(event.target.value)} type="email" placeholder="Email address" className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg" required />
          </>}
          {authMode === 'login' && <input value={authIdentity} onChange={event => setAuthIdentity(event.target.value)} placeholder="Email or phone" className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg" required />}
          <input value={authPassword} onChange={event => setAuthPassword(event.target.value)} type="password" minLength={8} placeholder="Password (8+ characters)" className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg" required />
          <button type="submit" className="w-full py-2.5 bg-[#2874F0] text-white rounded-lg text-xs font-bold">{authMode === 'login' ? 'Sign in' : 'Create account'}</button>
          {authMessage && <p className="text-[11px] text-slate-500">{authMessage}</p>}
        </form>
      )}

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-200 bg-white sticky top-0 z-20">
        <button
          onClick={() => setActiveSection('orders')}
          className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === 'orders'
              ? 'border-[#2874F0] text-[#2874F0]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>My Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveSection('addresses')}
          className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === 'addresses'
              ? 'border-[#2874F0] text-[#2874F0]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Addresses ({addresses.length})</span>
        </button>

        <button
          onClick={() => setActiveSection('settings')}
          className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSection === 'settings'
              ? 'border-[#2874F0] text-[#2874F0]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Payment Info</span>
        </button>
      </div>

      {/* Section 1: Orders List */}
      {activeSection === 'orders' && (
        <div className="p-3 space-y-3">
          {orders.length === 0 ? (
            <div className="bg-white p-6 rounded-xl border border-slate-200 text-center">
              <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 text-sm">No Orders Placed Yet</h4>
              <p className="text-xs text-slate-400 mt-1">
                Your completed purchases and delivery tracking will appear here.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const isExpanded = expandedOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
                >
                  {/* Order Top Banner */}
                  <div
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    className="p-3.5 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(
                            order.orderStatus
                          )}`}
                        >
                          {order.orderStatus.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                        â‚¹{order.totalAmount.toLocaleString('en-IN')}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="p-3.5 divide-y divide-slate-100">
                    {order.items.map((item) => (
                      <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex gap-3">
                        <img
                          src={item.image}
                          alt={item.productTitle}
                          referrerPolicy="no-referrer"
          onError={e => { const t = e.target as HTMLImageElement; t.onerror=null; t.src=`https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80`; }}
                          className="w-14 h-16 rounded-md object-cover bg-slate-100 border border-slate-200"
                        />
                        <div className="flex-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {item.brand}
                          </span>
                          <h4 className="text-xs font-semibold text-slate-800 line-clamp-1">
                            {item.productTitle}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                            <span>Size: <b className="text-slate-800">{item.size}</b></span>
                            <span>Â·</span>
                            <span>Qty: {item.quantity}</span>
                            <span>Â·</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              â‚¹{item.totalPrice.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Expanded Tracking Timeline & Actions */}
                  {isExpanded && (
                    <div className="p-3.5 bg-slate-50/50 border-t border-slate-100 space-y-3">
                      {/* Tracking Timeline */}
                      <div>
                        <span className="text-xs font-bold text-slate-800 block mb-2">
                          Live Shipment Tracker ({order.trackingNumber})
                        </span>
                        <div className="relative pl-6 space-y-3 text-xs before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                          <div className="relative flex items-center gap-2">
                            <span className="absolute -left-6 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                              âœ“
                            </span>
                            <span className="font-bold text-slate-900">Order Placed & Payment Captured</span>
                          </div>

                          <div className="relative flex items-center gap-2">
                            <span className={`absolute -left-6 w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                              ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.orderStatus)
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-300 text-slate-600'
                            }`}>
                              {['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.orderStatus) ? 'âœ“' : 'â€¢'}
                            </span>
                            <span className={['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.orderStatus) ? 'font-bold text-slate-900' : 'text-slate-400'}>
                              Dispatched from Bengaluru Fulfilment Hub
                            </span>
                          </div>

                          <div className="relative flex items-center gap-2">
                            <span className={`absolute -left-6 w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                              order.orderStatus === 'DELIVERED'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-300 text-slate-600'
                            }`}>
                              {order.orderStatus === 'DELIVERED' ? 'âœ“' : 'â€¢'}
                            </span>
                            <span className={order.orderStatus === 'DELIVERED' ? 'font-bold text-slate-900' : 'text-slate-400'}>
                              Delivered to {order.shippingAddress.city} {order.shippingAddress.postalCode}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Payment Method & Delivery details */}
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Payment Mode:</span>
                          <span className="font-bold text-slate-800">{order.paymentMethod.replace('_', ' ')}</span>
                        </div>
                        {order.razorpayPaymentId && (
                          <div className="flex justify-between font-mono text-[10px]">
                            <span className="text-slate-500">Razorpay Payment ID:</span>
                            <span className="font-semibold text-blue-700">{order.razorpayPaymentId}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-slate-500">Deliver To:</span>
                          <span className="font-medium text-slate-800 truncate max-w-[180px]">
                            {order.shippingAddress.streetAddress}, {order.shippingAddress.city}
                          </span>
                        </div>
                      </div>

                      {/* Order Action Buttons */}
                      <div className="flex gap-2 pt-1">
                        {order.orderStatus === 'CONFIRMED' && (
                          <button
                            onClick={() => cancelOrder(order.id, 'Customer changed mind')}
                            className="flex-1 py-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        )}
                        {order.orderStatus === 'DELIVERED' && (
                          <button
                            onClick={() => requestReturn(order.id, 'Size exchange needed')}
                            className="flex-1 py-2 text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
                          >
                            Request 7-Day Return / Size Exchange
                          </button>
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

      {/* Section 2: Addresses Management */}
      {activeSection === 'addresses' && (
        <div className="p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Saved Delivery Addresses
            </h3>
            <button
              onClick={() => setShowAddAddressModal(true)}
              className="px-3 py-1.5 bg-[#2874F0] text-white text-xs font-bold rounded-lg flex items-center gap-1 hover:bg-blue-600 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          <div className="space-y-2">
            {addresses.map((addr) => {
              const isSelected = selectedAddressId === addr.id;
              return (
                <div
                  key={addr.id}
                  onClick={() => selectAddress(addr.id)}
                  className={`p-3.5 bg-white rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#2874F0] ring-2 ring-blue-500/20 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{addr.recipientName}</span>
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded">
                        {addr.type}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-bold text-[#2874F0] bg-blue-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Default
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {addr.streetAddress}, {addr.city}, {addr.state} - <b className="text-slate-800">{addr.postalCode}</b>
                  </p>
                  <p className="text-xs text-slate-800 font-semibold mt-1">Phone: {addr.phoneNumber}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 3: Payment Gateway & Razorpay Info */}
      {activeSection === 'settings' && (
        <div className="p-3 space-y-3">
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Razorpay Production Gateway Setup</span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              FashionKart utilizes Razorpayâ€™s official standard checkout API for India, enabling frictionless Unified Payments Interface (UPI), Debit/Credit Cards, and Net Banking.
            </p>

            <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono space-y-1 text-slate-700">
              <div><b>Merchant:</b> FashionKart Retail Pvt Ltd</div>
              <div><b>Gateway:</b> Razorpay Standard / Webhook Verified</div>
              <div><b>Currency:</b> INR (â‚¹ Paise calculated server-side)</div>
              <div><b>Test Mode VPA:</b> success@razorpay</div>
            </div>

            <div className="text-[11px] text-slate-500 pt-1">
              All payment amounts and line items are verified on the backend before order confirmation. Frontend client total tampering is prevented by cryptographic HMAC-SHA256 signature verification.
            </div>
          </div>
        </div>
      )}

      {/* Add Address Modal */}
      {showAddAddressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 text-sm mb-3">Add New Delivery Address</h3>

            <form onSubmit={handleCreateAddress} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newRecipient}
                  onChange={(e) => setNewRecipient(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98112 23344"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Street Address / House No.</label>
                <input
                  type="text"
                  required
                  value={newStreet}
                  onChange={(e) => setNewStreet(e.target.value)}
                  placeholder="Flat 101, Residency Towers, Outer Ring Road"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={newPincode}
                    onChange={(e) => setNewPincode(e.target.value)}
                    placeholder="560103"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAddressModal(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-bold text-white bg-[#2874F0] rounded-lg hover:bg-blue-600 cursor-pointer"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
