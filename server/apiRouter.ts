import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db } from './db.ts';
import { checkPincodeServiceability } from './services/shipping.ts';
import { createRazorpayOrder, getRazorpayKeyId, verifyRazorpaySignature } from './services/razorpay.ts';
import { chatWithAIStylist, stylistTools } from './services/geminiStylist.ts';
import { Product } from '../src/data/fashionData.ts';
import { authenticate, AuthenticatedRequest, createSession, ensureConfiguredAccounts, hashPassword, publicUser, requireRole, verifyPassword } from './auth.ts';

export const apiRouter = express.Router();

apiRouter.use(express.json());
ensureConfiguredAccounts();

// ─── Simple in-memory rate limiter ───────────────────────────────────────────
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = rateLimitStore.get(key);
    if (!entry || now > entry.resetAt) {
      rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      res.statusCode = 429;
      if (typeof (res as any).json === 'function') {
        (res as any).json({ success: false, error: 'Too many requests. Please try again later.' });
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: false, error: 'Too many requests. Please try again later.' }));
      }
      return;
    }
    return next();
  };
}

// -------------------------------------------------------------
// 1. AUTHENTICATION & SESSIONS (Section 3.2 in PDF)
// -------------------------------------------------------------
apiRouter.get('/auth/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  res.json({ success: true, user: publicUser(req.authUser!) });
});

apiRouter.post('/auth/register', rateLimit(10, 60_000), (req: Request, res: Response) => {
  const { name, phone, email, password } = req.body;
  if (!name || !phone || !email || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ success: false, error: 'Name, phone, email, and an 8-character password are required' });
  }
  if (db.users.some(user => user.phone === phone || user.email.toLowerCase() === String(email).toLowerCase())) {
    return res.status(409).json({ success: false, error: 'An account with that phone or email already exists' });
  }
  const user = {
    id: 'usr-' + Date.now(),
    name: String(name).trim(),
    phone: String(phone).trim(),
    email: String(email).trim().toLowerCase(),
    role: 'CUSTOMER' as const,
    passwordHash: hashPassword(password),
  };
  db.users.unshift(user);
  db.persist();
  res.status(201).json({ success: true, user: publicUser(user), token: createSession(user) });
});

apiRouter.post('/auth/login', rateLimit(15, 60_000), (req: Request, res: Response) => {
  const { phone, email, password } = req.body;
  const identity = String(phone || email || '').trim().toLowerCase();
  const user = db.users.find(candidate => candidate.phone.toLowerCase() === identity || candidate.email.toLowerCase() === identity);
  if (!user || !user.passwordHash || typeof password !== 'string' || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  res.json({ success: true, user: publicUser(user), token: createSession(user) });
});

// -------------------------------------------------------------
// 2. PRODUCT CATALOG & INVENTORY (Section 3.1 & 3.4 in PDF)
// -------------------------------------------------------------
apiRouter.get('/products', (req: Request, res: Response) => {
  const query = req.query || {};
  const { category, gender, search, page = 1, limit = 20 } = query;
  let list = [...db.products];

  if (category) {
    list = list.filter(p => p.category.toLowerCase() === String(category).toLowerCase());
  }
  if (gender) {
    list = list.filter(p => p.gender.toLowerCase() === String(gender).toLowerCase() || p.gender === 'Unisex');
  }
  if (search) {
    const q = String(search).toLowerCase();
    list = list.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
    db.searchLogs.unshift({ query: String(search), resultCount: list.length, timestamp: new Date().toISOString() });
    db.persist();
  }

  const startIndex = (Number(page) - 1) * Number(limit);
  const paginated = list.slice(startIndex, startIndex + Number(limit));

  res.json({
    success: true,
    total: list.length,
    page: Number(page),
    limit: Number(limit),
    data: paginated,
  });
});

apiRouter.get('/products/:id', (req: Request, res: Response) => {
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
  // Log event without blocking on auth — best-effort
  const token = req.header('authorization')?.replace('Bearer ', '') || '';
  db.logEvent(token ? 'authenticated' : 'anonymous', 'VIEW_PRODUCT', { productId: product.id, title: product.title });
  res.json({ success: true, product });
});

// Admin: Add new product (Section 3.4 in PDF)
apiRouter.post('/products', authenticate, requireRole('ADMIN', 'MERCHANT'), (req: Request, res: Response) => {
  const newProduct: Product = {
    ...req.body,
    id: 'prod-' + Date.now(),
    rating: req.body.rating || 4.5,
    ratingCount: req.body.ratingCount || 12,
  };
  db.products.unshift(newProduct);
  db.persist();
  res.status(201).json({ success: true, product: newProduct });
});

// Admin: Update variant stock
apiRouter.patch('/products/:id/stock', authenticate, requireRole('ADMIN', 'MERCHANT'), (req: Request, res: Response) => {
  const { variantId, newStock } = req.body;
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
  const variant = product.variants.find(v => v.id === variantId);
  if (!variant) return res.status(404).json({ success: false, error: 'Variant not found' });

  variant.stockQuantity = Number(newStock);
  db.persist();
  res.json({ success: true, variant, product });
});

// Admin: Update pricing & discount
apiRouter.patch('/products/:id/pricing', authenticate, requireRole('ADMIN', 'MERCHANT'), (req: Request, res: Response) => {
  const { basePrice, discountPercent } = req.body;
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, error: 'Product not found' });

  if (basePrice !== undefined) product.basePrice = Number(basePrice);
  if (discountPercent !== undefined) product.discountPercent = Number(discountPercent);

  db.persist();
  res.json({ success: true, product });
});

