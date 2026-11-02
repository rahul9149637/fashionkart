import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';
process.env.AUTH_SECRET = 'test-auth-secret-0123456789abcdef0123456789abcdef';
process.env.ADMIN_PASSWORD = 'Phase1A-Test-Admin-2026!';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test-webhook-secret-0123456789abcdef';
process.env.RAZORPAY_KEY_ID = 'rzp_test_key';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret';
process.env.CORS_ORIGINS = 'http://localhost:3000';

const databaseDirectory = mkdtempSync(path.join(os.tmpdir(), 'fashionkart-test-'));
process.env.DATABASE_PATH = path.join(databaseDirectory, 'fashionkart.sqlite');
