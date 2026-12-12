'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChefHat, Clock, MapPin, Search, ShieldCheck } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { apiFetch } from '@/lib/api';

interface LiveMessShop {
  _id: string;
  name: string;
  slug: string;
  category: string;
  description?: string;
  address: {
    area: string;
    city: string;
    pincode: string;
  };
  priceTier?: string;
  cuisineTypes?: string[];
  operatingHoursSummary?: string;
  isOpenNow?: boolean;
}

export default function MessDiscoveryPage() {
  const [shops, setShops] = useState<LiveMessShop[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ categoryGroup: 'mess_tiffin' });
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    apiFetch<{ shops: LiveMessShop[] }>(`/shops?${params.toString()}`)
      .then((res) => {
        if (res.success && res.data) {
          setShops(res.data.shops ?? []);
        } else {
          setError(res.message);
        }
      })
      .catch(() => {
        setError('Backend API is offline. Start backend on port 4000 to load mess services.');
      })
      .finally(() => setLoading(false));
  }, [searchQuery]);

  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
          <div className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/20 px-3 py-0.5 text-[11px] font-bold text-brand-orange">
                <ChefHat className="h-3.5 w-3.5" /> 2. Mess &amp; Tiffin Services
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
                Homestyle Daily Mess &amp; Tiffin Kitchens
              </h1>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                View today&apos;s breakfast, lunch, and dinner thalis and order for delivery or
                takeaway.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur sm:w-72">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search mess name or area..."
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-300 focus:outline-none"
              />
              <Search className="h-4 w-4 shrink-0 text-brand-orange" />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
              Approved Mess &amp; Tiffin Providers ({shops.length})
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <ShieldCheck className="h-4 w-4" /> Real MongoDB version2o records
            </span>
          </div>

          {loading ? (
            <div className="mt-4 grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-56 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : error ? (
            <Card className="mt-4 border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">{error}</p>
            </Card>
          ) : shops.length === 0 ? (
            <Card className="mt-4 text-center">
              <p className="text-base font-bold text-[#132247] dark:text-white">
                No approved mess or tiffin services found yet.
              </p>
              <div className="mt-4 flex justify-center">
                <Link href="/register?role=business_partner">
                  <Button size="sm" className="rounded-full">
                    Register a Mess / Tiffin Service
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => (
                <div
                  key={shop._id}
                  className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl dark:border-slate-800 dark:bg-brand-navy"
                >
                  <div className="bg-gradient-to-b from-slate-100 to-slate-200/70 p-5 dark:from-slate-900 dark:to-slate-950">
                    <div className="flex items-center justify-between">
                      <Badge tone={shop.isOpenNow ? 'green' : 'slate'}>
                        {shop.isOpenNow ? 'Open' : 'Serving Hours'}
                      </Badge>
                      <span className="text-xs font-bold uppercase text-slate-500">
                        {shop.category}
                      </span>
                    </div>
                    <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                      {shop.address.area}, {shop.address.city} — {shop.address.pincode}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-brand-orange" />
                      {shop.operatingHoursSummary ?? 'Lunch & Dinner Tiffins'}
                    </p>
                  </div>

                  <div className="bg-[#132247] p-5 text-white dark:bg-[#0D1733]">
                    <h3 className="truncate text-lg font-extrabold">{shop.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-300">
                      {shop.description || 'Daily homestyle tiffin & mess service'}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-300">
                        {shop.priceTier ?? '₹'} · Daily Menu
                      </span>
                      <Link href={`/shops/${shop.slug}`}>
                        <Button size="sm" className="rounded-full">
                          View Menu &amp; Order
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
