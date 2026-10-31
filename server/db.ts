import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Product, INITIAL_PRODUCTS, Coupon, INITIAL_COUPONS, Address, INITIAL_ADDRESSES, Order, INITIAL_ORDERS } from '../src/data/fashionData.ts';

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'CUSTOMER' | 'MERCHANT' | 'ADMIN';
  passwordHash?: string;
}

export interface MLEvent {
  id: string;
  userId: string;
  eventType: 'VIEW_PRODUCT' | 'ADD_TO_CART' | 'REMOVE_FROM_CART' | 'SEARCH' | 'APPLY_COUPON' | 'CHECKOUT_INITIATED' | 'ORDER_PLACED' | 'AI_CHAT';
  payload: Record<string, any>;
  timestamp: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  fitFeedback: 'Runs Small' | 'True to Size' | 'Runs Large';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: string;
  recommendedProductIds?: string[];
}

export interface ChatSession {
  id: string;
  userId: string;
  createdAt: string;
  messages: ChatMessage[];
}

export interface CartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

// In-Memory Database with atomic mutations and persistence
class FashionKartDatabase {
  public users: User[] = [
    {
      id: 'usr-customer-1',
      name: 'Rahul Sharma',
      phone: '+91 98765 43210',
      email: 'rahul.sharma@example.com',
      role: 'CUSTOMER',
    },
    {
      id: 'usr-admin-1',
      name: 'FashionKart Merchant Admin',
      phone: '+91 98111 22233',
      email: 'admin@fashionkart.in',
      role: 'ADMIN',
    },
  ];

