import type { NextFunction, Request, Response } from 'express';
import { AppError } from './error.middleware';
import { verifyAdminAccessToken } from '../services/auth.service';

export async function requireAdminAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authorization Bearer token is required.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authorization Bearer token is empty.', 401, 'UNAUTHORIZED');
    }

    const admin = await verifyAdminAccessToken(token);
    req.adminUser = admin;
    req.accessToken = token;
    next();
  } catch (err) {
    next(err);
  }
}

export function hasPermission(permissions: string[], required: string): boolean {
  if (permissions.includes('*')) return true;
  if (permissions.includes(required)) return true;
  const [resource] = required.split(':');
  return Boolean(resource && permissions.includes(`${resource}:*`));
}

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!hasPermission(req.adminUser.permissions, permission)) {
      next(
        new AppError(
          `You do not have permission to perform '${permission}'.`,
          403,
          'INSUFFICIENT_PERMISSIONS'
        )
      );
      return;
    }

    next();
  };
}
