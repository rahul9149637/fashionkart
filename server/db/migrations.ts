import type { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './schema.ts';
import { DEMO_PRODUCTS } from '../../src/data/demoCatalog.ts';
import { INITIAL_COUPONS, INITIAL_ADDRESSES, INITIAL_ORDERS, Product, Coupon, Address, Order } from '../../src/data/fashionData.ts';
import type { User, Review, MLEvent } from '../db.ts';

const CATEGORY_IMAGES: Record<string, string[]> = {
  Sneakers: [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80',
    'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&q=80',
    'https://images.unsplash.com/photo-1584735175315-9d5df23f7c94?w=800&q=80',
    'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&q=80',
  ],
  Footwear: [
    'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=800&q=80',
    'https://images.unsplash.com/photo-1510771463146-e89e6e86560e?w=800&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
    'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=800&q=80',
  ],
  'Ethnic Wear': [
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=800&q=80',
    'https://images.unsplash.com/photo-1622219970926-23f98ab9e26e?w=800&q=80',
    'https://images.unsplash.com/photo-1621184455862-c163dfb30e0f?w=800&q=80',
    'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&q=80',
  ],
  'Casual Wear': [
    'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&q=80',
    'https://images.unsplash.com/photo-1548126032-079a0fb0099d?w=800&q=80',
    'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?w=800&q=80',
    'https://images.unsplash.com/photo-1594938298603-c8148c4b4f3e?w=800&q=80',
  ],
  Men: [
    'https://images.unsplash.com/photo-1529391759892-0499dc5e24f7?w=800&q=80',
    'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&q=80',
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&q=80',
    'https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=800&q=80',
  ],
  Women: [
    'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80',
    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80',
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=80',
  ],
  Accessories: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
  ],
};

function isReliableImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('/')) return false;
  if (url.startsWith('blob:')) return false;
  if (url.startsWith('data:')) return false;
  if (url.includes('rukminim') || url.includes('flixcart.com')) return false;
  return url.startsWith('http');
}

export function sanitizeProductImages(images: string[], category: string): string[] {
  const good = (Array.isArray(images) ? images : []).filter(isReliableImageUrl);
  if (good.length >= 1) return good;
  const pool = CATEGORY_IMAGES[category] || CATEGORY_IMAGES['Women'];
  return [pool[0], pool[1] || pool[0]];
}

export function runMigrations(store: DatabaseSync): void {
  store.exec('PRAGMA foreign_keys = ON;');
  store.exec('PRAGMA journal_mode = WAL;');
  store.exec('PRAGMA busy_timeout = 5000;');
  store.exec('PRAGMA synchronous = NORMAL;');
  store.exec(SCHEMA_SQL);

  const appliedStmt = store.prepare('SELECT version FROM schema_migrations WHERE version = ?');
  const hasVersion1 = appliedStmt.get(1);

  if (!hasVersion1) {
    store.exec('BEGIN TRANSACTION;');
    try {
      // Check if legacy table exists
      const legacyTableCheck = store.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='fashionkart_state'"
      ).get() as { name?: string } | undefined;

      if (legacyTableCheck?.name) {
        // One-time import from legacy JSON blob
        importLegacyState(store);
        // Rename or drop legacy table so it is archived
        store.exec('DROP TABLE fashionkart_state;');
      } else {
        // Fresh database: check if products exist, seed if empty
        const countRow = store.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
        if (countRow.count === 0) {
          seedInitialData(store);
        }
      }

      store.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(
        1,
        '001_normalized_tables_and_legacy_import'
      );

      store.exec('COMMIT;');
    } catch (err) {
      store.exec('ROLLBACK;');
      throw err;
    }
  }

  const hasVersion2 = appliedStmt.get(2);
  if (!hasVersion2) {
    store.exec('BEGIN TRANSACTION;');
    try {
      const tableInfo = store.prepare('PRAGMA table_info(orders)').all() as { name: string }[];
      const columnNames = tableInfo.map(c => c.name);
      if (!columnNames.includes('refund_id')) {
        store.exec('ALTER TABLE orders ADD COLUMN refund_id TEXT;');
      }
      if (!columnNames.includes('refund_amount')) {
        store.exec('ALTER TABLE orders ADD COLUMN refund_amount INTEGER;');
      }
      if (!columnNames.includes('refund_status')) {
        store.exec('ALTER TABLE orders ADD COLUMN refund_status TEXT;');
      }
      if (!columnNames.includes('invoice_number')) {
        store.exec('ALTER TABLE orders ADD COLUMN invoice_number TEXT;');
      }
      store.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(
        2,
        '002_orders_refund_and_invoice_columns'
      );
      store.exec('COMMIT;');
    } catch (err) {
      store.exec('ROLLBACK;');
      throw err;
    }
  }
}

