import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { mobileApi } from '../api/client';
import { CartItem, Order, Product, User } from '../types';

interface Pricing {
  subtotal: number;
  discount: number;
  shipping: number;
  finalTotal: number;
  itemsCount: number;
}

interface MobileStoreValue {
  products: Product[];
  loading: boolean;
  error: string | null;
  cart: CartItem[];
  user: User | null;
  token: string | null;
  orders: Order[];
  couponCode: string | null;
  pricing: Pricing;
  addToCart: (productId: string, variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  applyCoupon: (code: string) => Promise<void>;
  login: (identity: string, password: string) => Promise<void>;
  register: (details: { name: string; phone: string; email: string; password: string }) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  placeOrder: (paymentMethod: 'RAZORPAY_UPI' | 'COD', payment?: { paymentId: string; razorpayOrderId: string }) => Promise<Order>;
}

const MobileStoreContext = createContext<MobileStoreValue | null>(null);

const defaultAddress = {
  id: 'mobile-default-address',
  recipientName: 'FashionKart Customer',
  phoneNumber: '',
  streetAddress: 'Add your delivery address in Account',
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560001',
  isDefault: true,
  type: 'Home' as const,
};

export function MobileProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const result = await mobileApi.products();
      setProducts(result.data);
      setError(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load the catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('fashionkart.mobile.cart'),
      AsyncStorage.getItem('fashionkart.mobile.user'),
      AsyncStorage.getItem('fashionkart.mobile.token'),
    ]).then(([savedCart, savedUser, savedToken]) => {
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedUser) setUser(JSON.parse(savedUser));
      if (savedToken) setToken(savedToken);
    }).finally(() => refresh());
  }, []);

  useEffect(() => {
    AsyncStorage.setItem('fashionkart.mobile.cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!token) return;
    mobileApi.orders(token).then(result => setOrders(result.orders)).catch(() => setOrders([]));
  }, [token]);

  const pricing = useMemo<Pricing>(() => {
    const subtotal = cart.reduce((total, item) => {
      const product = products.find(candidate => candidate.id === item.productId);
      const variant = product?.variants.find(candidate => candidate.id === item.variantId);
      if (!product || !variant) return total;
      const unitPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + variant.additionalPrice;
      return total + unitPrice * item.quantity;
    }, 0);
    const discount = Math.min(couponDiscount, subtotal);
    const shipping = subtotal === 0 || subtotal - discount >= 999 ? 0 : 49;
    return {
      subtotal,
      discount,
      shipping,
      finalTotal: subtotal === 0 ? 0 : Math.round(subtotal - discount + shipping),
      itemsCount: cart.reduce((count, item) => count + item.quantity, 0),
    };
  }, [cart, couponDiscount, products]);

  const addToCart = (productId: string, variantId: string) => {
    setCart(current => {
      const existing = current.find(item => item.variantId === variantId);
      if (existing) return current.map(item => item.variantId === variantId ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { productId, variantId, quantity: 1 }];
    });
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart(current => current.filter(item => item.variantId !== variantId));
      return;
    }
    setCart(current => current.map(item => item.variantId === variantId ? { ...item, quantity } : item));
  };

  const removeFromCart = (variantId: string) => setCart(current => current.filter(item => item.variantId !== variantId));

  const applyCoupon = async (code: string) => {
    const result = await mobileApi.validateCoupon(code, pricing.subtotal);
    setCouponCode(result.coupon.code);
    setCouponDiscount(result.discountAmount);
  };

  const saveSession = async (nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    await AsyncStorage.multiSet([
      ['fashionkart.mobile.user', JSON.stringify(nextUser)],
      ['fashionkart.mobile.token', nextToken],
    ]);
  };

  const login = async (identity: string, password: string) => {
    const result = await mobileApi.login(identity, password);
    await saveSession(result.user, result.token);
  };

  const register = async (details: { name: string; phone: string; email: string; password: string }) => {
    const result = await mobileApi.register(details);
    await saveSession(result.user, result.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setOrders([]);
    AsyncStorage.multiRemove(['fashionkart.mobile.user', 'fashionkart.mobile.token']);
  };

  const placeOrder = async (paymentMethod: 'RAZORPAY_UPI' | 'COD', payment?: { paymentId: string; razorpayOrderId: string }) => {
    if (!token) throw new Error('Sign in before placing an order');
    const items = cart.map(item => {
      const product = products.find(candidate => candidate.id === item.productId)!;
      const variant = product.variants.find(candidate => candidate.id === item.variantId)!;
      const unitPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + variant.additionalPrice;
      return {
        id: `mobile-item-${Date.now()}-${variant.id}`,
        productId: product.id,
        variantId: variant.id,
        productTitle: product.title,
        brand: product.brand,
        image: product.images[0],
        size: variant.size,
        colorName: variant.colorName,
        unitPrice,
        quantity: item.quantity,
        totalPrice: unitPrice * item.quantity,
      };
    });
    const result = await mobileApi.placeOrder(token, {
      id: `mobile-${Date.now()}`,
      orderNumber: `MOBILE-${Date.now()}`,
      createdAt: new Date().toISOString(),
      shippingAddress: { ...defaultAddress, phoneNumber: user?.phone || defaultAddress.phoneNumber },
      items,
      subtotalAmount: pricing.subtotal,
      discountAmount: pricing.discount,
      shippingFee: pricing.shipping,
      totalAmount: pricing.finalTotal,
      couponCode: couponCode || undefined,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PAID',
      orderStatus: 'CONFIRMED',
      razorpayPaymentId: payment?.paymentId,
      razorpayOrderId: payment?.razorpayOrderId,
      estimatedDelivery: 'Calculating…',
      trackingNumber: `FK_MOBILE_${Date.now()}`,
    });
    setCart([]);
    setCouponCode(null);
    setCouponDiscount(0);
    setOrders(current => [result.order, ...current]);
    await refresh();
    return result.order;
  };

  return (
    <MobileStoreContext.Provider value={{ products, loading, error, cart, user, token, orders, couponCode, pricing, addToCart, updateQuantity, removeFromCart, applyCoupon, login, register, logout, refresh, placeOrder }}>
      {children}
    </MobileStoreContext.Provider>
  );
}

export function useMobileStore() {
  const context = useContext(MobileStoreContext);
  if (!context) throw new Error('useMobileStore must be used inside MobileProvider');
  return context;
}