// -------------------------------------------------------------
// 3. SERVER-SIDE COUPON VALIDATION (Section 3.2 in PDF)
// -------------------------------------------------------------
apiRouter.post('/coupons/validate', (req: Request, res: Response) => {
  const { code, subtotal } = req.body;
  const coupon = db.coupons.find(c => c.code.toUpperCase() === String(code).trim().toUpperCase());

  if (!coupon) {
    return res.status(400).json({ success: false, message: 'Invalid coupon code' });
  }

  if (Number(subtotal) < coupon.minOrderValue) {
    return res.status(400).json({
      success: false,
      message: `Minimum order value for ${coupon.code} is ₹${coupon.minOrderValue}. Add more items!`,
    });
  }

  let discountAmount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
      discountAmount = coupon.maxDiscountAmount;
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  res.json({
    success: true,
    coupon,
    discountAmount,
    message: `Applied ${coupon.code}! You saved ₹${discountAmount}.`,
  });
});

// -------------------------------------------------------------
// 4. SHIPPING & PINCODE CHECK (Section 3.3 in PDF)
// -------------------------------------------------------------
apiRouter.post('/shipping/check-pincode', (req: Request, res: Response) => {
  const { pincode } = req.body;
  const result = checkPincodeServiceability(String(pincode || ''));
  res.json({ success: true, data: result });
});

// -------------------------------------------------------------
// 5. RAZORPAY ORDERS & VERIFICATION (Section 3.3 in PDF)
// -------------------------------------------------------------
apiRouter.post('/payments/razorpay/create-order', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const { items, couponCode, receiptId } = req.body;
  const quote = db.quoteCart(items, couponCode);
  if (!quote.success) return res.status(400).json({ success: false, error: quote.error });
  try {
    const order = await createRazorpayOrder(quote.finalTotal, receiptId);
    res.json({ success: true, keyId: getRazorpayKeyId(), order, quote });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create payment order';
    res.status(503).json({ success: false, error: message });
  }
});

apiRouter.post('/payments/razorpay/verify', (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!isValid) {
    return res.status(400).json({ success: false, error: 'Cryptographic signature verification failed' });
  }
  db.recordPaymentVerification(razorpay_payment_id, razorpay_order_id);
  res.json({ success: true, message: 'Payment verified successfully' });
});

// Razorpay Webhook — handles payment.captured / order.paid server-side events
// so orders are confirmed even if the browser closes before the client callback fires.
apiRouter.post('/payments/razorpay/webhook', express.raw({ type: 'application/json' }), (req: Request, res: Response) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    // Webhook secret not configured — acknowledge to prevent Razorpay retries
    return res.status(200).json({ success: true, note: 'Webhook secret not configured' });
  }
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  if (!signature) {
    return res.status(400).json({ success: false, error: 'Missing webhook signature' });
  }
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  const expectedSig = crypto.createHmac('sha256', webhookSecret).update(body).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(expectedSig, 'hex'), Buffer.from(signature.padEnd(expectedSig.length, '0').slice(0, expectedSig.length), 'hex').slice(0, expectedSig.length))) {
    return res.status(400).json({ success: false, error: 'Invalid webhook signature' });
  }
  let event: Record<string, any>;
  try {
    event = JSON.parse(body.toString());
  } catch {
    return res.status(400).json({ success: false, error: 'Invalid JSON payload' });
  }
  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const payment = event.payload?.payment?.entity;
    const orderId = payment?.order_id;
    const paymentId = payment?.id;
    if (orderId && paymentId) {
      db.recordPaymentVerification(paymentId, orderId);
      // Mark matching pending order as PAID if it exists
      const matchingOrder = db.orders.find(o => o.razorpayOrderId === orderId && o.paymentStatus === 'PENDING');
      if (matchingOrder) {
        matchingOrder.paymentStatus = 'PAID';
        matchingOrder.razorpayPaymentId = paymentId;
        db.persist();
      }
    }
  }
  res.status(200).json({ success: true });
});

