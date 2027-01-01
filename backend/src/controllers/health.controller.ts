import type { Request, Response } from 'express';
import { env } from '../config/env';

export function getHealthStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    message: 'Diya Boutique backend is healthy.',
    data: {
      application: 'Diya Boutique Backend',
      status: 'healthy',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptime: Number(process.uptime().toFixed(2)),
    },
  });
}
