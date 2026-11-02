import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db } from './db.ts';
import { assertRuntimeEnv } from './env.ts';
import { JSON_BODY_LIMIT, WEBHOOK_BODY_LIMIT } from './http.ts';
import { checkPincodeServiceability } from './services/shipping.ts';
import { createRazorpayOrder, getRazorpayKeyId, verifyRazorpaySignature } from './services/razorpay.ts';
import { chatWithAIStylist, stylistTools } from './services/geminiStylist.ts';
import { sendOrderConfirmationEmail, renderInvoiceHtml } from './services/emailService.ts';
import { requestLogger } from './logger.ts';
import { errorTracker } from './errorTracker.ts';
import { Product } from '../src/data/fashionData.ts';
import { authenticate, AuthenticatedRequest, createSession, ensureConfiguredAccounts, hashPassword, publicUser, requireRole, verifyPassword } from './auth.ts';
import {
  aiSemanticSearchSchema,
  aiStylistSchema,
  cancelOrderSchema,
  couponValidationSchema,
  createPaymentOrderSchema,
  eventSchema,
  flipkartSyncAllSchema,
  flipkartSyncSchema,
  loginSchema,
  orderSchema,
  orderStatusSchema,
  pincodeSchema,
  pricingUpdateSchema,
  productSchema,
  registerSchema,
  returnOrderSchema,
  reviewSchema,
  stockUpdateSchema,
  validateBody,
  verifyPaymentSchema,
  webhookEventSchema,
} from './validation.ts';

assertRuntimeEnv();

export const apiRouter = express.Router();

apiRouter.use(requestLogger);

const jsonParser = express.json({ limit: JSON_BODY_LIMIT });
apiRouter.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path.endsWith('/payments/razorpay/webhook')) return next();
  return jsonParser(req, res, next);
});
ensureConfiguredAccounts();

// ─── Simple in-memory rate limiter ───────────────────────────────────────────
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number, keyFor?: (req: Request) => string | undefined) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = keyFor?.(req) || req.ip || req.socket?.remoteAddress || 'unknown';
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

function rateLimitByUser(maxRequests: number, windowMs: number) {
  return rateLimit(maxRequests, windowMs, req => (req as AuthenticatedRequest).authUser?.id);
}

// -------------------------------------------------------------
// HEALTH & READINESS PROBES (Section 3 & 4 in Production Spec)
// -------------------------------------------------------------
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'fashionkart-api',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/ready', (_req: Request, res: Response) => {
  try {
    const ping = db.store.prepare('SELECT 1 as alive').get() as { alive?: number };
    if (!ping || ping.alive !== 1) {
      return res.status(503).json({ status: 'not_ready', error: 'Database ping returned unexpected result' });
    }

    const migrationRow = db.store.prepare('SELECT MAX(version) as version FROM schema_migrations').get() as { version?: number };
    const latestMigration = migrationRow?.version || 0;

    const productCountRow = db.store.prepare('SELECT COUNT(*) as count FROM products').get() as { count?: number };
    const productCount = productCountRow?.count || 0;

    return res.json({
      status: 'ready',
      database: 'connected',
      schemaVersion: latestMigration,
      productCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    errorTracker.captureException(err, { path: '/ready', method: 'GET' });
    return res.status(503).json({
      status: 'not_ready',
      error: err?.message || 'Database readiness check failed',
      timestamp: new Date().toISOString(),
    });
  }
});

// -------------------------------------------------------------
// 1. AUTHENTICATION & SESSIONS (Section 3.2 in PDF)
// -------------------------------------------------------------
apiRouter.get('/auth/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  res.json({ success: true, user: publicUser(req.authUser!) });
});

