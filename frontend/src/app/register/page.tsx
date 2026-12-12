'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { AuthUserSummary, UserRole } from '@mahii/shared';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { ScooterBannerIllustration } from '@/components/marketplace/ScooterBannerIllustration';
import { Button } from '@/components/ui/Button';
import { getDefaultPortalPath, useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

type RegisterableRole =
  | UserRole.CUSTOMER
  | UserRole.BUSINESS_PARTNER
  | UserRole.DELIVERY_PARTNER;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();

  const initialRoleParam = searchParams.get('role');
  const initialRole: RegisterableRole =
    initialRoleParam === UserRole.BUSINESS_PARTNER ||
    initialRoleParam === UserRole.DELIVERY_PARTNER
      ? initialRoleParam
      : UserRole.CUSTOMER;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Pune');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<RegisterableRole>(initialRole);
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
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          city: city.trim() || undefined,
          password,
          role,
        }),
      });

      if (!res.success || !res.data) {
        setError(res.message || 'Registration failed');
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
            Create Your MAHII.IN Account
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Join as a Customer, Local Food Business Partner, or Delivery Partner. Admin accounts
            are strictly provisioned internally.
          </p>
        </div>

        <div className="my-6 flex justify-center">
          <ScooterBannerIllustration />
        </div>

        <div className="flex items-center gap-2 text-xs text-amber-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>India-first · INR ₹ · +91 validated</span>
        </div>
      </div>

      {/* Right Form */}
      <div className="p-8 sm:p-10 md:col-span-7">
        <h2 className="text-2xl font-extrabold text-[#132247] dark:text-white">
          Select Role &amp; Register
        </h2>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500">Account Role</label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  { value: UserRole.CUSTOMER, label: 'Customer' },
                  { value: UserRole.BUSINESS_PARTNER, label: 'Business' },
                  { value: UserRole.DELIVERY_PARTNER, label: 'Delivery' },
                ] as const
              ).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRole(item.value)}
                  className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                    role === item.value
                      ? 'border-[#132247] bg-[#132247] text-white shadow-sm dark:border-brand-orange dark:bg-brand-orange'
                      : 'border-slate-200 bg-[#F8FAFD] text-slate-700 hover:border-brand-orange dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="fullName" className="block text-xs font-bold uppercase text-slate-500">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Aarav Kulkarni"
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase text-slate-500">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.in"
                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label htmlFor="phone" className="block text-xs font-bold uppercase text-slate-500">
                Indian Mobile (+91)
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="city" className="block text-xs font-bold uppercase text-slate-500">
                City
              </label>
              <input
                id="city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Pune"
                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase text-slate-500">
                Password (min 8 chars)
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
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
            {submitting ? 'Creating account...' : 'Create MAHII.IN Account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already registered?{' '}
          <Link href="/login" className="font-bold text-brand-orange hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-6 max-w-[1120px] space-y-6 px-2 sm:px-4 lg:px-6">
        <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading registration...</div>}>
          <RegisterForm />
        </Suspense>
        <Footer framed={false} />
      </div>
    </div>
  );
}
