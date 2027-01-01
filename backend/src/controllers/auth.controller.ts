import type { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import type { LoginInput } from '../validators/auth.validator';

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as LoginInput;
    const session = await authService.loginAdmin(email, password);
    res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      data: session,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.accessToken) {
      await authService.logoutAdmin(req.accessToken);
    }
    res.status(200).json({
      success: true,
      message: 'Admin logout successful.',
    });
  } catch (err) {
    next(err);
  }
}

export function getMe(req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: {
      admin: req.adminUser,
    },
  });
}