// -------------------------------------------------------------
// 6. ORDERS & STOCK LOCKING TRANSACTIONS (Section 3.1 & Phase 2)
// -------------------------------------------------------------
apiRouter.get('/orders', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const orders = req.authUser!.role === 'ADMIN' || req.authUser!.role === 'MERCHANT'
    ? db.orders
    : db.orders.filter(order => order.userId === req.authUser!.id);
  res.json({ success: true, orders });
});

apiRouter.post('/orders', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const result = db.lockStockAndCreateOrder({ ...req.body, userId: req.authUser!.id });
  if (!result.success) {
    return res.status(400).json({ success: false, error: result.error });
  }
  res.status(201).json({ success: true, order: result.order });
});

apiRouter.patch('/orders/:id/status', authenticate, requireRole('ADMIN', 'MERCHANT'), (req: Request, res: Response) => {
  const { status } = req.body;
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
  order.orderStatus = status;
  db.persist();
  res.json({ success: true, order });
});

// -------------------------------------------------------------
// 7. GEMINI AI FASHION STYLIST & TOOLS (Section 4.1 in PDF)
// -------------------------------------------------------------
apiRouter.post('/ai/stylist', async (req: Request, res: Response) => {
  const { message, sessionId } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, error: 'Message cannot be empty' });
  }

  const response = await chatWithAIStylist(message, sessionId);
  res.json({ success: true, ...response });
});

// AI Semantic Search
apiRouter.post('/ai/semantic-search', (req: Request, res: Response) => {
  const { query } = req.body;
  const results = stylistTools.search_products({ query });
  res.json({ success: true, results });
});

// -------------------------------------------------------------
// 8. ML EVENT LOGGING (Section 4.6 in PDF)
// -------------------------------------------------------------
apiRouter.post('/events', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const { eventType, payload = {} } = req.body;
  const event = db.logEvent(req.authUser!.id, eventType, payload);
  db.persist();
  res.status(201).json({ success: true, event });
});

apiRouter.get('/events', authenticate, requireRole('ADMIN', 'MERCHANT'), (req: Request, res: Response) => {
  res.json({ success: true, total: db.events.length, events: db.events.slice(0, 50) });
});

// -------------------------------------------------------------
// 9. REVIEWS & RATINGS (Section 3.4 in PDF)
// -------------------------------------------------------------
apiRouter.get('/reviews/:productId', (req: Request, res: Response) => {
  const reviews = db.reviews.filter(r => r.productId === req.params.productId);
  res.json({ success: true, reviews });
});

apiRouter.post('/reviews', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const { productId, rating, comment, fitFeedback = 'True to Size' } = req.body;
  const review = {
    id: 'rev-' + Date.now(),
    productId,
    userId: req.authUser!.id,
    userName: req.authUser!.name,
    rating: Number(rating) || 5,
    comment: comment || '',
    verifiedPurchase: true,
    fitFeedback,
    createdAt: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  db.persist();
  res.status(201).json({ success: true, review });
});

// =============================================================
// 10. FLIPKART LIVE CATALOG — Real-Time Product Data API
// =============================================================
import {
  getSubCategories,
  getProductsByCategory,
  getProductDetails,
  normalizeFlipkartProduct,
  FLIPKART_CATEGORIES,
  clearFlipkartCache,
  getCacheStats,
} from './services/flipkartApi.ts';

// GET /api/flipkart/categories — list all importable categories
apiRouter.get('/flipkart/categories', (_req: Request, res: Response) => {
  res.json({ success: true, categories: FLIPKART_CATEGORIES });
});

// GET /api/flipkart/sub-categories?categoryId=clo
apiRouter.get('/flipkart/sub-categories', async (req: Request, res: Response) => {
  const { categoryId = 'clo' } = req.query || {};
  try {
    const data = await getSubCategories(String(categoryId));
    res.json({ success: true, data });
  } catch (error) {
    res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'API error' });
  }
});

