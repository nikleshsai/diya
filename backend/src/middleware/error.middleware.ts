import type { Request, Response } from 'express';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, code = 'APP_ERROR', isOperational = true) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

interface HttpErrorLike extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
  code?: string;
}

export function errorMiddleware(
  err: HttpErrorLike,
  req: Request,
  res: Response,
  _next: () => void
): void {
  const isProduction = process.env.NODE_ENV === 'production';

  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected server error occurred.';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (err instanceof SyntaxError && (err.type === 'entity.parse.failed' || 'body' in err)) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Invalid JSON payload in request body.';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request payload exceeds the maximum allowed size.';
  } else if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    statusCode = err.statusCode;
    code = err.code || 'REQUEST_ERROR';
    message = err.message || 'Request could not be processed.';
  }

  console.error(`[Error] ${req.method} ${req.originalUrl} -> ${statusCode} (${code}): ${err.message}`);
  if (!isProduction && err.stack && statusCode >= 500) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: isProduction && statusCode >= 500 ? 'An unexpected server error occurred.' : message,
    },
  });
}
