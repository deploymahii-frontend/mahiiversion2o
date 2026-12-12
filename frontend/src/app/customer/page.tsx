'use client';

import React from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { UserRole } from '@mahii/shared';
import { MarketplaceWorkspace } from '@/components/marketplace/MarketplaceWorkspace';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';

const ALLOWED_CUSTOMER_ROLES = [UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN];

export default function CustomerPortalPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EBF1FA] dark:bg-brand-obsidian">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Verifying MAHII.IN Customer Portal session...
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EBF1FA] px-4 dark:bg-brand-obsidian">
        <Card className="max-w-md text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-brand-orange dark:bg-orange-950/40">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-brand-navy dark:text-white">
            Sign in required for Customer Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Sign in with your Customer account to access personalized discovery, saved addresses,
            and order tracking.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login">
              <Button>Sign In</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline">Create Account</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!ALLOWED_CUSTOMER_ROLES.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EBF1FA] px-4 dark:bg-brand-obsidian">
        <Card className="max-w-md text-center">
          <Badge tone="amber">Role Isolation Enforced</Badge>
          <h1 className="mt-3 text-xl font-bold text-brand-navy dark:text-white">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your signed-in role (<span className="font-semibold">{user.role}</span>) does not have
            access to Customer Portal.
          </p>
          <div className="mt-6 flex justify-center">
            <Link href="/">
              <Button variant="outline">Back to Marketplace</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <MarketplaceWorkspace mode="customer" />;
}
