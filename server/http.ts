import type { Express } from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';

export const JSON_BODY_LIMIT = '256kb';
export const WEBHOOK_BODY_LIMIT = '1mb';

const DEVELOPMENT_CORS_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];

export function getCorsOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const configured = String(env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
  if (configured.length > 0) return configured;
  return env.NODE_ENV === 'production' ? [] : DEVELOPMENT_CORS_ORIGINS;
}

export function applyHttpHardening(app: Express): void {
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy:
        process.env.NODE_ENV === 'production'
          ? {
              directives: {
                defaultSrc: ["'self'"],
                baseUri: ["'self'"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                formAction: ["'self'"],
                scriptSrc: ["'self'", 'https://checkout.razorpay.com', 'https://cdn.razorpay.com'],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
                imgSrc: ["'self'", 'data:', 'https:'],
                connectSrc: [
                  "'self'",
                  'https://api.razorpay.com',
                  'https://checkout.razorpay.com',
                  'https://lumberjack.razorpay.com',
                  'https://nominatim.openstreetmap.org',
                ],
                frameSrc: ['https://api.razorpay.com', 'https://checkout.razorpay.com'],
                workerSrc: ["'self'", 'blob:'],
              },
            }
          : false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    }),
  );

  const allowedOrigins = getCorsOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        return callback(null, allowedOrigins.includes(origin));
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'x-request-id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 86_400,
    }),
  );

  app.use(compression());
}
