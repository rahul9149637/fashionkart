import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Product,
  ProductVariant,
  Coupon,
  Address,
  Order,
  OrderItem,
  INITIAL_PRODUCTS,
  INITIAL_COUPONS,
  INITIAL_ADDRESSES,
  INITIAL_ORDERS,
} from '../data/fashionData';
import { DEMO_PRODUCTS } from '../data/demoCatalog';
import { getApiErrorMessage } from '../lib/apiError';

export interface CartItemState {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface PricingSummary {
  subtotal: number;
  discount: number;
  shipping: number;
  finalTotal: number;
  appliedCoupon: Coupon | null;
  itemsCount: number;
  discountMessage?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'CUSTOMER' | 'MERCHANT' | 'ADMIN';
}

interface FashionKartContextType {
  authUser: AuthUser | null;
  authToken: string | null;
  login: (identity: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (details: { name: string; phone: string; email: string; password: string }) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  products: Product[];
  cart: CartItemState[];
  wishlist: string[];
  coupons: Coupon[];
  appliedCouponCode: string | null;
  addresses: Address[];
  selectedAddressId: string;
  orders: Order[];
  pricing: PricingSummary;
  
  // Cart Actions
  addToCart: (productId: string, variantId: string, quantity?: number) => { success: boolean; message: string };
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  
  // Wishlist Actions
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  
  // Coupon Actions
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  
  // Address Actions
  selectAddress: (id: string) => void;
  addAddress: (address: Omit<Address, 'id'>) => void;
  
  // Checkout & Razorpay
  initiateCheckout: () => { success: boolean; razorpayOrderId?: string; amountPaise?: number; message?: string };
  completeOrder: (
    paymentMethod: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING' | 'COD',
    razorpayDetails?: { paymentId: string; signature: string; razorpayOrderId?: string; order?: Order }
  ) => Promise<{ success: boolean; order?: Order; message: string }>;
  
  // Order Tracking Actions
  cancelOrder: (orderId: string, reason: string) => void;
  requestReturn: (orderId: string, reason: string) => void;
  
  // Admin Operations
  updateOrderStatus: (orderId: string, status: Order['orderStatus']) => void;
  updateVariantStock: (productId: string, variantId: string, newStock: number) => void;
  updateProductPricing: (productId: string, basePrice: number, discountPercent: number) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  
  // Toast notifications
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const FashionKartContext = createContext<FashionKartContextType | undefined>(undefined);

export const FashionKartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('fk_auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authToken, setAuthToken] = useState<string | null>(() => localStorage.getItem('fk_auth_token'));

  const saveSession = (user: AuthUser, token: string) => {
    setAuthUser(user);
    setAuthToken(token);
    localStorage.setItem('fk_auth_user', JSON.stringify(user));
    localStorage.setItem('fk_auth_token', token);
  };

  const clearSession = () => {
    setAuthUser(null);
    setAuthToken(null);
    localStorage.removeItem('fk_auth_user');
    localStorage.removeItem('fk_auth_token');
  };

  const login = async (identity: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(identity.includes('@') ? { email: identity, password } : { phone: identity, password }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) return { success: false, message: getApiErrorMessage(payload, 'Unable to sign in.') };
      saveSession(payload.user, payload.token);
      showToast(`Welcome back, ${payload.user.name}.`);
      return { success: true, message: 'Signed in successfully.' };
    } catch {
      return { success: false, message: 'Unable to reach the authentication service.' };
    }
  };

  const register = async (details: { name: string; phone: string; email: string; password: string }) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(details),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) return { success: false, message: getApiErrorMessage(payload, 'Unable to create account.') };
      saveSession(payload.user, payload.token);
      showToast('Account created successfully.');
      return { success: true, message: 'Account created successfully.' };
    } catch {
      return { success: false, message: 'Unable to reach the authentication service.' };
    }
  };

  const logout = () => {
    clearSession();
    showToast('You have been signed out.');
  };

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('fk_products_v2');
      if (!saved) return DEMO_PRODUCTS;
      const parsed: Product[] = JSON.parse(saved);
      // If any saved product still has old local paths, discard and use full seed
      const hasStaleImages = parsed.some(p =>
        p.images?.some(img => img && (img.startsWith('/src/') || img.startsWith('/assets/') || img.includes('flixcart')))
      );
      if (hasStaleImages || parsed.length < DEMO_PRODUCTS.length) {
        localStorage.removeItem('fk_products_v2');
        return DEMO_PRODUCTS;
      }
      return parsed;
    } catch {
      return DEMO_PRODUCTS;
    }
  });

  const [cart, setCart] = useState<CartItemState[]>(() => {
    const saved = localStorage.getItem('fk_cart_v2');
    return saved ? JSON.parse(saved) : [
      { productId: 'prod-sneakers-1', variantId: 'var-snk-uk8', quantity: 1 }
    ];
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('fk_wishlist_v2');
    return saved ? JSON.parse(saved) : ['prod-ethnic-1'];
  });

  const [coupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>('FASHION200');

  const [addresses, setAddresses] = useState<Address[]>(() => {
    const saved = localStorage.getItem('fk_addresses_v2');
    return saved ? JSON.parse(saved) : INITIAL_ADDRESSES;
  });

  const [selectedAddressId, setSelectedAddressId] = useState<string>(() => {
    const defaultAddr = addresses.find((a) => a.isDefault);
    return defaultAddr ? defaultAddr.id : (addresses[0]?.id || '');
  });

  const [orders, setOrders] = useState<Order[]>([]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem('fk_products_v2', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('fk_cart_v2', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('fk_wishlist_v2', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('fk_addresses_v2', JSON.stringify(addresses));
  }, [addresses]);

  useEffect(() => {
    fetch('/api/products?limit=200')
      .then(response => response.json())
      .then(payload => {
        if (payload.success && Array.isArray(payload.data)) setProducts(payload.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!authToken) return;
    fetch('/api/orders', { headers: { Authorization: `Bearer ${authToken}` } })
      .then(response => response.json())
      .then(payload => {
        if (payload.success && Array.isArray(payload.orders)) setOrders(payload.orders);
      })
      .catch(() => {});
  }, [authToken]);

  // Authoritative Pricing Calculation (Matching Backend PricingEngine)
  const calculatePricing = (): PricingSummary => {
    let subtotal = 0;
    let itemsCount = 0;

    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod) continue;
      const variant = prod.variants.find((v) => v.id === item.variantId);
      if (!variant) continue;

      const unitPrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100)) + variant.additionalPrice;
      subtotal += unitPrice * item.quantity;
      itemsCount += item.quantity;
    }

    let discount = 0;
    let appliedCoupon: Coupon | null = null;
    let discountMessage: string | undefined = undefined;

    if (appliedCouponCode && subtotal > 0) {
      appliedCoupon = coupons.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()) || null;
      if (appliedCoupon) {
        if (subtotal >= appliedCoupon.minOrderValue) {
          if (appliedCoupon.discountType === 'PERCENTAGE') {
            discount = (subtotal * appliedCoupon.discountValue) / 100;
            if (appliedCoupon.maxDiscountAmount && discount > appliedCoupon.maxDiscountAmount) {
              discount = appliedCoupon.maxDiscountAmount;
            }
          } else {
            discount = appliedCoupon.discountValue;
          }
          discount = Math.min(discount, subtotal);
        } else {
          discountMessage = `Add ₹${appliedCoupon.minOrderValue - subtotal} more to apply ${appliedCoupon.code}`;
          appliedCoupon = null;
        }
      }
    }

    // Free delivery over ₹999, else ₹49 standard shipping
    const netAmount = subtotal - discount;
    const shipping = subtotal === 0 ? 0 : (netAmount >= 999 ? 0 : 49);
    const finalTotal = subtotal === 0 ? 0 : Math.round(netAmount + shipping);

    return {
      subtotal,
      discount: Math.round(discount),
      shipping,
      finalTotal,
      appliedCoupon,
      itemsCount,
      discountMessage,
    };
  };

  const pricing = calculatePricing();

  // Cart operations
  const addToCart = (productId: string, variantId: string, quantity = 1) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return { success: false, message: 'Product not found.' };

    const variant = prod.variants.find((v) => v.id === variantId);
    if (!variant) return { success: false, message: 'Variant not found.' };

    const existing = cart.find((i) => i.variantId === variantId);
    const currentQty = existing ? existing.quantity : 0;

    if (currentQty + quantity > variant.stockQuantity) {
      const msg = `Only ${variant.stockQuantity} items available in size ${variant.size}.`;
      showToast(msg);
      return { success: false, message: msg };
    }

    setCart((prev) => {
      if (existing) {
        return prev.map((item) =>
          item.variantId === variantId ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { productId, variantId, quantity }];
    });

    showToast(`Added ${prod.brand} (${variant.size}) to cart!`);
    return { success: true, message: 'Added to cart successfully.' };
  };

  const updateCartQuantity = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(variantId);
      return;
    }

    // Check stock limit
    for (const prod of products) {
      const variant = prod.variants.find((v) => v.id === variantId);
      if (variant) {
        if (quantity > variant.stockQuantity) {
          showToast(`Stock limit reached for size ${variant.size} (${variant.stockQuantity} max).`);
          return;
        }
        break;
      }
    }

    setCart((prev) =>
      prev.map((item) => (item.variantId === variantId ? { ...item, quantity } : item))
    );
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
    showToast('Item removed from cart.');
  };

  const clearCart = () => {
    setCart([]);
  };

  // Wishlist operations
  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast('Removed from Wishlist');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('Saved to Wishlist ❤️');
        return [...prev, productId];
      }
    });
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // Coupon operations
  const applyCoupon = (code: string) => {
    const formattedCode = code.trim().toUpperCase();
    const coupon = coupons.find((c) => c.code.toUpperCase() === formattedCode);

    if (!coupon) {
      showToast('Invalid coupon code.');
      return { success: false, message: 'Invalid coupon code.' };
    }

    if (pricing.subtotal < coupon.minOrderValue) {
      const msg = `Minimum cart value of ₹${coupon.minOrderValue} required for ${coupon.code}.`;
      showToast(msg);
      return { success: false, message: msg };
    }

    setAppliedCouponCode(formattedCode);
    showToast(`Coupon ${formattedCode} applied!`);
    return { success: true, message: `Coupon ${formattedCode} applied successfully.` };
  };

  const removeCoupon = () => {
    setAppliedCouponCode(null);
    showToast('Coupon removed.');
  };

  // Address operations
  const selectAddress = (id: string) => {
    setSelectedAddressId(id);
    showToast('Delivery address updated.');
  };

  const addAddress = (newAddr: Omit<Address, 'id'>) => {
    const id = `addr-${Date.now()}`;
    const fullAddress: Address = { ...newAddr, id };
    setAddresses((prev) => [fullAddress, ...prev]);
    setSelectedAddressId(id);
    showToast('New delivery address saved.');
  };

  // Checkout & Razorpay
  const initiateCheckout = () => {
    if (cart.length === 0) {
      return { success: false, message: 'Your cart is empty.' };
    }

    // Verify stock before opening payment modal
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId);
      if (!prod || !variant || variant.stockQuantity < item.quantity) {
        const errorMsg = `Item "${prod?.title || 'Unknown'}" size ${variant?.size} is out of stock.`;
        showToast(errorMsg);
        return { success: false, message: errorMsg };
      }
    }

    const orderId = `order_FK_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const amountPaise = pricing.finalTotal * 100;

    return {
      success: true,
      razorpayOrderId: orderId,
      amountPaise,
    };
  };

  const completeOrder = async (
    paymentMethod: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING' | 'COD',
    razorpayDetails?: { paymentId: string; signature: string; razorpayOrderId?: string; order?: Order }
  ) => {
    if (paymentMethod !== 'COD' && (!razorpayDetails?.paymentId || !razorpayDetails.signature || !razorpayDetails.razorpayOrderId)) {
      return { success: false, message: 'Payment verification details are missing.' };
    }
    if (!authToken) return { success: false, message: 'Please sign in before placing an order.' };

    if (paymentMethod !== 'COD' && razorpayDetails?.order) {
      setOrders(prev => [razorpayDetails.order!, ...prev.filter(o => o.id !== razorpayDetails.order!.id)]);
      clearCart();
      showToast(`Order Confirmed! Order ID: ${razorpayDetails.order.orderNumber}`);
      return {
        success: true,
        order: razorpayDetails.order,
        message: 'Order placed successfully.',
      };
    }
    const address = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
    if (!address) {
      return { success: false, message: 'Please select a delivery address.' };
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `FK-${dateStr}-${randomSuffix}`;

    const orderItems: OrderItem[] = [];

    // Decrement stock atomically
    const updatedProducts = products.map((prod) => {
      const matchingItems = cart.filter((c) => c.productId === prod.id);
      if (matchingItems.length === 0) return prod;

      const newVariants = prod.variants.map((variant) => {
        const cartMatch = matchingItems.find((c) => c.variantId === variant.id);
        if (!cartMatch) return variant;

        const effectiveUnitPrice =
          Math.round(prod.basePrice * (1 - prod.discountPercent / 100)) + variant.additionalPrice;

        orderItems.push({
          id: `item-${Date.now()}-${variant.id}`,
          productId: prod.id,
          variantId: variant.id,
          productTitle: prod.title,
          brand: prod.brand,
          image: prod.images[0],
          size: variant.size,
          colorName: variant.colorName,
          unitPrice: effectiveUnitPrice,
          quantity: cartMatch.quantity,
          totalPrice: effectiveUnitPrice * cartMatch.quantity,
        });

        return {
          ...variant,
          stockQuantity: Math.max(0, variant.stockQuantity - cartMatch.quantity),
        };
      });

      return {
        ...prod,
        variants: newVariants,
      };
    });

    // Compute estimated delivery (3 days from now)
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + 3);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    const estDeliveryStr = deliveryDate.toLocaleDateString('en-IN', options);

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      shippingAddress: address,
      items: orderItems,
      subtotalAmount: pricing.subtotal,
      discountAmount: pricing.discount,
      shippingFee: pricing.shipping,
      totalAmount: pricing.finalTotal,
      couponCode: pricing.appliedCoupon?.code,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PAID',
      orderStatus: 'CONFIRMED',
      razorpayPaymentId: razorpayDetails?.paymentId,
      razorpayOrderId: razorpayDetails?.razorpayOrderId,
      estimatedDelivery: estDeliveryStr,
      trackingNumber: `DELHIVERY_FK_${Math.floor(10000000 + Math.random() * 90000000)}`,
    };

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(newOrder),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.order) {
        return { success: false, message: getApiErrorMessage(payload, 'Unable to save your order.') };
      }
      const persistedOrder = payload.order as Order;
      setProducts(updatedProducts);
      setOrders((prev) => [persistedOrder, ...prev]);
      clearCart();
      showToast(`Order Confirmed! Order ID: ${persistedOrder.orderNumber}`);

      return {
        success: true,
        order: persistedOrder,
        message: 'Order placed successfully.',
      };
    } catch {
      return { success: false, message: 'Unable to reach the order service.' };
    }
  };

  const cancelOrder = async (orderId: string, reason: string) => {
    if (!authToken) {
      showToast('Please sign in to cancel your order.');
      return;
    }
    try {
      const response = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        showToast(data.error?.message || data.error || 'Failed to cancel order.');
        return;
      }
      setOrders(prev => prev.map(ord => ord.id === orderId ? data.order : ord));
      showToast(`Order cancelled. Reason: ${reason}`);
    } catch {
      showToast('Unable to reach the server to cancel order.');
    }
  };

  const requestReturn = async (orderId: string, reason: string) => {
    if (!authToken) {
      showToast('Please sign in to request a return.');
      return;
    }
    try {
      const response = await fetch(`/api/orders/${orderId}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        showToast(data.error?.message || data.error || 'Failed to request return.');
        return;
      }
      setOrders(prev => prev.map(ord => ord.id === orderId ? data.order : ord));
      showToast(`Return requested for Order #${data.order.orderNumber}`);
    } catch {
      showToast('Unable to reach the server to request return.');
    }
  };

  const updateOrderStatus = (orderId: string, status: Order['orderStatus']) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, orderStatus: status } : ord))
    );
    fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
      body: JSON.stringify({ status }),
    }).catch(() => {});
    showToast(`Order status updated to ${status}`);
  };

  const updateVariantStock = (productId: string, variantId: string, newStock: number) => {
    setProducts((prev) =>
      prev.map((prod) => {
        if (prod.id !== productId) return prod;
        return {
          ...prod,
          variants: prod.variants.map((v) =>
            v.id === variantId ? { ...v, stockQuantity: Math.max(0, newStock) } : v
          ),
        };
      })
    );
    fetch(`/api/products/${productId}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
      body: JSON.stringify({ variantId, newStock }),
    }).catch(() => {});
    showToast('Warehouse inventory stock updated.');
  };

  const updateProductPricing = (productId: string, basePrice: number, discountPercent: number) => {
    setProducts((prev) =>
      prev.map((prod) =>
        prod.id === productId ? { ...prod, basePrice, discountPercent } : prod
      )
    );
    fetch(`/api/products/${productId}/pricing`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
      body: JSON.stringify({ basePrice, discountPercent }),
    }).catch(() => {});
    showToast('Product pricing updated.');
  };

  const addProduct = (prodData: Omit<Product, 'id'>) => {
    const newProd: Product = {
      ...prodData,
      id: 'prod-' + Date.now(),
    };
    setProducts((prev) => {
      const updated = [newProd, ...prev];
      localStorage.setItem('fk_products_v2', JSON.stringify(updated));
      return updated;
    });
    fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
      body: JSON.stringify(newProd),
    }).catch(() => {});
    showToast(`Published "${newProd.title}" to catalog!`);
  };

  return (
    <FashionKartContext.Provider
      value={{
        authUser,
        authToken,
        login,
        register,
        logout,
        products,
        cart,
        wishlist,
        coupons,
        appliedCouponCode,
        addresses,
        selectedAddressId,
        orders,
        pricing,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
        applyCoupon,
        removeCoupon,
        selectAddress,
        addAddress,
        initiateCheckout,
        completeOrder,
        cancelOrder,
        requestReturn,
        updateOrderStatus,
        updateVariantStock,
        updateProductPricing,
        addProduct,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </FashionKartContext.Provider>
  );
};

export const useFashionKart = () => {
  const context = useContext(FashionKartContext);
  if (!context) {
    throw new Error('useFashionKart must be used within a FashionKartProvider');
  }
  return context;
};
