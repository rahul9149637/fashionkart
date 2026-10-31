import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const currentDir = path.dirname(fileURLToPath(import.meta.url));
if (process.env.NODE_ENV === 'production' && !process.env.AUTH_SECRET) {
  throw new Error('AUTH_SECRET must be set before starting in production');
}
const { apiRouter } = await import('./server/apiRouter.ts');

app.use(express.json());

// API Endpoints
app.use('/api', apiRouter);

// Serve production frontend assets if dist exists
const distPath = path.resolve(currentDir, 'dist');
app.use('/assets', express.static(path.resolve(currentDir, 'src/assets')));
app.use(express.static(distPath));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  if (!existsSync(path.join(distPath, 'index.html'))) {
    return res.status(503).send('Frontend assets are not built. Run npm run build first.');
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`FashionKart Server listening at http://localhost:${PORT}`);
});
