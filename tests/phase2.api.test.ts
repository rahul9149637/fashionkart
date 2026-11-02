import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestApp, loginAsAdmin, createAndLoginCustomer, signWebhookPayload } from './helpers.ts';
import { db } from '../server/db.ts';
import { sentEmailAuditLog } from '../server/services/emailService.ts';

const app = createTestApp();
let adminToken = '';

beforeAll(async () => {
  adminToken = await loginAsAdmin(app);
});

describe('Phase 2: Checkout Reliability & Money Safety', () => {
  // 1. Duplicate webhook idempotency
  it('handles duplicate webhooks idempotently without double-fulfillment or double-emails', async () => {
    const { token, user } = await createAndLoginCustomer(app, 'p2_dup');
    const product = db.products[0];
    const variant = product.variants[0];

    const createRes = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: product.id, variantId: variant.id, quantity: 1 }] });

    const razorpayOrderId = createRes.body.order.id;
    const initialOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;

    const emailCountBefore = sentEmailAuditLog.length;

    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_p2_dup_${Date.now()}`,
            order_id: razorpayOrderId,
            amount: initialOrder.totalAmount * 100,
            currency: 'INR',
          },
        },
      },
    });
    const sig = signWebhookPayload(rawPayload);

    // First delivery
    const res1 = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(rawPayload);
    expect(res1.status).toBe(200);

    const emailCountAfterFirst = sentEmailAuditLog.length;
    expect(emailCountAfterFirst).toBe(emailCountBefore + 1);

    // Second (duplicate) delivery
    const res2 = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(rawPayload);
    expect(res2.status).toBe(200);

    // No duplicate email dispatched on duplicate webhook
    expect(sentEmailAuditLog.length).toBe(emailCountAfterFirst);

    const confirmedOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;
    expect(confirmedOrder.paymentStatus).toBe('PAID');
    expect(confirmedOrder.orderStatus).toBe('CONFIRMED');
  });

  // 2. Payment failure webhook handling & stock restoration
  it('restores reserved stock when Razorpay reports payment failed', async () => {
    const { token } = await createAndLoginCustomer(app, 'p2_fail');
    const product = db.products[0];
    const variant = product.variants[0];
    const stockBefore = variant.stockQuantity;

    const createRes = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: product.id, variantId: variant.id, quantity: 2 }] });

    const razorpayOrderId = createRes.body.order.id;

    // Stock was reserved (decremented by 2)
    const stockReserved = db.getProductById(product.id)!.variants.find(v => v.id === variant.id)!.stockQuantity;
    expect(stockReserved).toBe(stockBefore - 2);

    // Razorpay webhook: payment.failed
    const rawPayload = JSON.stringify({
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: `pay_p2_fail_${Date.now()}`,
            order_id: razorpayOrderId,
            amount: createRes.body.order.amount,
            currency: 'INR',
            error_description: 'Payment failed: insufficient funds in bank account',
          },
        },
      },
    });
    const sig = signWebhookPayload(rawPayload);

    const failRes = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(rawPayload);

    expect(failRes.status).toBe(200);

    const failedOrder = db.getOrderByRazorpayOrderId(razorpayOrderId)!;
    expect(failedOrder.paymentStatus).toBe('FAILED');
    expect(failedOrder.orderStatus).toBe('CANCELLED');

    // Stock restored!
    const stockAfter = db.getProductById(product.id)!.variants.find(v => v.id === variant.id)!.stockQuantity;
    expect(stockAfter).toBe(stockBefore);
  });

  // 3. Last-item race condition
  it('safely handles concurrent purchase attempts on the last remaining stock item', async () => {
    const customers = await Promise.all([
      createAndLoginCustomer(app, 'race_1'),
      createAndLoginCustomer(app, 'race_2'),
      createAndLoginCustomer(app, 'race_3'),
    ]);

    const testProd = {
      id: `prod-p2-race-${Date.now()}`,
      title: 'Limited Stock Sneaker',
      slug: 'limited-stock-sneaker',
      brand: 'Puma',
      category: 'Sneakers' as const,
      gender: 'Men' as const,
      description: 'Only 1 pair in warehouse',
      basePrice: 4500,
      discountPercent: 10,
      images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800'],
      specifications: {},
      sizeType: 'footwear' as const,
      variants: [
        {
          id: `var-p2-race-${Date.now()}`,
          sku: 'PUMA-UK8',
          size: 'UK 8',
          colorHex: '#ff0000',
          colorName: 'Red',
          additionalPrice: 0,
          stockQuantity: 1, // Exactly 1 item!
        },
      ],
    };
    db.saveProduct(testProd);

    const payload = {
      items: [{ productId: testProd.id, variantId: testProd.variants[0].id, quantity: 1 }],
      shippingAddress: db.addresses[0],
      paymentMethod: 'COD' as const,
    };

    const results = await Promise.all(
      customers.map(c =>
        request(app).post('/api/orders').set('Authorization', `Bearer ${c.token}`).send(payload)
      )
    );

    const successCount = results.filter(r => r.status === 201).length;
    const failureCount = results.filter(r => r.status === 400).length;

    expect(successCount).toBe(1);
    expect(failureCount).toBe(2);

    const finalStock = db.getProductById(testProd.id)!.variants[0].stockQuantity;
    expect(finalStock).toBe(0);
  });

  // 4. Razorpay Refund flow on cancellation
  it('initiates a Razorpay refund when customer cancels an online-paid order', async () => {
    const { token } = await createAndLoginCustomer(app, 'refund_cust');
    const product = db.products[0];
    const variant = product.variants[0];

    // 1. Create order
    const createRes = await request(app)
      .post('/api/payments/razorpay/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: product.id, variantId: variant.id, quantity: 1 }] });

    const razorpayOrderId = createRes.body.order.id;
    const internalOrderId = createRes.body.internalOrderId;

    // 2. Confirm order as PAID via webhook
    const paymentId = `pay_refund_test_${Date.now()}`;
    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: paymentId,
            order_id: razorpayOrderId,
            amount: createRes.body.order.amount,
            currency: 'INR',
          },
        },
      },
    });
    const sig = signWebhookPayload(rawPayload);
    await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .send(rawPayload);

    const paidOrder = db.getOrderById(internalOrderId)!;
    expect(paidOrder.paymentStatus).toBe('PAID');

    // 3. Customer cancels order
    const cancelRes = await request(app)
      .post(`/api/orders/${internalOrderId}/cancel`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Found a better deal' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.order.orderStatus).toBe('REFUNDED');
    expect(cancelRes.body.order.refundId).toBeDefined();
    expect(cancelRes.body.order.refundStatus).toBe('processed');
  });

  // 5. Order State Machine Transition Validation
  it('enforces legal order state transitions and blocks invalid skips', async () => {
    const { token } = await createAndLoginCustomer(app, 'state_machine');
    const product = db.products[0];
    const variant = product.variants[0];

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
        shippingAddress: db.addresses[0],
        paymentMethod: 'COD',
      });
    const orderId = orderRes.body.order.id;

    // Order starts at CONFIRMED
    expect(orderRes.body.order.orderStatus).toBe('CONFIRMED');

    // Invalid transition: CONFIRMED -> DELIVERED (skipping processing, shipped, out for delivery)
    const invalidRes = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });

    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('INVALID_TRANSITION');

    // Valid transition step 1: CONFIRMED -> PROCESSING
    const step1 = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PROCESSING' });
    expect(step1.status).toBe(200);
    expect(step1.body.order.orderStatus).toBe('PROCESSING');

    // Valid transition step 2: PROCESSING -> SHIPPED
    const step2 = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SHIPPED' });
    expect(step2.status).toBe(200);
    expect(step2.body.order.orderStatus).toBe('SHIPPED');

    // Valid transition step 3: SHIPPED -> OUT_FOR_DELIVERY
    const step3 = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'OUT_FOR_DELIVERY' });
    expect(step3.status).toBe(200);
    expect(step3.body.order.orderStatus).toBe('OUT_FOR_DELIVERY');

    // Valid transition step 4: OUT_FOR_DELIVERY -> DELIVERED
    const step4 = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });
    expect(step4.status).toBe(200);
    expect(step4.body.order.orderStatus).toBe('DELIVERED');

    // Delivered order cannot be cancelled directly (must request return)
    const cancelDelivered = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Cancelled late' });
    expect(cancelDelivered.status).toBe(400);
  });

  // 6. GST Invoice Generation
  it('generates a full GST tax invoice with HSN codes and state tax breakdown', async () => {
    const { token } = await createAndLoginCustomer(app, 'gst_buyer');
    const product = db.products[0];
    const variant = product.variants[0];

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
        shippingAddress: db.addresses[0],
        paymentMethod: 'COD',
      });
    const orderId = orderRes.body.order.id;

    const invoiceRes = await request(app)
      .get(`/api/orders/${orderId}/invoice`)
      .set('Authorization', `Bearer ${token}`);

    expect(invoiceRes.status).toBe(200);
    expect(invoiceRes.headers['content-type']).toContain('text/html');
    expect(invoiceRes.text).toContain('Tax Invoice');
    expect(invoiceRes.text).toContain('FashionKart Retail Private Limited');
    expect(invoiceRes.text).toContain('GSTIN');
    expect(invoiceRes.text).toContain('HSN');
  });

  // 7. Order Confirmation Email Audit
  it('records an order confirmation email audit log upon successful order confirmation', async () => {
    const { token, user } = await createAndLoginCustomer(app, 'mail_audit');
    const product = db.products[0];
    const variant = product.variants[0];

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
        shippingAddress: db.addresses[0],
        paymentMethod: 'COD',
      });

    const orderNumber = orderRes.body.order.orderNumber;
    const sentRecord = sentEmailAuditLog.find(r => r.orderNumber === orderNumber);

    expect(sentRecord).toBeDefined();
    expect(sentRecord?.subject).toContain(`Order Confirmed: ${orderNumber}`);
    expect(sentRecord?.html).toContain('Tax Invoice');
  });
});
