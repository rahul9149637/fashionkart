import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestApp, loginAsAdmin } from './helpers.ts';

const app = createTestApp();
let adminToken = '';

beforeAll(async () => {
  adminToken = await loginAsAdmin(app);
});

describe('Phase 1A API security', () => {
  it('rejects anonymous AI stylist requests', async () => {
    const response = await request(app)
      .post('/api/ai/stylist')
      .send({ message: 'Suggest a wedding outfit' });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('rejects anonymous semantic search requests', async () => {
    const response = await request(app)
      .post('/api/ai/semantic-search')
      .send({ query: 'black sneakers' });

    expect(response.status).toBe(401);
  });

  it('returns a structured validation error for an invalid registration', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });
  });

  it('returns a structured error for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('returns a structured validation error for an invalid login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ password: 'only-a-password' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an invalid order status enum', async () => {
    const response = await request(app)
      .patch('/api/orders/ord-test/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'HACKED' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects overlong AI stylist input before calling the model', async () => {
    const response = await request(app)
      .post('/api/ai/stylist')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ message: 'a'.repeat(1001) });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an invalid pincode', async () => {
    const response = await request(app)
      .post('/api/shipping/check-pincode')
      .send({ pincode: '123' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a coupon request with a missing subtotal', async () => {
    const response = await request(app)
      .post('/api/coupons/validate')
      .send({ code: 'FASHION200' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