// GET /api/flipkart/search?categoryId=clo/ash&page=1
apiRouter.get('/flipkart/search', async (req: Request, res: Response) => {
  const { categoryId = 'clo/ash', page = '1' } = req.query || {};
  try {
    const data = await getProductsByCategory(String(categoryId), Number(page));
    res.json({ success: true, data });
  } catch (error) {
    res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'API error' });
  }
});

// GET /api/flipkart/product?url=<flipkart_product_url>
apiRouter.get('/flipkart/product', async (req: Request, res: Response) => {
  const { url } = req.query || {};
  if (!url) return res.status(400).json({ success: false, error: 'url query param is required' });
  try {
    const data = await getProductDetails(String(url));
    res.json({ success: true, data });
  } catch (error) {
    res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'API error' });
  }
});

// POST /api/flipkart/sync — Import products from one category
apiRouter.post('/flipkart/sync', authenticate, requireRole('ADMIN', 'MERCHANT'), async (req: AuthenticatedRequest, res: Response) => {
  const { categoryId = 'clo/ash', page = 1, maxProducts = 20 } = req.body;
  const catMeta = FLIPKART_CATEGORIES.find(c => c.id === categoryId) || FLIPKART_CATEGORIES[0];

  try {
    const data = await getProductsByCategory(String(categoryId), Number(page));

    // Response shape: { success, data: [...products] }
    const rawProducts: any[] =
      data?.data  ||
      data?.products ||
      data?.results  ||
      (Array.isArray(data) ? data : []);

    if (rawProducts.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No products returned from Flipkart for this category',
        rawKeys: Object.keys(data || {}),
      });
    }

    const imported: { id: string; title: string; price: number }[] = [];
    const skipped: string[] = [];

    for (const raw of rawProducts.slice(0, Number(maxProducts))) {
      try {
        const normalized = normalizeFlipkartProduct(raw, catMeta);
        if (!db.products.find(p => p.id === normalized.id)) {
          db.products.unshift(normalized);
          imported.push({ id: normalized.id, title: normalized.title, price: normalized.basePrice });
        } else {
          skipped.push(normalized.id);
        }
      } catch (normErr) {
        skipped.push(`err:${normErr instanceof Error ? normErr.message : 'unknown'}`);
      }
    }

    db.persist();
    res.json({
      success: true,
      message: `Imported ${imported.length} products from Flipkart (${skipped.length} duplicates skipped)`,
      imported,
      skipped,
      totalProductsNow: db.products.length,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: error instanceof Error ? error.message : 'Flipkart API sync failed',
    });
  }
});

// POST /api/flipkart/sync-all — Sync all categories
apiRouter.post('/flipkart/sync-all', authenticate, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  const { maxPerCategory = 10 } = req.body;
  const results: Record<string, any> = {};

  for (const cat of FLIPKART_CATEGORIES) {
    try {
      const data = await getProductsByCategory(cat.id, 1);
      const rawProducts: any[] = data?.data || data?.products || data?.results || [];
      let importedCount = 0;
      for (const raw of rawProducts.slice(0, Number(maxPerCategory))) {
        try {
          const normalized = normalizeFlipkartProduct(raw, cat);
          if (!db.products.find(p => p.id === normalized.id)) {
            db.products.unshift(normalized);
            importedCount++;
          }
        } catch { /* skip bad record */ }
      }
      results[cat.id] = { label: cat.label, imported: importedCount };
    } catch (err) {
      results[cat.id] = { label: cat.label, error: err instanceof Error ? err.message : 'failed' };
    }
  }

  db.persist();
  const totalImported = Object.values(results).reduce((s: number, r: any) => s + (r.imported || 0), 0);
  res.json({
    success: true,
    message: `Sync complete — ${totalImported} new products imported across all categories`,
    results,
    totalProductsNow: db.products.length,
  });
});

// DELETE /api/flipkart/cache — clear cache
apiRouter.delete('/flipkart/cache', authenticate, requireRole('ADMIN', 'MERCHANT'), (_req: Request, res: Response) => {
  clearFlipkartCache();
  res.json({ success: true, message: 'Flipkart API cache cleared' });
});

// GET /api/flipkart/cache — cache stats
apiRouter.get('/flipkart/cache', authenticate, requireRole('ADMIN', 'MERCHANT'), (_req: Request, res: Response) => {
  res.json({ success: true, ...getCacheStats() });
});

// (Flipkart routes defined above at line 10.)
