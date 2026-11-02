import crypto from 'node:crypto';
import express, { type Express } from 'express';
import request from 'supertest';
import { apiRouter } from '../server/apiRouter.ts';

export function createTestApp(): Express {
  const app = express();
  app.use('/api', apiRouter);
  return app;
}

export async function loginAsAdmin(app: Express): Promise<string> {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@fashionkart.in', password: process.env.ADMIN_PASSWORD });

  if (response.status !== 200 || typeof response.body.token !== 'string') {
    throw new Error(`Admin login failed with status ${response.status}: ${JSON.stringify(response.body)}`);
  }

  return response.body.token;
}

export async function createAndLoginCustomer(app: Express, suffix = '1'): Promise<{ token: string; user: any }> {
  const email = `customer_${suffix}_${Date.now()}@example.com`;
  const phone = `+91 98000 ${String(Math.floor(10000 + Math.random() * 90000))}`;
  const password = 'CustomerPassword123!';

  const regResponse = await request(app)
    .post('/api/auth/register')
    .send({
      name: `Test Customer ${suffix}`,
      phone,
      email,
      password,
    });

  if (regResponse.status !== 201 || !regResponse.body.token) {
    throw new Error(`Customer registration failed: ${JSON.stringify(regResponse.body)}`);
  }

  return { token: regResponse.body.token, user: regResponse.body.user };
}

export function signWebhookPayload(payload: string | Buffer): string {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'test-webhook-secret-0123456789abcdef';
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}
