import crypto from 'node:crypto';
import 'dotenv/config';
import { UserRole } from '@mahii/shared';
import { connectDatabase, disconnectDatabase } from '../connection';
import { UserModel } from '../models';

function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

async function createAdminAccount(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME?.trim() || 'MAHII.IN Admin';

  if (!email || !password || password.length < 8) {
    console.error(
      '[Admin CLI] Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in environment before running.'
    );
    process.exitCode = 1;
    return;
  }

  const connected = await connectDatabase();
  if (!connected) {
    process.exitCode = 1;
    return;
  }

  try {
    const existing = await UserModel.findOne({ email });
    if (existing) {
      existing.role = UserRole.ADMIN;
      existing.passwordHash = hashPasswordSync(password);
      existing.isEmailVerified = true;
      await existing.save();
      console.info(`[Admin CLI] Updated existing user ${email} to role=admin.`);
    } else {
      await UserModel.create({
        fullName,
        email,
        passwordHash: hashPasswordSync(password),
        role: UserRole.ADMIN,
        isEmailVerified: true,
        city: 'Kolhapur',
      });
      console.info(`[Admin CLI] Created admin user ${email}.`);
    }
  } finally {
    await disconnectDatabase();
  }
}

createAdminAccount().catch((err) => {
  console.error('[Admin CLI] Failed:', err);
  process.exit(1);
});