function importLegacyState(store: DatabaseSync): void {
  const read = store.prepare('SELECT value FROM fashionkart_state WHERE collection = ?');

  // 1. Users
  const usersRow = read.get('users') as { value?: string } | undefined;
  if (usersRow?.value) {
    const users: User[] = JSON.parse(usersRow.value);
    const insertUser = store.prepare(
      'INSERT OR IGNORE INTO users (id, name, phone, email, role, password_hash) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const u of users) {
      insertUser.run(u.id, u.name, u.phone, u.email, u.role, u.passwordHash || null);
    }
  }

  // 2. Coupons
  const couponsRow = read.get('coupons') as { value?: string } | undefined;
  const coupons: Coupon[] = couponsRow?.value ? JSON.parse(couponsRow.value) : INITIAL_COUPONS;
  const insertCoupon = store.prepare(
    'INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_order_value, max_discount_amount, description) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const c of coupons) {
    insertCoupon.run(c.code, c.discountType, c.discountValue, c.minOrderValue, c.maxDiscountAmount || null, c.description);
  }

  // 3. Products & Variants
  const productsRow = read.get('products') as { value?: string } | undefined;
  const products: Product[] = productsRow?.value ? JSON.parse(productsRow.value) : DEMO_PRODUCTS;
  const insertProduct = store.prepare(
    `INSERT OR IGNORE INTO products (
      id, title, slug, brand, category, gender, description, base_price, discount_percent,
      images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertVariant = store.prepare(
    `INSERT OR IGNORE INTO product_variants (
      id, product_id, sku, size, color_hex, color_name, additional_price, stock_quantity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const p of products) {
    const sanitizedImages = sanitizeProductImages(p.images, p.category);
    insertProduct.run(
      p.id,
      p.title,
      p.slug || p.id,
      p.brand,
      p.category,
      p.gender,
      p.description,
      p.basePrice,
      p.discountPercent,
      JSON.stringify(sanitizedImages),
      JSON.stringify(p.specifications || {}),
      p.isDealOfTheDay ? 1 : 0,
      p.isNewArrival ? 1 : 0,
      p.isFeatured ? 1 : 0,
      p.rating ?? 4.5,
      p.ratingCount ?? 10,
      p.sizeType || 'apparel'
    );

    if (Array.isArray(p.variants)) {
      for (const v of p.variants) {
        insertVariant.run(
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
  }

  // 4. Addresses
  const addressesRow = read.get('addresses') as { value?: string } | undefined;
  if (addressesRow?.value) {
    const addresses: Address[] = JSON.parse(addressesRow.value);
    const insertAddr = store.prepare(
      `INSERT OR IGNORE INTO addresses (
        id, user_id, recipient_name, phone_number, street_address, landmark, city, state, postal_code, is_default, type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const a of addresses) {
      insertAddr.run(
        a.id,
        null,
        a.recipientName,
        a.phoneNumber,
        a.streetAddress,
        a.landmark || null,
        a.city,
        a.state,
        a.postalCode,
        a.isDefault ? 1 : 0,
        a.type || 'Home'
      );
    }
  }

  // 5. Orders & Order Items
  const ordersRow = read.get('orders') as { value?: string } | undefined;
  if (ordersRow?.value) {
    const orders: Order[] = JSON.parse(ordersRow.value);
    const insertOrder = store.prepare(
      `INSERT OR IGNORE INTO orders (
        id, order_number, user_id, subtotal_amount, discount_amount, shipping_fee, total_amount,
        coupon_code, payment_method, payment_status, order_status, razorpay_order_id, razorpay_payment_id,
        shipping_address, estimated_delivery, tracking_number, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertItem = store.prepare(
      `INSERT OR IGNORE INTO order_items (
        id, order_id, product_id, variant_id, product_title, brand, image, size, color_name, unit_price, quantity, total_price
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const o of orders) {
      insertOrder.run(
        o.id,
        o.orderNumber,
        o.userId || null,
        o.subtotalAmount,
        o.discountAmount || 0,
        o.shippingFee || 0,
        o.totalAmount,
        o.couponCode || null,
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.razorpayOrderId || null,
        o.razorpayPaymentId || null,
        JSON.stringify(o.shippingAddress),
        o.estimatedDelivery || null,
        o.trackingNumber || null,
        o.createdAt || new Date().toISOString()
      );

      if (Array.isArray(o.items)) {
        for (const item of o.items) {
          insertItem.run(
            item.id || `item-${Date.now()}-${item.variantId}`,
            o.id,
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
      }
    }
  }

  // 6. Reviews
  const reviewsRow = read.get('reviews') as { value?: string } | undefined;
  if (reviewsRow?.value) {
    const reviews: Review[] = JSON.parse(reviewsRow.value);
    const insertReview = store.prepare(
      `INSERT OR IGNORE INTO reviews (
        id, product_id, user_id, user_name, rating, comment, verified_purchase, fit_feedback, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of reviews) {
      insertReview.run(
        r.id,
        r.productId,
        r.userId,
        r.userName,
        r.rating,
        r.comment,
        r.verifiedPurchase ? 1 : 0,
        r.fitFeedback,
        r.createdAt
      );
    }
  }

  // 7. Verified Payments
  const paymentsRow = read.get('verifiedPayments') as { value?: string } | undefined;
  if (paymentsRow?.value) {
    const payments: { paymentId: string; orderId: string; verifiedAt: string }[] = JSON.parse(paymentsRow.value);
    const insertPayment = store.prepare(
      `INSERT OR IGNORE INTO payments (
        id, order_id, razorpay_order_id, amount, currency, status, verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of payments) {
      insertPayment.run(
        p.paymentId,
        p.orderId,
        p.orderId,
        0,
        'INR',
        'captured',
        p.verifiedAt
      );
    }
  }

  // 8. Events
  const eventsRow = read.get('events') as { value?: string } | undefined;
  if (eventsRow?.value) {
    const events: MLEvent[] = JSON.parse(eventsRow.value);
    const insertEvent = store.prepare(
      `INSERT OR IGNORE INTO events (id, user_id, event_type, payload, timestamp) VALUES (?, ?, ?, ?, ?)`
    );
    for (const e of events) {
      insertEvent.run(e.id, e.userId, e.eventType, JSON.stringify(e.payload), e.timestamp);
    }
  }
}

function seedInitialData(store: DatabaseSync): void {
  // 1. Initial Users
  const insertUser = store.prepare(
    'INSERT OR IGNORE INTO users (id, name, phone, email, role, password_hash) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertUser.run('usr-customer-1', 'Rahul Sharma', '+91 98765 43210', 'rahul.sharma@example.com', 'CUSTOMER', null);
  insertUser.run('usr-admin-1', 'FashionKart Merchant Admin', '+91 98111 22233', 'admin@fashionkart.in', 'ADMIN', null);

  // 2. Initial Coupons
  const insertCoupon = store.prepare(
    'INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_order_value, max_discount_amount, description) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const c of INITIAL_COUPONS) {
    insertCoupon.run(c.code, c.discountType, c.discountValue, c.minOrderValue, c.maxDiscountAmount || null, c.description);
  }

  // 3. Products & Variants
  const insertProduct = store.prepare(
    `INSERT OR IGNORE INTO products (
      id, title, slug, brand, category, gender, description, base_price, discount_percent,
      images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertVariant = store.prepare(
    `INSERT OR IGNORE INTO product_variants (
      id, product_id, sku, size, color_hex, color_name, additional_price, stock_quantity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const p of DEMO_PRODUCTS) {
    const sanitizedImages = sanitizeProductImages(p.images, p.category);
    insertProduct.run(
      p.id,
      p.title,
      p.slug || p.id,
      p.brand,
      p.category,
      p.gender,
      p.description,
      p.basePrice,
      p.discountPercent,
      JSON.stringify(sanitizedImages),
      JSON.stringify(p.specifications || {}),
      p.isDealOfTheDay ? 1 : 0,
      p.isNewArrival ? 1 : 0,
      p.isFeatured ? 1 : 0,
      p.rating ?? 4.5,
      p.ratingCount ?? 10,
      p.sizeType || 'apparel'
    );

    if (Array.isArray(p.variants)) {
      for (const v of p.variants) {
        insertVariant.run(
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
  }

  // 4. Initial Addresses
  const insertAddr = store.prepare(
    `INSERT OR IGNORE INTO addresses (
      id, user_id, recipient_name, phone_number, street_address, landmark, city, state, postal_code, is_default, type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const a of INITIAL_ADDRESSES) {
    insertAddr.run(
      a.id,
      'usr-customer-1',
      a.recipientName,
      a.phoneNumber,
      a.streetAddress,
      a.landmark || null,
      a.city,
      a.state,
      a.postalCode,
      a.isDefault ? 1 : 0,
      a.type || 'Home'
    );
  }

  // 5. Initial Orders
  const insertOrder = store.prepare(
    `INSERT OR IGNORE INTO orders (
      id, order_number, user_id, subtotal_amount, discount_amount, shipping_fee, total_amount,
      coupon_code, payment_method, payment_status, order_status, razorpay_order_id, razorpay_payment_id,
      shipping_address, estimated_delivery, tracking_number, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertItem = store.prepare(
    `INSERT OR IGNORE INTO order_items (
      id, order_id, product_id, variant_id, product_title, brand, image, size, color_name, unit_price, quantity, total_price
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const o of INITIAL_ORDERS) {
    insertOrder.run(
      o.id,
      o.orderNumber,
      'usr-customer-1',
      o.subtotalAmount,
      o.discountAmount || 0,
      o.shippingFee || 0,
      o.totalAmount,
      o.couponCode || null,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.razorpayOrderId || null,
      o.razorpayPaymentId || null,
      JSON.stringify(o.shippingAddress),
      o.estimatedDelivery || null,
      o.trackingNumber || null,
      o.createdAt || new Date().toISOString()
    );

    if (Array.isArray(o.items)) {
      for (const item of o.items) {
        insertItem.run(
          item.id || `item-${Date.now()}-${item.variantId}`,
          o.id,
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
    }
  }

  // 6. Initial Reviews
  const insertReview = store.prepare(
    `INSERT OR IGNORE INTO reviews (
      id, product_id, user_id, user_name, rating, comment, verified_purchase, fit_feedback, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertReview.run(
    'rev-1',
    'prod-sneakers-1',
    'usr-customer-1',
    'Rahul Sharma',
    5,
    'Super comfortable sneakers! SoftFoam cushioning is great for daily commute. Fits true to UK size.',
    1,
    'True to Size',
    new Date(Date.now() - 5 * 86400000).toISOString()
  );
  insertReview.run(
    'rev-2',
    'prod-jacket-1',
    'usr-customer-1',
    'Ananya Roy',
    4,
    'High quality denim, sturdy buttons. Looks premium paired with sneakers.',
    1,
    'True to Size',
    new Date(Date.now() - 2 * 86400000).toISOString()
  );
}
