import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations, sanitizeProductImages } from './db/migrations.ts';
import { Product, ProductVariant, Coupon, Address, Order, OrderItem } from '../src/data/fashionData.ts';
import { createRazorpayRefund } from './services/razorpay.ts';

export const ORDER_STATUS_TRANSITIONS: Record<Order['orderStatus'], Order['orderStatus'][]> = {
  CREATED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: ['RETURN_REQUESTED'],
  RETURN_REQUESTED: ['RETURNED', 'DELIVERED'],
  RETURNED: ['REFUNDED'],
  CANCELLED: ['REFUNDED'],
  REFUNDED: [],
};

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

export interface ProductQueryOptions {
  category?: string;
  gender?: string;
  search?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sortBy?: 'price_asc' | 'price_desc' | 'rating' | 'discount' | 'newest' | 'popularity' | string;
  page?: number;
  limit?: number;
}

export interface PaginatedProductsResult {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: Product[];
}

export class FashionKartDatabase {
  public readonly store: DatabaseSync;

  constructor(customPath?: string) {
    const databasePath = customPath || process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'fashionkart.sqlite');
    mkdirSync(path.dirname(databasePath), { recursive: true });
    this.store = new DatabaseSync(databasePath);
    runMigrations(this.store);
  }

  public close(): void {
    try {
      this.store.close();
    } catch {
      // already closed
    }
  }

  public transaction<T>(fn: () => T): T {
    this.store.exec('BEGIN TRANSACTION;');
    try {
      const result = fn();
      this.store.exec('COMMIT;');
      return result;
    } catch (err) {
      this.store.exec('ROLLBACK;');
      throw err;
    }
  }

  // ─── Users ────────────────────────────────────────────────────────────────
  public get users(): User[] {
    const rows = this.store.prepare('SELECT id, name, phone, email, role, password_hash FROM users ORDER BY created_at ASC').all() as any[];
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      email: r.email,
      role: r.role,
      passwordHash: r.password_hash || undefined,
    }));
  }

  public findUserById(id: string): User | undefined {
    const row = this.store.prepare('SELECT id, name, phone, email, role, password_hash FROM users WHERE id = ?').get(id) as any;
    if (!row) return undefined;
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      role: row.role,
      passwordHash: row.password_hash || undefined,
    };
  }

  public findUserByPhoneOrEmail(identity: string): User | undefined {
    const term = identity.trim().toLowerCase();
    const row = this.store.prepare('SELECT id, name, phone, email, role, password_hash FROM users WHERE LOWER(phone) = ? OR LOWER(email) = ?').get(term, term) as any;
    if (!row) return undefined;
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      role: row.role,
      passwordHash: row.password_hash || undefined,
    };
  }

  public saveUser(user: User): void {
    const stmt = this.store.prepare(`
      INSERT INTO users (id, name, phone, email, role, password_hash)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        phone = excluded.phone,
        email = excluded.email,
        role = excluded.role,
        password_hash = excluded.password_hash
    `);
    stmt.run(user.id, user.name, user.phone, user.email, user.role, user.passwordHash || null);
  }

  // ─── Products & Variants ──────────────────────────────────────────────────
  public get products(): Product[] {
    const pRows = this.store.prepare(`
      SELECT id, title, slug, brand, category, gender, description, base_price, discount_percent,
             images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
      FROM products
      ORDER BY created_at DESC
    `).all() as any[];

    const vRows = this.store.prepare(`
      SELECT id, product_id, sku, size, color_hex, color_name, additional_price, stock_quantity
      FROM product_variants
      ORDER BY id ASC
    `).all() as any[];

    const variantsByProduct = new Map<string, ProductVariant[]>();
    for (const v of vRows) {
      const list = variantsByProduct.get(v.product_id) || [];
      list.push({
        id: v.id,
        sku: v.sku,
        size: v.size,
        colorHex: v.color_hex,
        colorName: v.color_name,
        additionalPrice: v.additional_price,
        stockQuantity: v.stock_quantity,
      });
      variantsByProduct.set(v.product_id, list);
    }

    return pRows.map(p => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      brand: p.brand,
      category: p.category,
      gender: p.gender,
      description: p.description,
      basePrice: p.base_price,
      discountPercent: p.discount_percent,
      images: sanitizeProductImages(JSON.parse(p.images || '[]'), p.category),
      specifications: JSON.parse(p.specifications || '{}'),
      isDealOfTheDay: Boolean(p.is_deal_of_the_day),
      isNewArrival: Boolean(p.is_new_arrival),
      isFeatured: Boolean(p.is_featured),
      rating: p.rating,
      ratingCount: p.rating_count,
      sizeType: p.size_type,
      variants: variantsByProduct.get(p.id) || [],
    }));
  }

  public getProductById(id: string): Product | undefined {
    const p = this.store.prepare(`
      SELECT id, title, slug, brand, category, gender, description, base_price, discount_percent,
             images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
      FROM products WHERE id = ?
    `).get(id) as any;
    if (!p) return undefined;

    const vRows = this.store.prepare(`
      SELECT id, sku, size, color_hex, color_name, additional_price, stock_quantity
      FROM product_variants WHERE product_id = ?
    `).all(id) as any[];

    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      brand: p.brand,
      category: p.category,
      gender: p.gender,
      description: p.description,
      basePrice: p.base_price,
      discountPercent: p.discount_percent,
      images: sanitizeProductImages(JSON.parse(p.images || '[]'), p.category),
      specifications: JSON.parse(p.specifications || '{}'),
      isDealOfTheDay: Boolean(p.is_deal_of_the_day),
      isNewArrival: Boolean(p.is_new_arrival),
      isFeatured: Boolean(p.is_featured),
      rating: p.rating,
      ratingCount: p.rating_count,
      sizeType: p.size_type,
      variants: vRows.map(v => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        colorHex: v.color_hex,
        colorName: v.color_name,
        additionalPrice: v.additional_price,
        stockQuantity: v.stock_quantity,
      })),
    };
  }

  public queryProducts(options: ProductQueryOptions = {}): PaginatedProductsResult {
    const page = Math.max(1, Number(options.page) || 1);
    const limit = Math.max(1, Math.min(200, Number(options.limit) || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (options.category && options.category.toLowerCase() !== 'all') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(options.category);
    }

    if (options.gender && options.gender.toLowerCase() !== 'all') {
      conditions.push('(LOWER(gender) = LOWER(?) OR gender = ?)');
      params.push(options.gender, 'Unisex');
    }

    if (options.brand && options.brand.toLowerCase() !== 'all') {
      conditions.push('LOWER(brand) = LOWER(?)');
      params.push(options.brand);
    }

    if (options.search && options.search.trim()) {
      const q = `%${options.search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(title) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?)');
      params.push(q, q, q, q);
    }

    if (options.minPrice !== undefined && !isNaN(Number(options.minPrice))) {
      conditions.push('ROUND(base_price * (100 - discount_percent) / 100) >= ?');
      params.push(Number(options.minPrice));
    }

    if (options.maxPrice !== undefined && !isNaN(Number(options.maxPrice))) {
      conditions.push('ROUND(base_price * (100 - discount_percent) / 100) <= ?');
      params.push(Number(options.maxPrice));
    }

    if (options.inStock) {
      conditions.push('EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = products.id AND pv.stock_quantity > 0)');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count total matching
    const countRow = this.store.prepare(`SELECT COUNT(*) as total FROM products ${whereClause}`).get(...params) as { total: number };
    const total = countRow?.total || 0;

    // Sorting
    let orderBy = 'ORDER BY created_at DESC';
    switch (options.sortBy) {
      case 'price_asc':
        orderBy = 'ORDER BY ROUND(base_price * (100 - discount_percent) / 100) ASC';
        break;
      case 'price_desc':
        orderBy = 'ORDER BY ROUND(base_price * (100 - discount_percent) / 100) DESC';
        break;
      case 'rating':
        orderBy = 'ORDER BY rating DESC, rating_count DESC';
        break;
      case 'discount':
        orderBy = 'ORDER BY discount_percent DESC';
        break;
      case 'newest':
        orderBy = 'ORDER BY is_new_arrival DESC, created_at DESC';
        break;
      case 'popularity':
        orderBy = 'ORDER BY rating_count DESC, rating DESC';
        break;
      default:
        orderBy = 'ORDER BY is_featured DESC, created_at DESC';
        break;
    }

    // Fetch page of products
    const queryParams = [...params, limit, offset];
    const pRows = this.store.prepare(`
      SELECT id, title, slug, brand, category, gender, description, base_price, discount_percent,
             images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
      FROM products
      ${whereClause}
      ${orderBy}
      LIMIT ? OFFSET ?
    `).all(...queryParams) as any[];

    if (pRows.length === 0) {
      return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        data: [],
      };
    }

    // Fetch variants only for the current page
    const productIds = pRows.map(p => p.id);
    const placeholders = productIds.map(() => '?').join(',');
    const vRows = this.store.prepare(`
      SELECT id, product_id, sku, size, color_hex, color_name, additional_price, stock_quantity
      FROM product_variants
      WHERE product_id IN (${placeholders})
      ORDER BY id ASC
    `).all(...productIds) as any[];

    const variantsByProduct = new Map<string, ProductVariant[]>();
    for (const v of vRows) {
      const list = variantsByProduct.get(v.product_id) || [];
      list.push({
        id: v.id,
        sku: v.sku,
        size: v.size,
        colorHex: v.color_hex,
        colorName: v.color_name,
        additionalPrice: v.additional_price,
        stockQuantity: v.stock_quantity,
      });
      variantsByProduct.set(v.product_id, list);
    }

    const data: Product[] = pRows.map(p => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      brand: p.brand,
      category: p.category,
      gender: p.gender,
      description: p.description,
      basePrice: p.base_price,
      discountPercent: p.discount_percent,
      images: sanitizeProductImages(JSON.parse(p.images || '[]'), p.category),
      specifications: JSON.parse(p.specifications || '{}'),
      isDealOfTheDay: Boolean(p.is_deal_of_the_day),
      isNewArrival: Boolean(p.is_new_arrival),
      isFeatured: Boolean(p.is_featured),
      rating: p.rating,
      ratingCount: p.rating_count,
      sizeType: p.size_type,
      variants: variantsByProduct.get(p.id) || [],
    }));

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data,
    };
  }

  public saveProduct(p: Product): void {
    this.transaction(() => {
      this.store.prepare(`
        INSERT INTO products (
          id, title, slug, brand, category, gender, description, base_price, discount_percent,
          images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          slug = excluded.slug,
          brand = excluded.brand,
          category = excluded.category,
          gender = excluded.gender,
          description = excluded.description,
          base_price = excluded.base_price,
          discount_percent = excluded.discount_percent,
          images = excluded.images,
          specifications = excluded.specifications,
          is_deal_of_the_day = excluded.is_deal_of_the_day,
          is_new_arrival = excluded.is_new_arrival,
          is_featured = excluded.is_featured,
          rating = excluded.rating,
          rating_count = excluded.rating_count,
          size_type = excluded.size_type
      `).run(
        p.id,
        p.title,
        p.slug || p.id,
        p.brand,
        p.category,
        p.gender,
        p.description,
        p.basePrice,
        p.discountPercent,
        JSON.stringify(sanitizeProductImages(p.images, p.category)),
        JSON.stringify(p.specifications || {}),
        p.isDealOfTheDay ? 1 : 0,
        p.isNewArrival ? 1 : 0,
        p.isFeatured ? 1 : 0,
        p.rating ?? 4.5,
        p.ratingCount ?? 10,
        p.sizeType || 'apparel'
      );

      if (Array.isArray(p.variants)) {
        const insertV = this.store.prepare(`
          INSERT INTO product_variants (
            id, product_id, sku, size, color_hex, color_name, additional_price, stock_quantity
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            sku = excluded.sku,
            size = excluded.size,
            color_hex = excluded.color_hex,
            color_name = excluded.color_name,
            additional_price = excluded.additional_price,
            stock_quantity = excluded.stock_quantity
        `);
        for (const v of p.variants) {
          insertV.run(
            v.id,
            p.id,
            v.sku || `${p.id}-${v.size}`,
            v.size,
            v.colorHex || '#000000',
            v.colorName || 'Default',
            v.additionalPrice || 0,
            v.stockQuantity ?? 10
          );
        }
      }
    });
  }

  public updateVariantStock(productId: string, variantId: string, newStock: number): boolean {
    const res = this.store.prepare(`
      UPDATE product_variants SET stock_quantity = ? WHERE id = ? AND product_id = ?
    `).run(Math.max(0, newStock), variantId, productId);
    return res.changes > 0;
  }

  public updateProductPricing(productId: string, basePrice?: number, discountPercent?: number): boolean {
    const current = this.getProductById(productId);
    if (!current) return false;
    const finalBasePrice = basePrice !== undefined ? Math.max(1, basePrice) : current.basePrice;
    const finalDiscount = discountPercent !== undefined ? Math.max(0, Math.min(95, discountPercent)) : current.discountPercent;
    const res = this.store.prepare(`
      UPDATE products SET base_price = ?, discount_percent = ? WHERE id = ?
    `).run(finalBasePrice, finalDiscount, productId);
    return res.changes > 0;
  }

  // ─── Coupons ──────────────────────────────────────────────────────────────
  public get coupons(): Coupon[] {
    const rows = this.store.prepare('SELECT code, discount_type, discount_value, min_order_value, max_discount_amount, description FROM coupons').all() as any[];
    return rows.map(r => ({
      code: r.code,
      discountType: r.discount_type,
      discountValue: r.discount_value,
      minOrderValue: r.min_order_value,
      maxDiscountAmount: r.max_discount_amount || undefined,
      description: r.description,
    }));
  }

  public findCoupon(code: string): Coupon | undefined {
    const row = this.store.prepare('SELECT code, discount_type, discount_value, min_order_value, max_discount_amount, description FROM coupons WHERE UPPER(code) = ?').get(code.trim().toUpperCase()) as any;
    if (!row) return undefined;
    return {
      code: row.code,
      discountType: row.discount_type,
      discountValue: row.discount_value,
      minOrderValue: row.min_order_value,
      maxDiscountAmount: row.max_discount_amount || undefined,
      description: row.description,
    };
  }

  // ─── Addresses ────────────────────────────────────────────────────────────
  public get addresses(): Address[] {
    const rows = this.store.prepare('SELECT id, recipient_name, phone_number, street_address, landmark, city, state, postal_code, is_default, type FROM addresses').all() as any[];
    return rows.map(r => ({
      id: r.id,
      recipientName: r.recipient_name,
      phoneNumber: r.phone_number,
      streetAddress: r.street_address,
      landmark: r.landmark || undefined,
      city: r.city,
      state: r.state,
      postalCode: r.postal_code,
      isDefault: Boolean(r.is_default),
      type: r.type,
    }));
  }

  // ─── Orders ───────────────────────────────────────────────────────────────
  public get orders(): Order[] {
    const oRows = this.store.prepare(`
      SELECT id, order_number, user_id, subtotal_amount, discount_amount, shipping_fee, total_amount,
             coupon_code, payment_method, payment_status, order_status, razorpay_order_id, razorpay_payment_id,
             shipping_address, estimated_delivery, tracking_number, created_at
      FROM orders
      ORDER BY created_at DESC
    `).all() as any[];

    const iRows = this.store.prepare(`
      SELECT id, order_id, product_id, variant_id, product_title, brand, image, size, color_name, unit_price, quantity, total_price
      FROM order_items
      ORDER BY id ASC
    `).all() as any[];

    const itemsByOrder = new Map<string, OrderItem[]>();
    for (const i of iRows) {
      const list = itemsByOrder.get(i.order_id) || [];
      list.push({
        id: i.id,
        productId: i.product_id,
        variantId: i.variant_id,
        productTitle: i.product_title,
        brand: i.brand,
        image: i.image,
        size: i.size,
        colorName: i.color_name,
        unitPrice: i.unit_price,
        quantity: i.quantity,
        totalPrice: i.total_price,
      });
      itemsByOrder.set(i.order_id, list);
    }

    return oRows.map(o => ({
      id: o.id,
      orderNumber: o.order_number,
      userId: o.user_id || undefined,
      createdAt: o.created_at,
      shippingAddress: JSON.parse(o.shipping_address || '{}'),
      items: itemsByOrder.get(o.id) || [],
      subtotalAmount: o.subtotal_amount,
      discountAmount: o.discount_amount,
      shippingFee: o.shipping_fee,
      totalAmount: o.total_amount,
      couponCode: o.coupon_code || undefined,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      orderStatus: o.order_status,
      razorpayOrderId: o.razorpay_order_id || undefined,
      razorpayPaymentId: o.razorpay_payment_id || undefined,
      refundId: o.refund_id || undefined,
      refundAmount: o.refund_amount || undefined,
      refundStatus: o.refund_status || undefined,
      invoiceNumber: o.invoice_number || undefined,
      cancelReason: o.cancel_reason || undefined,
      returnReason: o.return_reason || undefined,
      estimatedDelivery: o.estimated_delivery || undefined,
      trackingNumber: o.tracking_number || undefined,
    }));
  }

  public getOrderById(id: string): Order | undefined {
    const o = this.store.prepare(`
      SELECT id, order_number, user_id, subtotal_amount, discount_amount, shipping_fee, total_amount,
             coupon_code, payment_method, payment_status, order_status, razorpay_order_id, razorpay_payment_id,
             shipping_address, estimated_delivery, tracking_number, cancel_reason, return_reason,
             refund_id, refund_amount, refund_status, invoice_number, created_at
      FROM orders WHERE id = ?
    `).get(id) as any;
    if (!o) return undefined;

    const items = this.store.prepare(`
      SELECT id, product_id, variant_id, product_title, brand, image, size, color_name, unit_price, quantity, total_price
      FROM order_items WHERE order_id = ?
    `).all(id) as any[];

    return {
      id: o.id,
      orderNumber: o.order_number,
      userId: o.user_id || undefined,
      createdAt: o.created_at,
      shippingAddress: JSON.parse(o.shipping_address || '{}'),
      items: items.map(i => ({
        id: i.id,
        productId: i.product_id,
        variantId: i.variant_id,
        productTitle: i.product_title,
        brand: i.brand,
        image: i.image,
        size: i.size,
        colorName: i.color_name,
        unitPrice: i.unit_price,
        quantity: i.quantity,
        totalPrice: i.total_price,
      })),
      subtotalAmount: o.subtotal_amount,
      discountAmount: o.discount_amount,
      shippingFee: o.shipping_fee,
      totalAmount: o.total_amount,
      couponCode: o.coupon_code || undefined,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      orderStatus: o.order_status,
      razorpayOrderId: o.razorpay_order_id || undefined,
      razorpayPaymentId: o.razorpay_payment_id || undefined,
      refundId: o.refund_id || undefined,
      refundAmount: o.refund_amount || undefined,
      refundStatus: o.refund_status || undefined,
      invoiceNumber: o.invoice_number || undefined,
      cancelReason: o.cancel_reason || undefined,
      returnReason: o.return_reason || undefined,
      estimatedDelivery: o.estimated_delivery || undefined,
      trackingNumber: o.tracking_number || undefined,
    };
  }

  public getOrderByRazorpayOrderId(razorpayOrderId: string): Order | undefined {
    const o = this.store.prepare(`
      SELECT id FROM orders WHERE razorpay_order_id = ?
    `).get(razorpayOrderId) as any;
    if (!o) return undefined;
    return this.getOrderById(o.id);
  }

  // ─── Pricing Engine ───────────────────────────────────────────────────────
  public quoteCart(lines: CartLine[], couponCode?: string) {
    if (!Array.isArray(lines) || lines.length === 0) return { success: false as const, error: 'Cart is empty' };
    let subtotal = 0;
    for (const line of lines) {
      const product = this.getProductById(line.productId);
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
      const coupon = this.findCoupon(couponCode);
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

  // ─── Payment & Stock Transactions ─────────────────────────────────────────

  /**
   * Phase 1B: Atomically create a PENDING order with stock reservation before Razorpay checkout.
   */
  public createPendingRazorpayOrder(params: {
    userId?: string;
    items: CartLine[];
    couponCode?: string;
    shippingAddress: Address;
    paymentMethod?: Order['paymentMethod'];
  }): { success: boolean; order?: Order; error?: string } {
    return this.transaction(() => {
      const quote = this.quoteCart(params.items, params.couponCode);
      if (!quote.success) return quote;

      // Check stock and atomically decrement to reserve
      const verifiedItems: OrderItem[] = [];
      for (const line of params.items) {
        const prod = this.getProductById(line.productId);
        const variant = prod?.variants.find(v => v.id === line.variantId);
        if (!prod || !variant) return { success: false, error: 'Product or variant not found' };
        if (variant.stockQuantity < line.quantity) {
          return { success: false, error: `Insufficient stock for ${prod.title} (${variant.size}). Available: ${variant.stockQuantity}` };
        }

        // Decrement stock
        const dec = this.store.prepare('UPDATE product_variants SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?')
          .run(line.quantity, variant.id, line.quantity);
        if (dec.changes === 0) {
          throw new Error(`Concurrent stock reservation conflict for ${prod.title} (${variant.size})`);
        }

        const unitPrice = Math.round(prod.basePrice * (1 - prod.discountPercent / 100)) + variant.additionalPrice;
        verifiedItems.push({
          id: `item-${Date.now()}-${variant.id}`,
          productId: prod.id,
          variantId: variant.id,
          productTitle: prod.title,
          brand: prod.brand,
          image: prod.images[0],
          size: variant.size,
          colorName: variant.colorName,
          unitPrice,
          quantity: line.quantity,
          totalPrice: unitPrice * line.quantity,
        });
      }

      const orderId = 'ord-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
      const orderNumber = 'FK-' + Math.floor(100000 + Math.random() * 900000);
      const deliveryDate = new Date();
      deliveryDate.setDate(deliveryDate.getDate() + 3);
      const estDeliveryStr = deliveryDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
      // Expiry window for online checkout (30 minutes)
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      this.store.prepare(`
        INSERT INTO orders (
          id, order_number, user_id, subtotal_amount, discount_amount, shipping_fee, total_amount,
          coupon_code, payment_method, payment_status, order_status, shipping_address,
          estimated_delivery, tracking_number, expires_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).run(
        orderId,
        orderNumber,
        params.userId || null,
        quote.subtotal,
        quote.discount,
        quote.shipping,
        quote.finalTotal,
        params.couponCode || null,
        params.paymentMethod || 'RAZORPAY_UPI',
        'PENDING',
        'CREATED',
        JSON.stringify(params.shippingAddress),
        estDeliveryStr,
        `DELHIVERY_FK_${Math.floor(10000000 + Math.random() * 90000000)}`,
        expiresAt
      );

      const insertItem = this.store.prepare(`
        INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_title, brand, image, size, color_name, unit_price, quantity, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of verifiedItems) {
        insertItem.run(
          item.id,
          orderId,
          item.productId,
          item.variantId,
          item.productTitle,
          item.brand,
          item.image,
          item.size,
          item.colorName,
          item.unitPrice,
          item.quantity,
          item.totalPrice
        );
      }

      const newOrder = this.getOrderById(orderId)!;
      return { success: true, order: newOrder };
    });
  }

  public attachRazorpayOrderId(orderId: string, razorpayOrderId: string): void {
    this.store.prepare(`
      UPDATE orders SET razorpay_order_id = ?, updated_at = datetime('now') WHERE id = ?
    `).run(razorpayOrderId, orderId);
  }

  /**
   * Phase 1B: Idempotently mark order PAID inside a transaction, recording payment and checking amount.
   */
  public markOrderPaid(params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    amountPaise?: number;
    currency?: string;
  }): { success: boolean; order?: Order; error?: string; code?: string; alreadyPaid?: boolean } {
    return this.transaction(() => {
      const order = this.getOrderByRazorpayOrderId(params.razorpayOrderId);
      if (!order) {
        return { success: false, error: 'Order not found for given Razorpay order ID', code: 'ORDER_NOT_FOUND' };
      }

      // Check amount and currency match
      if (params.amountPaise !== undefined && params.amountPaise !== order.totalAmount * 100) {
        return { success: false, error: 'Payment amount does not match order total', code: 'AMOUNT_MISMATCH' };
      }
      if (params.currency !== undefined && params.currency.toUpperCase() !== 'INR') {
        return { success: false, error: 'Payment currency must be INR', code: 'CURRENCY_MISMATCH' };
      }

      // If already marked PAID with the same payment id, return idempotently
      if (order.paymentStatus === 'PAID') {
        if (order.razorpayPaymentId === params.razorpayPaymentId) {
          return { success: true, order, alreadyPaid: true };
        }
        return { success: false, error: 'Order is already marked as PAID with a different payment ID', code: 'ALREADY_PAID' };
      }

      // Enforce UNIQUE payment_id constraint
      try {
        this.store.prepare(`
          INSERT INTO payments (id, order_id, razorpay_order_id, amount, currency, status, verified_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        `).run(
          params.razorpayPaymentId,
          order.id,
          params.razorpayOrderId,
          params.amountPaise || order.totalAmount * 100,
          params.currency || 'INR',
          'captured'
        );
      } catch (err: any) {
        if (String(err?.message || '').includes('UNIQUE constraint failed')) {
          return {
            success: false,
            error: 'This payment ID has already been applied to another order',
            code: 'PAYMENT_ALREADY_USED',
          };
        }
        throw err;
      }

      // Update order status to CONFIRMED and payment to PAID
      this.store.prepare(`
        UPDATE orders SET
          payment_status = 'PAID',
          order_status = 'CONFIRMED',
          razorpay_payment_id = ?,
          updated_at = datetime('now')
        WHERE id = ?
      `).run(params.razorpayPaymentId, order.id);

      const updated = this.getOrderById(order.id)!;
      return { success: true, order: updated };
    });
  }

  /**
   * For COD or direct validated orders
   */
  public lockStockAndCreateOrder(orderData: {
    userId?: string;
    items: CartLine[];
    couponCode?: string;
    shippingAddress: Address;
    paymentMethod: Order['paymentMethod'];
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  }): { success: boolean; order?: Order; error?: string } {
    return this.transaction(() => {
      const quote = this.quoteCart(orderData.items, orderData.couponCode);
      if (!quote.success) return quote;

      // 1. Verify stock availability and decrement atomically
      const verifiedItems: OrderItem[] = [];
      for (const item of orderData.items) {
        const product = this.getProductById(item.productId);
        if (!product) return { success: false, error: `Product not found` };
        const variant = product.variants.find(v => v.id === item.variantId);
        if (!variant) return { success: false, error: `Variant not found` };
        if (variant.stockQuantity < item.quantity) {
          return { success: false, error: `Insufficient stock for ${product.title} (Size: ${variant.size}). Available: ${variant.stockQuantity}` };
        }

        const dec = this.store.prepare('UPDATE product_variants SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?')
          .run(item.quantity, variant.id, item.quantity);
        if (dec.changes === 0) {
          throw new Error(`Insufficient stock for ${product.title} (${variant.size})`);
        }

        const unitPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + variant.additionalPrice;
        verifiedItems.push({
          id: `item-${Date.now()}-${variant.id}`,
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
        });
      }

      const orderId = 'ord-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
      const orderNumber = 'FK-' + Math.floor(100000 + Math.random() * 900000);
      const deliveryDate = new Date();
      deliveryDate.setDate(deliveryDate.getDate() + 3);
      const estDeliveryStr = deliveryDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

      this.store.prepare(`
        INSERT INTO orders (
          id, order_number, user_id, subtotal_amount, discount_amount, shipping_fee, total_amount,
          coupon_code, payment_method, payment_status, order_status, razorpay_order_id, razorpay_payment_id,
          shipping_address, estimated_delivery, tracking_number, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).run(
        orderId,
        orderNumber,
        orderData.userId || null,
        quote.subtotal,
        quote.discount,
        quote.shipping,
        quote.finalTotal,
        orderData.couponCode || null,
        orderData.paymentMethod,
        orderData.paymentMethod === 'COD' ? 'PENDING' : 'PAID',
        'CONFIRMED',
        orderData.razorpayOrderId || null,
        orderData.razorpayPaymentId || null,
        JSON.stringify(orderData.shippingAddress),
        estDeliveryStr,
        `DELHIVERY_FK_${Math.floor(10000000 + Math.random() * 90000000)}`
      );

      const insertItem = this.store.prepare(`
        INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_title, brand, image, size, color_name, unit_price, quantity, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of verifiedItems) {
        insertItem.run(
          item.id,
          orderId,
          item.productId,
          item.variantId,
          item.productTitle,
          item.brand,
          item.image,
          item.size,
          item.colorName,
          item.unitPrice,
          item.quantity,
          item.totalPrice
        );
      }

      this.logEvent(orderData.userId || 'unknown', 'ORDER_PLACED', {
        orderId,
        orderNumber,
        totalAmount: quote.finalTotal,
        itemsCount: verifiedItems.length,
        paymentMethod: orderData.paymentMethod,
      });

      const newOrder = this.getOrderById(orderId)!;
      return { success: true, order: newOrder };
    });
  }

  // ─── Order Cancellation & Returns ─────────────────────────────────────────
  public cancelOrder(orderId: string, userId: string, isAdmin: boolean, reason: string): { success: boolean; order?: Order; error?: string; forbidden?: boolean } {
    return this.transaction(() => {
      const order = this.getOrderById(orderId);
      if (!order) return { success: false, error: 'Order not found' };

      if (!isAdmin && order.userId !== userId) {
        return { success: false, error: 'You do not have permission to cancel this order', forbidden: true };
      }

      const cancellableStatuses: Order['orderStatus'][] = ['CREATED', 'CONFIRMED', 'PROCESSING'];
      if (!cancellableStatuses.includes(order.orderStatus)) {
        return { success: false, error: `Order cannot be cancelled in its current state (${order.orderStatus})` };
      }

      // Restock all items
      for (const item of order.items) {
        this.store.prepare('UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?')
          .run(item.quantity, item.variantId);
      }

      this.store.prepare(`
        UPDATE orders SET order_status = 'CANCELLED', cancel_reason = ?, updated_at = datetime('now') WHERE id = ?
      `).run(reason, order.id);

      const updated = this.getOrderById(order.id)!;
      return { success: true, order: updated };
    });
  }

  public requestReturn(orderId: string, userId: string, isAdmin: boolean, reason: string): { success: boolean; order?: Order; error?: string; forbidden?: boolean } {
    return this.transaction(() => {
      const order = this.getOrderById(orderId);
      if (!order) return { success: false, error: 'Order not found' };

      if (!isAdmin && order.userId !== userId) {
        return { success: false, error: 'You do not have permission to request return for this order', forbidden: true };
      }

      if (order.orderStatus !== 'DELIVERED') {
        return { success: false, error: 'Return can only be requested for delivered orders' };
      }

      this.store.prepare(`
        UPDATE orders SET order_status = 'RETURN_REQUESTED', return_reason = ?, updated_at = datetime('now') WHERE id = ?
      `).run(reason, order.id);

      const updated = this.getOrderById(order.id)!;
      return { success: true, order: updated };
    });
  }

  public updateOrderStatus(orderId: string, status: Order['orderStatus']): { success: boolean; order?: Order; error?: string } {
    return this.transaction(() => {
      const order = this.getOrderById(orderId);
      if (!order) return { success: false, error: 'Order not found' };

      const allowedTransitions = ORDER_STATUS_TRANSITIONS[order.orderStatus] || [];
      if (order.orderStatus !== status && !allowedTransitions.includes(status)) {
        return {
          success: false,
          error: `Cannot transition order status from ${order.orderStatus} to ${status}`,
        };
      }

      this.store.prepare(`
        UPDATE orders SET order_status = ?, updated_at = datetime('now') WHERE id = ?
      `).run(status, orderId);

      const updated = this.getOrderById(orderId)!;
      return { success: true, order: updated };
    });
  }

  public markOrderPaymentFailed(razorpayOrderId: string, reason?: string): { success: boolean; order?: Order } {
    return this.transaction(() => {
      const order = this.getOrderByRazorpayOrderId(razorpayOrderId);
      if (!order) return { success: false };
      if (order.paymentStatus === 'PAID') return { success: false }; // Already paid, cannot fail

      // Restock items reserved during create-order
      for (const item of order.items) {
        this.store.prepare('UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?')
          .run(item.quantity, item.variantId);
      }

      this.store.prepare(`
        UPDATE orders SET
          payment_status = 'FAILED',
          order_status = 'CANCELLED',
          cancel_reason = ?,
          updated_at = datetime('now')
        WHERE id = ?
      `).run(reason || 'Payment failed or declined', order.id);

      const updated = this.getOrderById(order.id)!;
      return { success: true, order: updated };
    });
  }

  public async processOrderRefund(orderId: string, reason?: string): Promise<{ success: boolean; order?: Order; error?: string; refund?: any }> {
    const order = this.getOrderById(orderId);
    if (!order) return { success: false, error: 'Order not found' };
    if (order.paymentStatus !== 'PAID' || !order.razorpayPaymentId) {
      return { success: false, error: 'Only paid online orders can be refunded via payment gateway' };
    }
    if (order.orderStatus === 'REFUNDED') {
      return { success: true, order };
    }

    const refundRes = await createRazorpayRefund(order.razorpayPaymentId, order.totalAmount * 100, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      reason: reason || 'Order cancellation or return',
    });

    return this.transaction(() => {
      this.store.prepare(`
        UPDATE orders SET
          order_status = 'REFUNDED',
          refund_id = ?,
          refund_amount = ?,
          refund_status = ?,
          updated_at = datetime('now')
        WHERE id = ?
      `).run(refundRes.id, Math.round(refundRes.amount / 100), refundRes.status, order.id);

      const updated = this.getOrderById(order.id)!;
      return { success: true, order: updated, refund: refundRes };
    });
  }

  /**
   * Cleanup expired PENDING orders and restock inventory
   */
  public cleanupExpiredOrders(): number {
    return this.transaction(() => {
      const expiredRows = this.store.prepare(`
        SELECT id FROM orders
        WHERE order_status = 'CREATED' AND payment_status = 'PENDING' AND payment_method != 'COD'
          AND expires_at IS NOT NULL AND expires_at < datetime('now')
      `).all() as { id: string }[];

      for (const row of expiredRows) {
        const order = this.getOrderById(row.id);
        if (order) {
          for (const item of order.items) {
            this.store.prepare('UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?')
              .run(item.quantity, item.variantId);
          }
          this.store.prepare(`
            UPDATE orders SET order_status = 'CANCELLED', cancel_reason = 'Payment window expired', updated_at = datetime('now') WHERE id = ?
          `).run(order.id);
        }
      }
      return expiredRows.length;
    });
  }

  // ─── Events, Search, Reviews ──────────────────────────────────────────────
  public logEvent(userId: string, eventType: MLEvent['eventType'], payload: Record<string, any>): MLEvent {
    const event: MLEvent = {
      id: 'evt-' + Math.random().toString(36).substring(2, 9),
      userId,
      eventType,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.store.prepare(`
      INSERT INTO events (id, user_id, event_type, payload, timestamp) VALUES (?, ?, ?, ?, ?)
    `).run(event.id, event.userId, event.eventType, JSON.stringify(event.payload), event.timestamp);
    return event;
  }

  public get events(): MLEvent[] {
    const rows = this.store.prepare('SELECT id, user_id, event_type, payload, timestamp FROM events ORDER BY timestamp DESC LIMIT 500').all() as any[];
    return rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      eventType: r.event_type,
      payload: JSON.parse(r.payload || '{}'),
      timestamp: r.timestamp,
    }));
  }

  public logSearch(query: string, resultCount: number): void {
    this.store.prepare(`
      INSERT INTO search_logs (id, query, result_count, timestamp) VALUES (?, ?, ?, datetime('now'))
    `).run('srch-' + Math.random().toString(36).substring(2, 9), query, resultCount);
  }

  public get searchLogs(): { query: string; resultCount: number; timestamp: string }[] {
    const rows = this.store.prepare('SELECT query, result_count, timestamp FROM search_logs ORDER BY timestamp DESC LIMIT 200').all() as any[];
    return rows.map(r => ({ query: r.query, resultCount: r.result_count, timestamp: r.timestamp }));
  }

  public get reviews(): Review[] {
    const rows = this.store.prepare('SELECT id, product_id, user_id, user_name, rating, comment, verified_purchase, fit_feedback, created_at FROM reviews ORDER BY created_at DESC').all() as any[];
    return rows.map(r => ({
      id: r.id,
      productId: r.product_id,
      userId: r.user_id,
      userName: r.user_name,
      rating: r.rating,
      comment: r.comment,
      verifiedPurchase: Boolean(r.verified_purchase),
      fitFeedback: r.fit_feedback,
      createdAt: r.created_at,
    }));
  }

  public addReview(review: Omit<Review, 'id' | 'createdAt'>): Review {
    const newRev: Review = {
      ...review,
      id: 'rev-' + Date.now(),
      createdAt: new Date().toISOString(),
    };
    this.store.prepare(`
      INSERT INTO reviews (id, product_id, user_id, user_name, rating, comment, verified_purchase, fit_feedback, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newRev.id,
      newRev.productId,
      newRev.userId,
      newRev.userName,
      newRev.rating,
      newRev.comment,
      newRev.verifiedPurchase ? 1 : 0,
      newRev.fitFeedback,
      newRev.createdAt
    );
    return newRev;
  }

  // ─── Chat Sessions (AI Stylist) ───────────────────────────────────────────
  public get chatSessions(): Map<string, ChatSession> {
    const rows = this.store.prepare('SELECT id, user_id, messages, created_at, updated_at FROM chat_sessions ORDER BY updated_at DESC LIMIT 50').all() as any[];
    const map = new Map<string, ChatSession>();
    for (const r of rows) {
      map.set(r.id, {
        id: r.id,
        userId: r.user_id,
        createdAt: r.created_at,
        messages: JSON.parse(r.messages || '[]'),
      });
    }
    return map;
  }

  public saveChatSession(session: ChatSession): void {
    // Cap messages to 30 recent messages
    const cappedMessages = session.messages.slice(-30);
    this.store.prepare(`
      INSERT INTO chat_sessions (id, user_id, messages, created_at, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        messages = excluded.messages,
        updated_at = datetime('now')
    `).run(session.id, session.userId, JSON.stringify(cappedMessages), session.createdAt || new Date().toISOString());
  }

  public deleteChatSession(id: string): void {
    this.store.prepare('DELETE FROM chat_sessions WHERE id = ?').run(id);
  }

  public recordPaymentVerification(paymentId: string, orderId: string): void {
    this.store.prepare(`
      INSERT INTO payments (id, order_id, razorpay_order_id, amount, currency, status, verified_at)
      VALUES (?, ?, ?, 0, 'INR', 'verified', datetime('now'))
      ON CONFLICT(id) DO NOTHING
    `).run(paymentId, orderId, orderId);
  }

  public get verifiedPayments(): { paymentId: string; orderId: string; verifiedAt: string }[] {
    const rows = this.store.prepare('SELECT id, order_id, verified_at FROM payments ORDER BY verified_at DESC LIMIT 100').all() as any[];
    return rows.map(r => ({ paymentId: r.id, orderId: r.order_id, verifiedAt: r.verified_at }));
  }

  // Compatibility no-op: persistence is immediate and transactional
  public persist(): void {
    // No-op: all operations now commit directly to SQLite tables
  }
}

export const db = new FashionKartDatabase();
