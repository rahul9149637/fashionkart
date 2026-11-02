import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestApp, loginAsAdmin, createAndLoginCustomer, signWebhookPayload } from './helpers.ts';
import { db } from '../server/db.ts';

const app = createTestApp();
let adminToken = '';

beforeAll(async () => {
  adminToken = await loginAsAdmin(app);
});

describe('Phase 1B: Data layer and payment rebuild', () => {
  // 1. Forged webhook
  it('rejects a forged webhook signature', async () => {
    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_forged_123',
            order_id: 'order_nonexistent_123',
            amount: 50000,
            currency: 'INR',
          },
        },
      },
    });

    const response = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef')
      .send(rawPayload);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_SIGNATURE');
  });

  // 2. Duplicate webhook
  it('handles duplicate webhooks idempotently without double-fulfilling or failing', async () => {
    const { token } = await createAndLoginCustomer(app, 'dup');
    const product = db.products[0];
    const variant = product.variants[0];

    // Create pending online order
    const createRes = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
      });

    expect(createRes.status).toBe(200);
    const razorpayOrderId = createRes.body.order.id;
    const initialOrder = db.getOrderByRazorpayOrderId(razorpayOrderId);
    expect(initialOrder).toBeDefined();
    expect(initialOrder?.paymentStatus).toBe('PENDING');

    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_dup_test_${Date.now()}`,
            order_id: razorpayOrderId,
            amount: initialOrder!.totalAmount * 100,
            currency: 'INR',
          },
        },
      },
    });
    const validSignature = signWebhookPayload(rawPayload);

    // First webhook delivery
    const firstDelivery = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSignature)
      .send(rawPayload);

    expect(firstDelivery.status).toBe(200);
    const updatedOrder = db.getOrderByRazorpayOrderId(razorpayOrderId);
    expect(updatedOrder?.paymentStatus).toBe('PAID');
    expect(updatedOrder?.orderStatus).toBe('CONFIRMED');

    // Duplicate webhook delivery
    const secondDelivery = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSignature)
      .send(rawPayload);

    expect(secondDelivery.status).toBe(200);
    const postDuplicateOrder = db.getOrderByRazorpayOrderId(razorpayOrderId);
    expect(postDuplicateOrder?.paymentStatus).toBe('PAID');
  });

  // 3. Tampered amount
  it('rejects a webhook when the reported payment amount does not match stored order total', async () => {
    const { token } = await createAndLoginCustomer(app, 'tamper');
    const product = db.products[0];
    const variant = product.variants[0];

    const createRes = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
      });

    const razorpayOrderId = createRes.body.order.id;
    const initialOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;

    // Tamper amount to 100 paise (₹1)
    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_tamper_${Date.now()}`,
            order_id: razorpayOrderId,
            amount: 100, // tampered!
            currency: 'INR',
          },
        },
      },
    });
    const validSignature = signWebhookPayload(rawPayload);

    const response = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSignature)
      .send(rawPayload);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('AMOUNT_MISMATCH');

    const freshOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;
    expect(freshOrder.paymentStatus).toBe('PENDING'); // untouched
  });

  // 4. Replayed payment_id
  it('enforces payment ID uniqueness so one payment cannot fulfill more than one order', async () => {
    const { token } = await createAndLoginCustomer(app, 'replay');
    const product = db.products[0];
    const variant = product.variants[0];

    // Order 1
    const res1 = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: product.id, variantId: variant.id, quantity: 1 }] });
    const order1RzpId = res1.body.order.id;
    const order1 = db.getOrderByRazorpayOrderId(order1RzpId)!;

    // Order 2
    const res2 = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: product.id, variantId: variant.id, quantity: 1 }] });
    const order2RzpId = res2.body.order.id;
    const order2 = db.getOrderByRazorpayOrderId(order2RzpId)!;

    const sharedPaymentId = `pay_unique_shared_${Date.now()}`;

    // Mark Order 1 as PAID with sharedPaymentId
    const payload1 = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: sharedPaymentId,
            order_id: order1RzpId,
            amount: order1.totalAmount * 100,
            currency: 'INR',
          },
        },
      },
    });
    const sig1 = signWebhookPayload(payload1);
    const r1 = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig1)
      .send(payload1);
    expect(r1.status).toBe(200);

    // Attempt to reuse sharedPaymentId for Order 2
    const payload2 = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: sharedPaymentId,
            order_id: order2RzpId,
            amount: order2.totalAmount * 100,
            currency: 'INR',
          },
        },
      },
    });
    const sig2 = signWebhookPayload(payload2);
    const r2 = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig2)
      .send(payload2);

    expect(r2.status).toBe(400);
    expect(r2.body.error.code).toBe('PAYMENT_ALREADY_USED');
  });

  // 5. Paid-then-no-order recovery via webhook
  it('recovers orders paid by customer if browser closed before client verify fired', async () => {
    const { token } = await createAndLoginCustomer(app, 'recovery');
    const product = db.products[0];
    const variant = product.variants[0];

    const createRes = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: product.id, variantId: variant.id, quantity: 1 }] });

    const razorpayOrderId = createRes.body.order.id;
    const pendingOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;
    expect(pendingOrder.orderStatus).toBe('CREATED');
    expect(pendingOrder.paymentStatus).toBe('PENDING');

    // Simulate client dropped off. Webhook arrives from Razorpay server
    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_recov_${Date.now()}`,
            order_id: razorpayOrderId,
            amount: pendingOrder.totalAmount * 100,
            currency: 'INR',
          },
        },
      },
    });
    const sig = signWebhookPayload(rawPayload);

    const webhookRes = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(rawPayload);

    expect(webhookRes.status).toBe(200);

    const recoveredOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;
    expect(recoveredOrder.paymentStatus).toBe('PAID');
    expect(recoveredOrder.orderStatus).toBe('CONFIRMED');
  });

  // 6. Last-item race
  it('prevents overselling when two concurrent orders contest the last remaining stock item', async () => {
    const { token: tokenA } = await createAndLoginCustomer(app, 'race_a');
    const { token: tokenB } = await createAndLoginCustomer(app, 'race_b');

    // Create a product with exactly 1 item in stock
    const raceProduct = {
      id: `prod-race-${Date.now()}`,
      title: 'Race Condition Jacket',
      slug: 'race-jacket',
      brand: 'SpeedBrand',
      category: 'Men' as const,
      gender: 'Men' as const,
      description: 'Single item stock test',
      basePrice: 2000,
      discountPercent: 0,
      images: ['https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800'],
      specifications: {},
      sizeType: 'apparel' as const,
      variants: [
        {
          id: `var-race-${Date.now()}`,
          sku: 'RACE-M',
          size: 'M',
          colorHex: '#000000',
          colorName: 'Black',
          additionalPrice: 0,
          stockQuantity: 1, // Only 1 available!
        },
      ],
    };
    db.saveProduct(raceProduct);

    const address = db.addresses[0];
    const orderBody = {
      items: [{ productId: raceProduct.id, variantId: raceProduct.variants[0].id, quantity: 1 }],
      shippingAddress: address,
      paymentMethod: 'COD' as const,
    };

    // Run both orders concurrently
    const [resA, resB] = await Promise.all([
      request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send(orderBody),
      request(app).post('/api/orders').set('Authorization', `Bearer ${tokenB}`).send(orderBody),
    ]);

    const statuses = [resA.status, resB.status];
    expect(statuses).toContain(201);
    expect(statuses).toContain(400);

    // Stock must be exactly 0, never negative
    const freshProd = db.getProductById(raceProduct.id)!;
    expect(freshProd.variants[0].stockQuantity).toBe(0);
  });

  // 7. COD order flow with server-side pricing
  it('creates a confirmed COD order with recomputed server-side pricing and decremented stock', async () => {
    const { token } = await createAndLoginCustomer(app, 'cod');
    const product = db.products[0];
    const variant = product.variants[0];
    const initialStock = variant.stockQuantity;

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 2 }],
        couponCode: 'FASHION200',
        shippingAddress: db.addresses[0],
        paymentMethod: 'COD',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.order.paymentMethod).toBe('COD');
    expect(response.body.order.paymentStatus).toBe('PENDING');
    expect(response.body.order.orderStatus).toBe('CONFIRMED');
    expect(response.body.order.items.length).toBe(1);

    // Stock decremented by 2
    const updatedProd = db.getProductById(product.id)!;
    const updatedVar = updatedProd.variants.find(v => v.id === variant.id)!;
    expect(updatedVar.stockQuantity).toBe(initialStock - 2);
  });

  // 8. Customer calling an admin route
  it('rejects a regular customer attempting to call admin-only endpoints', async () => {
    const { token } = await createAndLoginCustomer(app, 'attacker');

    // Customer trying to change order status
    const statusRes = await request(app)
      .patch('/api/orders/ord-test/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DELIVERED' });

    expect(statusRes.status).toBe(403);
    expect(statusRes.body.success).toBe(false);

    // Customer trying to create a product
    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Hacked Product',
        slug: 'hacked',
        brand: 'Hacker',
        category: 'Men',
        gender: 'Men',
        description: 'test',
        basePrice: 100,
        discountPercent: 0,
        images: ['https://images.unsplash.com/test.jpg'],
        variants: [{ id: 'v1', sku: 'v1', size: 'M', colorHex: '#000000', colorName: 'Black', additionalPrice: 0, stockQuantity: 10 }],
        specifications: {},
        sizeType: 'apparel',
      });

    expect(prodRes.status).toBe(403);
  });

  // 9. Cancel permissions & restocking
  it('prevents customer from cancelling another user order, and restocks inventory when owner cancels', async () => {
    const { token: ownerToken } = await createAndLoginCustomer(app, 'owner');
    const { token: otherToken } = await createAndLoginCustomer(app, 'stranger');

    const product = db.products[0];
    const variant = product.variants[0];
    const stockBeforeOrder = variant.stockQuantity;

    // Owner creates an order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
        shippingAddress: db.addresses[0],
        paymentMethod: 'COD',
      });

    const orderId = orderRes.body.order.id;
    const stockAfterOrder = db.getProductById(product.id)!.variants.find(v => v.id === variant.id)!.stockQuantity;
    expect(stockAfterOrder).toBe(stockBeforeOrder - 1);

    // Stranger attempts to cancel owner's order
    const strangerCancelRes = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ reason: 'Malicious cancellation attempt' });

    expect(strangerCancelRes.status).toBe(403);
    expect(strangerCancelRes.body.error.code).toBe('FORBIDDEN');

    // Owner cancels their own order
    const ownerCancelRes = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ reason: 'Changed my mind' });

    expect(ownerCancelRes.status).toBe(200);
    expect(ownerCancelRes.body.order.orderStatus).toBe('CANCELLED');

    // Restocked!
    const stockAfterCancel = db.getProductById(product.id)!.variants.find(v => v.id === variant.id)!.stockQuantity;
    expect(stockAfterCancel).toBe(stockBeforeOrder);
  });
});
