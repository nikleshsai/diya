import cors, { type CorsOptions } from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet, { type HelmetOptions } from 'helmet';
import { env } from './env';
import { AppError } from '../middleware/error.middleware';

export const REQUEST_BODY_LIMIT = '1mb';

const LOCALHOST_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();

  if (env.FRONTEND_URL) {
    allowed.add(env.FRONTEND_URL.replace(/\/+$/, ''));
  }
  if (env.ADMIN_URL) {
    allowed.add(env.ADMIN_URL.replace(/\/+$/, ''));
  }
  if (process.env.VERCEL_URL) {
    allowed.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  if (env.NODE_ENV !== 'production') {
    for (const origin of LOCALHOST_DEV_ORIGINS) {
      allowed.add(origin);
    }
  }

  return allowed;
}

const helmetOptions: HelmetOptions = {
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
};

export const securityHeadersMiddleware = helmet(helmetOptions);

const allowedOrigins = getAllowedOrigins();

function isAllowedVercelPreview(origin: string): boolean {
  const hasVercelConfigured = Array.from(allowedOrigins).some((o) => o.endsWith('.vercel.app'));
  if (!hasVercelConfigured) return false;
  return /^https:\/\/diya(-[a-z0-9-]+)*\.vercel\.app$/i.test(origin);
}

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    const normalized = origin.replace(/\/+$/, '');
    if (
      allowedOrigins.has(normalized) ||
      isAllowedVercelPreview(normalized) ||
      (env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized))
    ) {
      callback(null, true);
      return;
    }

    callback(new AppError('Origin not allowed by CORS policy.', 403, 'CORS_ORIGIN_DENIED'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  optionsSuccessStatus: 204,
};

export const corsMiddleware = cors(corsOptions);

export const rateLimitConfig = {
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'production' ? 200 : 1000,
} as const;

export const apiRateLimiter = rateLimit({
  windowMs: rateLimitConfig.windowMs,
  limit: rateLimitConfig.limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
      },
    });
  },
});

export const jsonBodyParser = express.json({ limit: REQUEST_BODY_LIMIT });
export const urlencodedBodyParser = express.urlencoded({
  extended: true,
  limit: REQUEST_BODY_LIMIT,
});
