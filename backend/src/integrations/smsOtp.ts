import { env } from '../config/env';

export interface OtpDispatchResult {
  configured: boolean;
  provider: string;
  dispatched: boolean;
  message: string;
}

export interface SmsOtpProvider {
  sendOtp(phoneE164: string, code: string): Promise<OtpDispatchResult>;
}

/**
 * Safe fallback provider that never pretends SMS OTP delivery is live when
 * production SMS credentials are unconfigured.
 */
class UnconfiguredSmsProvider implements SmsOtpProvider {
  async sendOtp(_phoneE164: string, _code: string): Promise<OtpDispatchResult> {
    return {
      configured: false,
      provider: env.SMS_PROVIDER || 'unconfigured',
      dispatched: false,
      message:
        'Indian SMS OTP provider is not configured. Add SMS_PROVIDER and SMS_API_KEY in environment settings.',
    };
  }
}

export function getSmsOtpProvider(): SmsOtpProvider {
  return new UnconfiguredSmsProvider();
}