apiRouter.post('/auth/register', rateLimit(10, 60_000), validateBody(registerSchema), (req: Request, res: Response) => {
  const { name, phone, email, password } = req.body;
  if (db.findUserByPhoneOrEmail(phone) || db.findUserByPhoneOrEmail(email)) {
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
  db.saveUser(user);
  res.status(201).json({ success: true, user: publicUser(user), token: createSession(user) });
});

apiRouter.post('/auth/login', rateLimit(15, 60_000), validateBody(loginSchema), (req: Request, res: Response) => {
  const { phone, email, password } = req.body;
  const identity = String(phone || email || '').trim().toLowerCase();
  const user = db.findUserByPhoneOrEmail(identity);
  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  res.json({ success: true, user: publicUser(user), token: createSession(user) });
});

// -------------------------------------------------------------
// 2. PRODUCT CATALOG & INVENTORY (Section 3.1 & 3.4 in PDF)
// -------------------------------------------------------------
apiRouter.get('/products', (req: Request, res: Response) => {
  const query = req.query || {};
  const {
    category,
    gender,
    brand,
    search,
    minPrice,
    maxPrice,
    inStock,
    sortBy,
    page = 1,
    limit = 20,
  } = query;

  const result = db.queryProducts({
    category: category ? String(category) : undefined,
    gender: gender ? String(gender) : undefined,
    brand: brand ? String(brand) : undefined,
    search: search ? String(search) : undefined,
    minPrice: minPrice !== undefined ? Number(minPrice) : undefined,
    maxPrice: maxPrice !== undefined ? Number(maxPrice) : undefined,
    inStock: inStock === 'true' || inStock === '1',
    sortBy: sortBy ? String(sortBy) : undefined,
    page: Number(page) || 1,
    limit: Number(limit) || 20,
  });

  if (search) {
    db.logSearch(String(search), result.total);
  }

  res.json({
    success: true,
    ...result,
  });
});

apiRouter.get('/products/:id', (req: Request, res: Response) => {
  const product = db.getProductById(req.params.id) || db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ success: false, error: 'Product not found' });
  // Log event without blocking on auth — best-effort
  const token = req.header('authorization')?.replace('Bearer ', '') || '';
  db.logEvent(token ? 'authenticated' : 'anonymous', 'VIEW_PRODUCT', { productId: product.id, title: product.title });
  res.json({ success: true, product });
});

// Admin: Add new product (Section 3.4 in PDF)
apiRouter.post('/products', authenticate, requireRole('ADMIN', 'MERCHANT'), validateBody(productSchema), (req: Request, res: Response) => {
  const newProduct: Product = {
    ...req.body,
    id: 'prod-' + Date.now(),
    rating: req.body.rating ?? 4.5,
    ratingCount: req.body.ratingCount ?? 12,
  };
  db.saveProduct(newProduct);
  res.status(201).json({ success: true, product: newProduct });
});

// Admin: Update variant stock
apiRouter.patch('/products/:id/stock', authenticate, requireRole('ADMIN', 'MERCHANT'), validateBody(stockUpdateSchema), (req: Request, res: Response) => {
  const { variantId, newStock } = req.body;
  const updated = db.updateVariantStock(req.params.id, variantId, Number(newStock));
  if (!updated) return res.status(404).json({ success: false, error: 'Product or variant not found' });
  const product = db.getProductById(req.params.id);
  const variant = product?.variants.find(v => v.id === variantId);
  res.json({ success: true, variant, product });
});

// Admin: Update pricing & discount
apiRouter.patch('/products/:id/pricing', authenticate, requireRole('ADMIN', 'MERCHANT'), validateBody(pricingUpdateSchema), (req: Request, res: Response) => {
  const { basePrice, discountPercent } = req.body;
  const updated = db.updateProductPricing(
    req.params.id,
    basePrice !== undefined ? Number(basePrice) : undefined,
    discountPercent !== undefined ? Number(discountPercent) : undefined
  );
  if (!updated) return res.status(404).json({ success: false, error: 'Product not found' });
  const product = db.getProductById(req.params.id);
  res.json({ success: true, product });
});