  public products: Product[] = JSON.parse(JSON.stringify(INITIAL_PRODUCTS));
  public coupons: Coupon[] = JSON.parse(JSON.stringify(INITIAL_COUPONS));
  public addresses: Address[] = JSON.parse(JSON.stringify(INITIAL_ADDRESSES));
  public orders: Order[] = JSON.parse(JSON.stringify(INITIAL_ORDERS));
  public events: MLEvent[] = [];
  public reviews: Review[] = [
    {
      id: 'rev-1',
      productId: 'prod-sneakers-1',
      userId: 'usr-customer-1',
      userName: 'Rahul Sharma',
      rating: 5,
      comment: 'Super comfortable sneakers! SoftFoam cushioning is great for daily commute. Fits true to UK size.',
      verifiedPurchase: true,
      fitFeedback: 'True to Size',
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    {
      id: 'rev-2',
      productId: 'prod-jacket-1',
      userId: 'usr-customer-2',
      userName: 'Ananya Roy',
      rating: 4,
      comment: 'High quality denim, sturdy buttons. Looks premium paired with sneakers.',
      verifiedPurchase: true,
      fitFeedback: 'True to Size',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ];
  public chatSessions: Map<string, ChatSession> = new Map();
  public searchLogs: { query: string; resultCount: number; timestamp: string }[] = [];
  public verifiedPayments: { paymentId: string; orderId: string; verifiedAt: string }[] = [];
  private readonly store: DatabaseSync;

  constructor() {
    const databasePath = process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'fashionkart.sqlite');
    mkdirSync(path.dirname(databasePath), { recursive: true });
    this.store = new DatabaseSync(databasePath);
    this.store.exec(`
      CREATE TABLE IF NOT EXISTS fashionkart_state (
        collection TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `);
    this.loadState();
  }

  private loadState() {
    const collections = [
      'users',
      'products',
      'coupons',
      'addresses',
      'orders',
      'events',
      'reviews',
      'searchLogs',
      'verifiedPayments',
      'chatSessions',
    ] as const;
    const read = this.store.prepare('SELECT value FROM fashionkart_state WHERE collection = ?');

    for (const collection of collections) {
      const row = read.get(collection) as { value?: string } | undefined;
      if (!row?.value) continue;
      const value = JSON.parse(row.value);
      if (collection === 'users') this.users = value;
      if (collection === 'products') this.products = value;
      if (collection === 'coupons') this.coupons = value;
      if (collection === 'addresses') this.addresses = value;
      if (collection === 'orders') this.orders = value;
      if (collection === 'events') this.events = value;
      if (collection === 'reviews') this.reviews = value;
      if (collection === 'searchLogs') this.searchLogs = value;
      if (collection === 'verifiedPayments') this.verifiedPayments = value;
      if (collection === 'chatSessions') {
        // Restore Map from serialized array
        this.chatSessions = new Map((value as any[]).map((s: any) => [s.id, s]));
      }
    }

    this.persist();
  }

  public persist() {
    const write = this.store.prepare(
      'INSERT INTO fashionkart_state (collection, value) VALUES (?, ?) ON CONFLICT(collection) DO UPDATE SET value = excluded.value',
    );
    // Serialize chatSessions Map to an array of entries
    const chatSessionsArr = Array.from(this.chatSessions.values());
    const state = {
      users: this.users,
      products: this.products,
      coupons: this.coupons,
      addresses: this.addresses,
      orders: this.orders,
      events: this.events,
      reviews: this.reviews,
      searchLogs: this.searchLogs,
      verifiedPayments: this.verifiedPayments,
      chatSessions: chatSessionsArr,
    };
    for (const [collection, value] of Object.entries(state)) {
      write.run(collection, JSON.stringify(value));
    }
  }

  // Log ML events (as required in Section 4.6 of PDF)
  public logEvent(userId: string, eventType: MLEvent['eventType'], payload: Record<string, any>) {
    const event: MLEvent = {
      id: 'evt-' + Math.random().toString(36).substring(2, 9),
      userId,
      eventType,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.events.unshift(event);
    if (this.events.length > 500) this.events.pop(); // Keep recent 500
    return event;
  }

  public quoteCart(lines: CartLine[], couponCode?: string) {
    if (!Array.isArray(lines) || lines.length === 0) return { success: false as const, error: 'Cart is empty' };
    let subtotal = 0;
    for (const line of lines) {
      const product = this.products.find(candidate => candidate.id === line.productId);
      const variant = product?.variants.find(candidate => candidate.id === line.variantId);
      if (!product || !variant) return { success: false as const, error: 'Cart contains an unavailable product' };
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > variant.stockQuantity) {
        return { success: false as const, error: `Insufficient stock for ${product.title} (${variant.size})` };
      }
      const unitPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + variant.additionalPrice;
      subtotal += unitPrice * line.quantity;
    }

    let discount = 0;
    if (couponCode) {
      const coupon = this.coupons.find(candidate => candidate.code.toUpperCase() === couponCode.trim().toUpperCase());
      if (!coupon) return { success: false as const, error: 'Invalid coupon code' };
      if (subtotal < coupon.minOrderValue) return { success: false as const, error: `Minimum order value for ${coupon.code} is ₹${coupon.minOrderValue}` };
      discount = coupon.discountType === 'PERCENTAGE'
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;
      if (coupon.maxDiscountAmount) discount = Math.min(discount, coupon.maxDiscountAmount);
    }
    discount = Math.min(discount, subtotal);
    const netAmount = subtotal - discount;
    const shipping = netAmount >= 999 ? 0 : 49;
    return { success: true as const, subtotal, discount, shipping, finalTotal: Math.round(netAmount + shipping) };
  }

  public recordPaymentVerification(paymentId: string, orderId: string) {
    this.verifiedPayments = this.verifiedPayments.filter(payment => payment.paymentId !== paymentId);
    this.verifiedPayments.unshift({ paymentId, orderId, verifiedAt: new Date().toISOString() });
    this.verifiedPayments = this.verifiedPayments.slice(0, 1000);
    this.persist();
  }

  private isPaymentVerified(paymentId?: string, orderId?: string) {
    return Boolean(paymentId && orderId && this.verifiedPayments.some(payment => payment.paymentId === paymentId && payment.orderId === orderId));
  }

  // Stock locking transaction when an order is placed (Section 3.1 & Phase 2 in PDF)
  public lockStockAndCreateOrder(orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>): { success: boolean; order?: Order; error?: string } {
    if (orderData.paymentMethod !== 'COD' && !this.isPaymentVerified(orderData.razorpayPaymentId, orderData.razorpayOrderId)) {
      return { success: false, error: 'Payment has not been verified' };
    }
    const quote = this.quoteCart(orderData.items, orderData.couponCode);
    if (!quote.success) return quote;

    // 1. Verify stock availability for all items
    for (const item of orderData.items) {
      const product = this.products.find(p => p.id === item.productId);
      if (!product) return { success: false, error: `Product ${item.productTitle} not found` };
      const variant = product.variants.find(v => v.id === item.variantId);
      if (!variant) return { success: false, error: `Variant ${item.size} not found` };
      if (variant.stockQuantity < item.quantity) {
        return { success: false, error: `Insufficient stock for ${product.title} (Size: ${item.size}). Available: ${variant.stockQuantity}` };
      }
    }

    // 2. Deduct stock atomically
    for (const item of orderData.items) {
      const product = this.products.find(p => p.id === item.productId)!;
      const variant = product.variants.find(v => v.id === item.variantId)!;
      variant.stockQuantity -= item.quantity;
    }

    const verifiedItems = orderData.items.map(item => {
      const product = this.products.find(candidate => candidate.id === item.productId)!;
      const variant = product.variants.find(candidate => candidate.id === item.variantId)!;
      const unitPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + variant.additionalPrice;
      return {
        ...item,
        id: `item-${Date.now()}-${variant.id}`,
        productTitle: product.title,
        brand: product.brand,
        image: product.images[0],
        size: variant.size,
        colorName: variant.colorName,
        unitPrice,
        totalPrice: unitPrice * item.quantity,
      };
    });

    // 3. Create confirmed order record
    const newOrder: Order = {
      ...orderData,
      items: verifiedItems,
      subtotalAmount: quote.subtotal,
      discountAmount: quote.discount,
      shippingFee: quote.shipping,
      totalAmount: quote.finalTotal,
      paymentStatus: orderData.paymentMethod === 'COD' ? 'PENDING' : 'PAID',
      orderStatus: 'CONFIRMED',
      id: 'ord-' + Date.now(),
      orderNumber: 'FK-' + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toISOString(),
    };

    this.orders.unshift(newOrder);

    // 4. Log event for recommendation/demand models
    this.logEvent(orderData.userId || 'unknown', 'ORDER_PLACED', {
      orderId: newOrder.id,
      orderNumber: newOrder.orderNumber,
      totalAmount: newOrder.totalAmount,
      itemsCount: newOrder.items.length,
      paymentMethod: newOrder.paymentMethod,
    });

    this.persist();

    return { success: true, order: newOrder };
  }
}

export const db = new FashionKartDatabase();
