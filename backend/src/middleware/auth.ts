import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@mahii/shared';
import { verifyAccessToken } from '../utils/jwt';
import { sendError } from '../utils/response';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    role: UserRole;
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    sendError(res, 401, 'Authentication required', 'UNAUTHORIZED');
    return;
  }

  const token = header.slice(7).trim();
  if (!token) {
    sendError(res, 401, 'Authentication token missing', 'UNAUTHORIZED');
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.auth = {
      userId: payload.sub,
      role: payload.role,
    };
    next();
  } catch {
    sendError(res, 401, 'Invalid or expired access token', 'INVALID_TOKEN');
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      sendError(res, 401, 'Authentication required', 'UNAUTHORIZED');
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      sendError(res, 403, 'You do not have permission to perform this action', 'FORBIDDEN');
      return;
    }

    next();
  };
}
