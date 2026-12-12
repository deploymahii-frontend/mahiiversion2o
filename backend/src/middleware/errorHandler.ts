import { NextFunction, Request, Response } from 'express';
import { sendError } from '../utils/response';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, code: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  sendError(res, 404, 'Requested API endpoint was not found', 'NOT_FOUND');
}

export function globalErrorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message, err.code, err.details);
    return;
  }

  console.error('[API Error]', err.message);
  sendError(res, 500, 'An unexpected internal error occurred', 'INTERNAL_SERVER_ERROR');
}
