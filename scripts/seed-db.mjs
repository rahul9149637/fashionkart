import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { runMigrations } from '../server/db/migrations.ts';
import { ALL_PRODUCTS } from '../src/data/allProducts.ts';
import { INITIAL_COUPONS, INITIAL_ADDRESSES } from '../src/data/fashionData.ts';
import { sanitizeProductImages } from '../server/db/migrations.ts';

export function seedDatabase(options = {}) {
  const dbPath = path.resolve(options.dbPath || process.env.DATABASE_PATH || './data/fashionkart.sqlite');
  console.log(`Connecting to database at: ${dbPath}`);

  const store = new DatabaseSync(dbPath);

  if (options.fresh) {
    console.log('Running fresh reset (--fresh specified)...');
    store.exec('PRAGMA foreign_keys = OFF;');
    const tables = [
      'order_items', 'payments', 'reviews', 'events', 'search_logs',
      'chat_sessions', 'product_variants', 'orders', 'addresses', 'coupons',
      'products', 'users', 'schema_migrations'
    ];
    for (const t of tables) {
      store.exec(`DROP TABLE IF EXISTS ${t};`);
    }
    store.exec('PRAGMA foreign_keys = ON;');
  }

  // Ensure schema and base migrations are up to date
  runMigrations(store);

  store.exec('BEGIN TRANSACTION;');
  try {
    // 1. Seed users if not present
    const userStmt = store.prepare(
      'INSERT OR IGNORE INTO users (id, name, phone, email, role, password_hash) VALUES (?, ?, ?, ?, ?, ?)'
    );
    userStmt.run('usr-customer-1', 'Rahul Sharma', '+91 98765 43210', 'rahul.sharma@example.com', 'CUSTOMER', null);
    userStmt.run('usr-admin-1', 'FashionKart Merchant Admin', '+91 98111 22233', 'admin@fashionkart.in', 'ADMIN', null);

    // 2. Seed coupons
    const couponStmt = store.prepare(
      'INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_order_value, max_discount_amount, description) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const c of INITIAL_COUPONS) {
      couponStmt.run(c.code, c.discountType, c.discountValue, c.minOrderValue, c.maxDiscountAmount || null, c.description);
    }

    // 3. Seed products & variants
    const insertProduct = store.prepare(
      `INSERT OR REPLACE INTO products (
        id, title, slug, brand, category, gender, description, base_price, discount_percent,
        images, specifications, is_deal_of_the_day, is_new_arrival, is_featured, rating, rating_count, size_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertVariant = store.prepare(
      `INSERT OR REPLACE INTO product_variants (
        id, product_id, sku, size, color_hex, color_name, additional_price, stock_quantity
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    let productCount = 0;
    let variantCount = 0;

    for (const p of ALL_PRODUCTS) {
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
      productCount++;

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
          variantCount++;
        }
      }
    }

    // 4. Seed addresses
    const addrStmt = store.prepare(
      `INSERT OR IGNORE INTO addresses (
        id, user_id, recipient_name, phone_number, street_address, landmark, city, state, postal_code, is_default, type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const a of INITIAL_ADDRESSES) {
      addrStmt.run(a.id, 'usr-customer-1', a.recipientName, a.phoneNumber, a.streetAddress, a.landmark || null, a.city, a.state, a.postalCode, a.isDefault ? 1 : 0, a.type || 'Home');
    }

    store.exec('COMMIT;');

    const totalProducts = (store.prepare('SELECT COUNT(*) as count FROM products').get() as any).count;
    const totalVariants = (store.prepare('SELECT COUNT(*) as count FROM product_variants').get() as any).count;
    const totalCoupons = (store.prepare('SELECT COUNT(*) as count FROM coupons').get() as any).count;

    console.log(`Seeding complete:`);
    console.log(` - Products: ${totalProducts}`);
    console.log(` - Variants: ${totalVariants}`);
    console.log(` - Coupons:  ${totalCoupons}`);

    store.close();
    return { success: true, totalProducts, totalVariants, totalCoupons };
  } catch (err) {
    store.exec('ROLLBACK;');
    store.close();
    throw err;
  }
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('seed-db.mjs')) {
  const isFresh = process.argv.includes('--fresh');
  seedDatabase({ fresh: isFresh });
}
