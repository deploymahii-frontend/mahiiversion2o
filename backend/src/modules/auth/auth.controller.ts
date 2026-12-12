import { NextFunction, Request, Response } from 'express';
import { normalizeIndianPhone } from '@mahii/shared';
import { getSmsOtpProvider } from '../../integrations/smsOtp';
import { AuthenticatedRequest } from '../../middleware/auth';
import { AppError } from '../../middleware/errorHandler';
import { sendError, sendSuccess } from '../../utils/response';
import { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.register(req.body);
      sendSuccess(res, 201, 'Account registered successfully', result);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.login(req.body);
      sendSuccess(res, 200, 'Signed in successfully', result);
    } catch (error) {
      next(error);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tokens = await this.authService.refresh(req.body.refreshToken);
      sendSuccess(res, 200, 'Session refreshed', tokens);
    } catch (error) {
      next(error);
    }
  };

  me = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
      }
      const user = await this.authService.getCurrentUser(req.auth.userId);
      sendSuccess(res, 200, 'Authenticated profile fetched', { user });
    } catch (error) {
      next(error);
    }
  };

  requestOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const normalized = normalizeIndianPhone(req.body.phone);
      if (!normalized) {
        throw new AppError(400, 'Enter a valid 10-digit Indian mobile number', 'INVALID_PHONE_NUMBER');
      }

      const provider = getSmsOtpProvider();
      const result = await provider.sendOtp(normalized, '000000');
      if (!result.configured) {
        sendError(res, 503, result.message, 'SMS_PROVIDER_NOT_CONFIGURED');
        return;
      }

      sendSuccess(res, 200, 'OTP dispatched', { phone: normalized });
    } catch (error) {
      next(error);
    }
  };
}
