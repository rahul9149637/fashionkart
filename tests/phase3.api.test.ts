import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import path from 'node:path';
import { existsSync, rmSync } from 'node:fs';
import { createTestApp } from './helpers.ts';
import { db } from '../server/db.ts';
import { performBackup } from '../scripts/backup-db.mjs';
import { performRestore } from '../scripts/restore-db.mjs';

const app = createTestApp();

describe('Phase 3: Data Layer, Health Probes & Structured Observability', () => {
  // 1. Liveness & Readiness Probes
  it('GET /api/health returns liveness status and uptime', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('fashionkart-api');
    expect(typeof res.body.uptimeSeconds).toBe('number');
    expect(res.body.timestamp).toBeDefined();
  });

  it('GET /api/ready returns readiness with DB connection, schema version, and product count', async () => {
    const res = await request(app).get('/api/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
    expect(res.body.database).toBe('connected');
    expect(res.body.schemaVersion).toBeGreaterThanOrEqual(2);
    expect(typeof res.body.productCount).toBe('number');
  });

  // 2. Correlation ID & Observability
  it('assigns and returns X-Request-Id header on all requests', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-request-id'].length).toBeGreaterThan(5);
  });

  it('preserves client-provided X-Request-Id header', async () => {
    const customTrace = 'test-client-trace-999';
    const res = await request(app)
      .get('/api/health')
      .set('x-request-id', customTrace);
    expect(res.headers['x-request-id']).toBe(customTrace);
  });

  // 3. Database-level Catalog Querying, Filtering & Pagination
  it('queries products with pagination metadata', async () => {
    const res = await request(app).get('/api/products?page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.total).toBe('number');
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(5);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });

  it('filters products by category at SQL engine level', async () => {
    const res = await request(app).get('/api/products?category=Sneakers&limit=20');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    for (const prod of res.body.data) {
      expect(prod.category.toLowerCase()).toBe('sneakers');
    }
  });

  it('filters products by gender at SQL engine level', async () => {
    const res = await request(app).get('/api/products?gender=Men&limit=20');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    for (const prod of res.body.data) {
      expect(['men', 'unisex']).toContain(prod.gender.toLowerCase());
    }
  });

  it('filters products by price range', async () => {
    const minPrice = 1000;
    const maxPrice = 3000;
    const res = await request(app).get(`/api/products?minPrice=${minPrice}&maxPrice=${maxPrice}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    for (const prod of res.body.data) {
      const net = Math.round(prod.basePrice * (1 - prod.discountPercent / 100));
      expect(net).toBeGreaterThanOrEqual(minPrice);
      expect(net).toBeLessThanOrEqual(maxPrice);
    }
  });

  it('sorts products by price ascending', async () => {
    const res = await request(app).get('/api/products?sortBy=price_asc&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const prices = res.body.data.map((p: any) => Math.round(p.basePrice * (1 - p.discountPercent / 100)));
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]);
    }
  });

  it('sorts products by price descending', async () => {
    const res = await request(app).get('/api/products?sortBy=price_desc&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const prices = res.body.data.map((p: any) => Math.round(p.basePrice * (1 - p.discountPercent / 100)));
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeLessThanOrEqual(prices[i - 1]);
    }
  });

  it('sorts products by rating descending', async () => {
    const res = await request(app).get('/api/products?sortBy=rating&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const ratings = res.body.data.map((p: any) => p.rating);
    for (let i = 1; i < ratings.length; i++) {
      expect(ratings[i]).toBeLessThanOrEqual(ratings[i - 1]);
    }
  });

  // 4. Atomic Backup and Restore Verification
  it('executes atomic SQLite backup with VACUUM INTO and verifies integrity', () => {
    const testDbPath = (db.store as any).name || (process.env.DATABASE_PATH ? path.resolve(process.env.DATABASE_PATH) : path.resolve('./data/fashionkart.sqlite'));
    const testBackupDir = path.resolve('./data/test-backups');

    try {
      const result = performBackup({
        dbPath: testDbPath,
        backupDir: testBackupDir,
        maxBackups: 3,
      });

      expect(result.status).toBe('ok');
      expect(result.integrity).toBe('ok');
      expect(result.backupPath).toBeDefined();
      expect(existsSync(result.backupPath!)).toBe(true);
      expect(result.sizeBytes).toBeGreaterThan(0);
    } finally {
      if (existsSync(testBackupDir)) {
        rmSync(testBackupDir, { recursive: true, force: true });
      }
    }
  });

  it('restores database from backup snapshot safely', () => {
    const testDbPath = (db.store as any).name || (process.env.DATABASE_PATH ? path.resolve(process.env.DATABASE_PATH) : path.resolve('./data/fashionkart.sqlite'));
    const testBackupDir = path.resolve('./data/test-restore-backups');
    const targetRestoreDb = path.resolve('./data/test-restored.sqlite');

    try {
      const backupResult = performBackup({
        dbPath: testDbPath,
        backupDir: testBackupDir,
      });
      expect(backupResult.status).toBe('ok');

      const restoreResult = performRestore({
        backupFile: backupResult.backupPath,
        targetDbPath: targetRestoreDb,
      });

      expect(restoreResult.status).toBe('ok');
      expect(restoreResult.integrity).toBe('ok');
      expect(existsSync(targetRestoreDb)).toBe(true);
    } finally {
      if (existsSync(testBackupDir)) rmSync(testBackupDir, { recursive: true, force: true });
      if (existsSync(targetRestoreDb)) rmSync(targetRestoreDb, { force: true });
      const safety = path.resolve('./data/safety-pre-restore-*.sqlite');
    }
  });
});
