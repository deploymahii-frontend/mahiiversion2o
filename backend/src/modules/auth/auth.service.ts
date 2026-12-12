import { AuthUserSummary, normalizeIndianPhone } from '@mahii/shared';
import { AppError } from '../../middleware/errorHandler';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { hashPassword, verifyPassword } from '../../utils/password';
import { LoginInput, RegisterInput } from './auth.schemas';
import { toAuthUserSummary, UserRepository } from './auth.repository';

export interface AuthResult {
  user: AuthUserSummary;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedPhone = input.phone ? normalizeIndianPhone(input.phone) : undefined;
    if (input.phone && !normalizedPhone) {
      throw new AppError(
        400,
        'Enter a valid 10-digit Indian mobile number (+91)',
        'INVALID_PHONE_NUMBER'
      );
    }

    const email = input.email?.toLowerCase();
    const existing = await this.userRepo.findByEmailOrPhone(email, normalizedPhone ?? undefined);
    if (existing) {
      throw new AppError(
        409,
        'An account with this email or mobile number already exists',
        'USER_ALREADY_EXISTS'
      );
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.userRepo.create({
      fullName: input.fullName,
      email,
      phone: normalizedPhone ?? undefined,
      passwordHash,
      role: input.role,
      city: input.city,
    });

    return {
      user: toAuthUserSummary(created),
      tokens: {
        accessToken: signAccessToken(created.id, created.role),
        refreshToken: signRefreshToken(created.id, created.role),
      },
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const trimmed = input.identifier.trim();
    const lookupIdentifier = trimmed.includes('@')
      ? trimmed.toLowerCase()
      : normalizeIndianPhone(trimmed) ?? trimmed;

    const user = await this.userRepo.findByIdentifier(lookupIdentifier);
    if (!user || !user.passwordHash) {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError(403, 'Account is deactivated. Please contact MAHII.IN support.', 'ACCOUNT_DISABLED');
    }

    const validPassword = await verifyPassword(input.password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }

    await this.userRepo.updateLastLogin(user.id);

    return {
      user: toAuthUserSummary(user),
      tokens: {
        accessToken: signAccessToken(user.id, user.role),
        refreshToken: signRefreshToken(user.id, user.role),
      },
    };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const payload = verifyRefreshToken(refreshToken);
      const user = await this.userRepo.findById(payload.sub);
      if (!user || !user.isActive) {
        throw new AppError(401, 'Session is no longer valid', 'INVALID_REFRESH_TOKEN');
      }

      return {
        accessToken: signAccessToken(user.id, user.role),
        refreshToken: signRefreshToken(user.id, user.role),
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }
  }

  async getCurrentUser(userId: string): Promise<AuthUserSummary> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new AppError(404, 'User account not found', 'USER_NOT_FOUND');
    }
    return toAuthUserSummary(user);
  }
}
