'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { AuthUserSummary } from '@mahii/shared';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { ScooterBannerIllustration } from '@/components/marketplace/ScooterBannerIllustration';
import { Button } from '@/components/ui/Button';
import { getDefaultPortalPath, useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await apiFetch<{
        user: AuthUserSummary;
        tokens: { accessToken: string; refreshToken: string };
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });

      if (!res.success || !res.data) {
        setError(res.message || 'Sign in failed');
        return;
      }

      setSession(res.data.user, res.data.tokens.accessToken, res.data.tokens.refreshToken);
      router.push(getDefaultPortalPath(res.data.user.role));
    } catch {
      setError('Unable to reach MAHII.IN API. Ensure backend server is running on port 4000.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-6 max-w-[1120px] space-y-6 px-2 sm:px-4 lg:px-6">
        <main className="grid overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0B1739] md:grid-cols-12">
          {/* Left Royal Navy Brand Panel */}
          <div className="flex flex-col justify-between bg-gradient-to-br from-[#132247] via-[#1B2F63] to-[#101828] p-8 text-white md:col-span-5">
            <div>
              <div className="flex items-center gap-2.5">
                <BrandLogo size="md" />
                <span className="text-lg font-extrabold">
                  MAHII<span className="text-brand-orange">.IN</span>
                </span>
              </div>
              <h1 className="mt-6 text-2xl font-extrabold leading-snug">
                Welcome Back to Apna Local Food Marketplace
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Sign in with your email or Indian mobile number (+91) to enter your Customer,
                Business Partner, Delivery, or Admin portal.
              </p>
            </div>

            <div className="my-6 flex justify-center">
              <ScooterBannerIllustration />
            </div>

            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Protected by scrypt hashing &amp; server-side RBAC</span>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 sm:p-10 md:col-span-7">
            <h2 className="text-2xl font-extrabold text-[#132247] dark:text-white">
              Sign In
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Enter your registered email or 10-digit Indian mobile number.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="identifier" className="block text-xs font-bold uppercase text-slate-500">
                  Email or Mobile Number (+91)
                </label>
                <input
                  id="identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.in or 9876543210"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-3 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-bold uppercase text-slate-500">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-3 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <Button type="submit" disabled={submitting} className="w-full rounded-full py-3">
                {submitting ? 'Signing in...' : 'Sign In to Portal'}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              New to MAHII.IN?{' '}
              <Link href="/register" className="font-bold text-brand-orange hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