// -------------------------------------------------------------
// 3. SERVER-SIDE COUPON VALIDATION (Section 3.2 in PDF)
// -------------------------------------------------------------
apiRouter.post('/coupons/validate', validateBody(couponValidationSchema), (req: Request, res: Response) => {
  const { code, subtotal } = req.body;
  const coupon = db.coupons.find(c => c.code.toUpperCase() === String(code).trim().toUpperCase());

  if (!coupon) {
    return res.status(400).json({ success: false, message: 'Invalid coupon code' });
  }

  if (subtotal < coupon.minOrderValue) {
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
apiRouter.post('/shipping/check-pincode', validateBody(pincodeSchema), (req: Request, res: Response) => {
  const { pincode } = req.body;
  const result = checkPincodeServiceability(String(pincode || ''));
  res.json({ success: true, data: result });
});

// -------------------------------------------------------------
// 5. RAZORPAY ORDERS & VERIFICATION (Phase 1B Rebuild)
// -------------------------------------------------------------
apiRouter.post('/payments/razorpay/create-order', authenticate, validateBody(createPaymentOrderSchema), async (req: AuthenticatedRequest, res: Response) => {
  const { items, couponCode, receiptId, shippingAddress } = req.body;

  // Use provided address or user's first address as fallback
  const address = shippingAddress || db.addresses[0] || {
    id: 'addr-default',
    recipientName: req.authUser!.name,
    phoneNumber: req.authUser!.phone,
    streetAddress: 'Main Street',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400001',
    isDefault: true,
    type: 'Home',
  };

  const pending = db.createPendingRazorpayOrder({
    userId: req.authUser!.id,
    items,
    couponCode,
    shippingAddress: address,
  });

  if (!pending.success || !pending.order) {
    return res.status(400).json({ success: false, error: pending.error });
  }

  try {
    let razorpayOrder;
    try {
      razorpayOrder = await createRazorpayOrder(pending.order.totalAmount, receiptId || pending.order.id);
    } catch (rzpErr) {
      // In test mode or when mock credentials are used, provide a valid simulated order if API rejects
      if (process.env.NODE_ENV === 'test' || !process.env.RAZORPAY_KEY_SECRET) {
        razorpayOrder = {
          id: `order_test_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          entity: 'order' as const,
          amount: pending.order.totalAmount * 100,
          amount_paid: 0,
          amount_due: pending.order.totalAmount * 100,
          currency: 'INR' as const,
          receipt: (receiptId || pending.order.id).slice(0, 40),
          status: 'created' as const,
          attempts: 0,
          created_at: Math.floor(Date.now() / 1000),
        };
      } else {
        throw rzpErr;
      }
    }

    db.attachRazorpayOrderId(pending.order.id, razorpayOrder.id);
    res.json({
      success: true,
      keyId: getRazorpayKeyId(),
      order: razorpayOrder,
      internalOrderId: pending.order.id,
      quote: {
        subtotal: pending.order.subtotalAmount,
        discount: pending.order.discountAmount,
        shipping: pending.order.shippingFee,
        finalTotal: pending.order.totalAmount,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create payment order';
    res.status(503).json({ success: false, error: message });
  }
});

apiRouter.post('/payments/razorpay/verify', validateBody(verifyPaymentSchema), (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!isValid) {
    return res.status(400).json({
      error: { code: 'INVALID_SIGNATURE', message: 'Cryptographic signature verification failed' },
    });
  }

  const result = db.markOrderPaid({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });

  if (!result.success) {
    return res.status(400).json({
      error: { code: result.code || 'PAYMENT_VERIFICATION_FAILED', message: result.error },
    });
  }

  if (result.order && !result.alreadyPaid) {
    sendOrderConfirmationEmail(result.order).catch(() => {});
  }

  res.json({ success: true, message: 'Payment verified successfully', order: result.order });
});

// Razorpay Webhook — handles payment.captured / order.paid / payment.failed server-side events
// Uses express.raw for raw body verification and timingSafeEqual on equal-length buffers.
apiRouter.post('/payments/razorpay/webhook', express.raw({ type: '*/*', limit: WEBHOOK_BODY_LIMIT }), (req: Request, res: Response) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(500).json({
      error: { code: 'CONFIG_ERROR', message: 'Webhook secret is not configured' },
    });
  }
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  if (!signature) {
    return res.status(400).json({
      error: { code: 'INVALID_SIGNATURE', message: 'Missing webhook signature' },
    });
  }
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
  const expectedBuffer = crypto.createHmac('sha256', webhookSecret).update(body).digest();
  const signatureBuffer = Buffer.from(signature, 'hex');

  if (signatureBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, signatureBuffer)) {
    return res.status(400).json({
      error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature' },
    });
  }

  let event: Record<string, any>;
  try {
    event = JSON.parse(body.toString('utf8'));
  } catch {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Invalid JSON payload' },
    });
  }

  const parsedEvent = webhookEventSchema.safeParse(event);
  if (!parsedEvent.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid webhook payload' },
    });
  }

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const payment = event.payload?.payment?.entity;
    const orderId = payment?.order_id;
    const paymentId = payment?.id;
    const amount = typeof payment?.amount === 'number' ? payment.amount : undefined;
    const currency = typeof payment?.currency === 'string' ? payment.currency : undefined;

    if (orderId && paymentId) {
      const result = db.markOrderPaid({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        amountPaise: amount,
        currency,
      });

      if (!result.success) {
        return res.status(400).json({
          error: { code: result.code || 'PAYMENT_FAILED', message: result.error },
        });
      }

      if (result.order && !result.alreadyPaid) {
        sendOrderConfirmationEmail(result.order).catch(() => {});
      }
    }
  } else if (event.event === 'payment.failed') {
    const payment = event.payload?.payment?.entity;
    const orderId = payment?.order_id;
    const errorDesc = payment?.error_description || payment?.error_reason;
    if (orderId) {
      db.markOrderPaymentFailed(orderId, errorDesc);
    }
  }

  res.status(200).json({ success: true });
});

// -------------------------------------------------------------
// 6. ORDERS & STOCK LOCKING TRANSACTIONS (Phase 2 Rebuild)
// -------------------------------------------------------------
apiRouter.get('/orders', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const orders = req.authUser!.role === 'ADMIN' || req.authUser!.role === 'MERCHANT'
    ? db.orders
    : db.orders.filter(order => order.userId === req.authUser!.id);
  res.json({ success: true, orders });
});

// COD order placement
apiRouter.post('/orders', authenticate, validateBody(orderSchema), (req: AuthenticatedRequest, res: Response) => {
  const result = db.lockStockAndCreateOrder({ ...req.body, userId: req.authUser!.id });
  if (!result.success) {
    return res.status(400).json({ success: false, error: result.error });
  }

  if (result.order) {
    sendOrderConfirmationEmail(result.order, req.authUser!.email).catch(() => {});
  }

  res.status(201).json({ success: true, order: result.order });
});

// Update order status with State Machine Transition Validation (Admin/Merchant only)
apiRouter.patch('/orders/:id/status', authenticate, requireRole('ADMIN', 'MERCHANT'), validateBody(orderStatusSchema), (req: Request, res: Response) => {
  const { status } = req.body;
  const updateRes = db.updateOrderStatus(req.params.id, status);
  if (!updateRes.success) {
    return res.status(400).json({
      error: { code: 'INVALID_TRANSITION', message: updateRes.error },
    });
  }
  res.json({ success: true, order: updateRes.order });
});

// Cancel order (Permission checked & Restocks items; automatically refunds online paid orders)
apiRouter.post('/orders/:id/cancel', authenticate, validateBody(cancelOrderSchema), async (req: AuthenticatedRequest, res: Response) => {
  const isAdmin = req.authUser!.role === 'ADMIN' || req.authUser!.role === 'MERCHANT';
  const result = db.cancelOrder(req.params.id, req.authUser!.id, isAdmin, req.body.reason);

  if (!result.success) {
    if (result.forbidden) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: result.error } });
    }
    if (result.error === 'Order not found') {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: result.error } });
    }
    return res.status(400).json({ error: { code: 'INVALID_ORDER_STATE', message: result.error } });
  }

  let finalOrder = result.order!;
  // If order was already paid online, initiate refund
  if (finalOrder.paymentStatus === 'PAID' && finalOrder.razorpayPaymentId) {
    const refundRes = await db.processOrderRefund(finalOrder.id, req.body.reason);
    if (refundRes.success && refundRes.order) {
      finalOrder = refundRes.order;
    }
  }

  res.json({ success: true, order: finalOrder });
});

// Request return (Permission checked & Delivered status only)
apiRouter.post('/orders/:id/return', authenticate, validateBody(returnOrderSchema), (req: AuthenticatedRequest, res: Response) => {
  const isAdmin = req.authUser!.role === 'ADMIN' || req.authUser!.role === 'MERCHANT';
  const result = db.requestReturn(req.params.id, req.authUser!.id, isAdmin, req.body.reason);

  if (!result.success) {
    if (result.forbidden) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: result.error } });
    }
    if (result.error === 'Order not found') {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: result.error } });
    }
    return res.status(400).json({ error: { code: 'INVALID_ORDER_STATE', message: result.error } });
  }

  res.json({ success: true, order: result.order });
});

// Process refund (Admin/Merchant only)
apiRouter.post('/orders/:id/refund', authenticate, requireRole('ADMIN', 'MERCHANT'), async (req: Request, res: Response) => {
  const reason = (req.body?.reason as string) || 'Merchant processed refund';
  const result = await db.processOrderRefund(req.params.id, reason);
  if (!result.success) {
    return res.status(400).json({ error: { code: 'REFUND_FAILED', message: result.error } });
  }
  res.json({ success: true, order: result.order, refund: result.refund });
});

// GST Invoice HTML generation endpoint
apiRouter.get('/orders/:id/invoice', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const order = db.getOrderById(req.params.id);
  if (!order) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });

  const isAdmin = req.authUser!.role === 'ADMIN' || req.authUser!.role === 'MERCHANT';
  if (!isAdmin && order.userId !== req.authUser!.id) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have permission to view this invoice' } });
  }

  const html = renderInvoiceHtml(order);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// -------------------------------------------------------------
// 7. GEMINI AI FASHION STYLIST & TOOLS (Section 4.1 in PDF)
// -------------------------------------------------------------
apiRouter.post('/ai/stylist', authenticate, rateLimitByUser(10, 60_000), validateBody(aiStylistSchema), async (req: AuthenticatedRequest, res: Response) => {
  const { message, sessionId } = req.body;
  try {
    const response = await chatWithAIStylist(message, sessionId, req.authUser!.id);
    res.json({ success: true, ...response });
  } catch (error) {
    console.error('AI stylist request failed:', error);
    res.status(502).json({ success: false, error: 'AI stylist is currently unavailable. Please try again.' });
  }
});

// AI Semantic Search
apiRouter.post('/ai/semantic-search', authenticate, rateLimitByUser(20, 60_000), validateBody(aiSemanticSearchSchema), (req: Request, res: Response) => {
  const { query } = req.body;
  const results = stylistTools.search_products({ query }).slice(0, 24);
  res.json({ success: true, results });
});

// -------------------------------------------------------------
// 8. ML EVENT LOGGING (Section 4.6 in PDF)
// -------------------------------------------------------------
apiRouter.post('/events', authenticate, validateBody(eventSchema), (req: AuthenticatedRequest, res: Response) => {
  const { eventType, payload } = req.body;
  const event = db.logEvent(req.authUser!.id, eventType, payload);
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

apiRouter.post('/reviews', authenticate, validateBody(reviewSchema), (req: AuthenticatedRequest, res: Response) => {
  const { productId, rating, comment, fitFeedback } = req.body;
  const review = db.addReview({
    productId,
    userId: req.authUser!.id,
    userName: req.authUser!.name,
    rating,
    comment,
    verifiedPurchase: true,
    fitFeedback,
  });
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
apiRouter.post('/flipkart/sync', authenticate, requireRole('ADMIN', 'MERCHANT'), validateBody(flipkartSyncSchema), async (req: AuthenticatedRequest, res: Response) => {
  const { categoryId, page, maxProducts } = req.body;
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
apiRouter.post('/flipkart/sync-all', authenticate, requireRole('ADMIN'), validateBody(flipkartSyncAllSchema), async (req: AuthenticatedRequest, res: Response) => {
  const { maxPerCategory } = req.body;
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

apiRouter.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(error);

  const typedError = error as { type?: string; status?: number };
  if (typedError.type === 'entity.too.large' || typedError.status === 413) {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' },
    });
  }

  if (typedError.type === 'entity.parse.failed' || error instanceof SyntaxError) {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Invalid JSON payload.' },
    });
  }

  errorTracker.captureException(error, {
    requestId: (req as any).requestId,
    path: req.originalUrl,
    method: req.method,
  });

  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error.' },
  });
});
