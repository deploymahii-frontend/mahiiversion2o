import crypto from 'node:crypto';
import { AuthUserSummary, UserRole } from '@mahii/shared';
import { isDatabaseConnected, UserModel } from '@mahii/database';

export interface StoredUserRecord {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  role: UserRole;
  isVerified: boolean;
  isActive: boolean;
  city?: string;
  createdAt: Date;
}

export interface CreateUserParams {
  fullName: string;
  email?: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  city?: string;
}

export interface UserRepository {
  findByEmailOrPhone(email?: string, phone?: string): Promise<StoredUserRecord | null>;
  findByIdentifier(identifier: string): Promise<StoredUserRecord | null>;
  findById(id: string): Promise<StoredUserRecord | null>;
  create(params: CreateUserParams): Promise<StoredUserRecord>;
  updateLastLogin(id: string): Promise<void>;
}

export function toAuthUserSummary(user: StoredUserRecord): AuthUserSummary {
  return {
    id: user.id,
    fullName: user.fullName,
    ...(user.email ? { email: user.email } : {}),
    ...(user.phone ? { phone: user.phone } : {}),
    role: user.role,
    isVerified: user.isVerified,
    ...(user.city ? { city: user.city } : {}),
    createdAt: user.createdAt.toISOString(),
  };
}

class MongoUserRepository implements UserRepository {
  async findByEmailOrPhone(email?: string, phone?: string): Promise<StoredUserRecord | null> {
    const clauses: Record<string, unknown>[] = [];
    if (email) clauses.push({ email: email.toLowerCase() });
    if (phone) clauses.push({ phone });
    if (clauses.length === 0) return null;

    const doc = await UserModel.findOne({ $or: clauses, deletedAt: null }).select('+passwordHash');
    return doc ? this.mapDoc(doc) : null;
  }

  async findByIdentifier(identifier: string): Promise<StoredUserRecord | null> {
    const isEmail = identifier.includes('@');
    const query = isEmail ? { email: identifier.toLowerCase() } : { phone: identifier };
    const doc = await UserModel.findOne({ ...query, deletedAt: null }).select('+passwordHash');
    return doc ? this.mapDoc(doc) : null;
  }

  async findById(id: string): Promise<StoredUserRecord | null> {
    const doc = await UserModel.findOne({ _id: id, deletedAt: null });
    return doc ? this.mapDoc(doc) : null;
  }

  async create(params: CreateUserParams): Promise<StoredUserRecord> {
    const doc = await UserModel.create({
      fullName: params.fullName,
      email: params.email?.toLowerCase(),
      phone: params.phone,
      passwordHash: params.passwordHash,
      role: params.role,
      city: params.city,
      authProviders: ['local'],
    });
    return this.mapDoc(doc);
  }

  async updateLastLogin(id: string): Promise<void> {
    await UserModel.updateOne({ _id: id }, { $set: { lastLoginAt: new Date() } });
  }

  private mapDoc(doc: any): StoredUserRecord {
    return {
      id: String(doc._id),
      fullName: doc.fullName,
      email: doc.email,
      phone: doc.phone,
      passwordHash: doc.passwordHash,
      role: doc.role,
      isVerified: Boolean(doc.isEmailVerified || doc.isPhoneVerified),
      isActive: Boolean(doc.isActive),
      city: doc.city,
      createdAt: doc.createdAt ?? new Date(),
    };
  }
}

export class InMemoryUserRepository implements UserRepository {
  private users: StoredUserRecord[] = [];

  async findByEmailOrPhone(email?: string, phone?: string): Promise<StoredUserRecord | null> {
    const found = this.users.find(
      (u) => (email && u.email === email.toLowerCase()) || (phone && u.phone === phone)
    );
    return found ?? null;
  }

  async findByIdentifier(identifier: string): Promise<StoredUserRecord | null> {
    const normalized = identifier.toLowerCase();
    const found = this.users.find(
      (u) => u.email === normalized || u.phone === identifier
    );
    return found ?? null;
  }

  async findById(id: string): Promise<StoredUserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(params: CreateUserParams): Promise<StoredUserRecord> {
    const record: StoredUserRecord = {
      id: crypto.randomUUID(),
      fullName: params.fullName,
      email: params.email?.toLowerCase(),
      phone: params.phone,
      passwordHash: params.passwordHash,
      role: params.role,
      isVerified: false,
      isActive: true,
      city: params.city,
      createdAt: new Date(),
    };
    this.users.push(record);
    return record;
  }

  async updateLastLogin(_id: string): Promise<void> {
    // No-op in test store
  }

  clear(): void {
    this.users = [];
  }
}

export function createDefaultUserRepository(): UserRepository {
  const mongoRepo = new MongoUserRepository();
  const memoryRepo = new InMemoryUserRepository();

  return {
    findByEmailOrPhone: (email, phone) =>
      isDatabaseConnected()
        ? mongoRepo.findByEmailOrPhone(email, phone)
        : memoryRepo.findByEmailOrPhone(email, phone),
    findByIdentifier: (identifier) =>
      isDatabaseConnected()
        ? mongoRepo.findByIdentifier(identifier)
        : memoryRepo.findByIdentifier(identifier),
    findById: (id) =>
      isDatabaseConnected() ? mongoRepo.findById(id) : memoryRepo.findById(id),
    create: (params) =>
      isDatabaseConnected() ? mongoRepo.create(params) : memoryRepo.create(params),
    updateLastLogin: (id) =>
      isDatabaseConnected() ? mongoRepo.updateLastLogin(id) : memoryRepo.updateLastLogin(id),
  };
}
