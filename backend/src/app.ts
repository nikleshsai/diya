import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  apiRateLimiter,
  corsMiddleware,
  jsonBodyParser,
  securityHeadersMiddleware,
  urlencodedBodyParser,
} from './config/middleware';
import { errorMiddleware } from './middleware/error.middleware';
import { notFoundMiddleware } from './middleware/not-found.middleware';
import healthRoutes from './routes/health.routes';
import authRoutes from './routes/auth.routes';
import collectionRoutes from './routes/collection.routes';
import designRoutes from './routes/design.routes';
import colorRoutes from './routes/color.routes';
import customerRoutes from './routes/customer.routes';
import orderRoutes from './routes/order.routes';
import billingRoutes from './routes/billing.routes';
import storageRoutes from './routes/storage.routes';
import tallyRoutes from './routes/tally.routes';

const app = express();

// 1. Security headers
app.use(securityHeadersMiddleware);

// 2. CORS
app.use(corsMiddleware);

// 3. API rate limiting
app.use(apiRateLimiter);

// 4. JSON request body parsing
app.use(jsonBodyParser);

// 5. URL-encoded request body parsing
app.use(urlencodedBodyParser);

// 6. Root endpoint
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    service: 'Diya Boutique Backend',
    status: 'ok',
    message: 'Diya Boutique backend server is running.',
  });
});

// 7. API routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/designs', designRoutes);
app.use('/api/colors', colorRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/billing/tally', tallyRoutes);
app.use('/api/storage', storageRoutes);

// Optional single-domain static hosting (when SERVE_STATIC_APPS=true)
if (process.env.SERVE_STATIC_APPS === 'true') {
  const adminDist = path.resolve(__dirname, '../../admin/dist');
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');

  if (fs.existsSync(adminDist)) {
    app.get('/admin', (_req, res) => res.redirect(301, '/admin/'));
    app.use('/admin', express.static(adminDist));
    app.use('/admin', (_req, res) => {
      res.sendFile(path.join(adminDist, 'index.html'));
    });
  }

  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path === '/api' || req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }
}

// 8. 404 Not Found handler
app.use(notFoundMiddleware);

// 9. Centralised error handler
app.use(errorMiddleware);

export default app;
