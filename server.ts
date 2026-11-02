import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import dotenv from 'dotenv';
import { assertRuntimeEnv } from './server/env.ts';
import { applyHttpHardening } from './server/http.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

assertRuntimeEnv();

const app = express();
applyHttpHardening(app);
const PORT = process.env.PORT || 3000;
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const { apiRouter } = await import('./server/apiRouter.ts');
const { db } = await import('./server/db.ts');

// API Endpoints
app.use('/api', apiRouter);

// Root health & readiness forwarders for orchestrators
app.get('/health', (req, res) => res.redirect(307, '/api/health'));
app.get('/ready', (req, res) => res.redirect(307, '/api/ready'));

// Serve production frontend assets if dist exists
const distPath = path.resolve(currentDir, 'dist');
app.use('/assets', express.static(path.resolve(currentDir, 'src/assets')));
app.use(express.static(distPath));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path === '/health' || req.path === '/ready') return next();
  if (!existsSync(path.join(distPath, 'index.html'))) {
    return res.status(503).send('Frontend assets are not built. Run npm run build first.');
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

// Periodically clean up expired pending orders (every 5 minutes)
const cleanupInterval = setInterval(() => {
  try {
    const expiredCount = db.cleanupExpiredOrders();
    if (expiredCount > 0) {
      console.log(`Cleaned up ${expiredCount} expired pending order(s) and restored stock.`);
    }
  } catch (err) {
    console.error('Failed to clean up expired orders:', err);
  }
}, 5 * 60 * 1000);
cleanupInterval.unref();

const server = app.listen(PORT, () => {
  console.log(`FashionKart Server listening at http://localhost:${PORT}`);
});

// Graceful shutdown
function handleShutdown(signal: string) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  clearInterval(cleanupInterval);
  server.close(() => {
    try {
      db.close();
      console.log('Database connection closed.');
    } catch {
      // ignore
    }
    process.exit(0);
  });
  // Force exit if hanging
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
