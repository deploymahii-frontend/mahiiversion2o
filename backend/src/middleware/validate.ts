import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { sendError } from '../utils/response';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      sendError(
        res,
        400,
        'Request validation failed',
        'VALIDATION_ERROR',
        result.error.flatten().fieldErrors
      );
      return;
    }
    req.body = result.data;
    next();
  };
}
