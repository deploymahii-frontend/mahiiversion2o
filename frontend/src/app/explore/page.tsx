'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Clock, MapPin, Plus, Search, ShoppingBag } from 'lucide-react';
import { BusinessCategory, DietaryType, formatINR } from '@mahii/shared';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { apiFetch } from '@/lib/api';

interface LiveShop {
  _id: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  description?: string;
  address: {
    area: string;
    city: string;
  };
  priceTier?: string;
  cuisineTypes?: string[];
  operatingHoursSummary?: string;
  isOpenNow?: boolean;
}

interface LiveProduct {
  _id: string;
  shopId: string;
  name: string;
  categoryName: string;
  dietaryType: DietaryType;
  pricePaise: number;
  prepTimeMinutes: number;
  isSoldOut: boolean;
}

const CATEGORY_TABS = [
  { label: 'All', value: '', thumb: '/images/indian-thali.jpg' },
  { label: '1. Hotels', value: BusinessCategory.HOTEL, thumb: '/images/biryani-handi.svg' },
  { label: '2. Mess & Tiffin', value: BusinessCategory.MESS, thumb: '/images/indian-thali.jpg' },
  { label: 'Restaurants', value: BusinessCategory.RESTAURANT, thumb: '/images/biryani-handi.svg' },
  { label: '3. Sweets & Bakery', value: BusinessCategory.SWEETS, thumb: '/images/indian-sweets.jpg' },
  { label: 'Cafes', value: BusinessCategory.CAFE, thumb: '/images/masala-dosa.jpg' },
];

function ExploreContent() {
  const searchParams = useSearchParams();
  const [shops, setShops] = useState<LiveShop[]>([]);
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get('category') ?? ''
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [bag, setBag] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (selectedCategory) params.set('category', selectedCategory);
    else if (searchParams.get('categoryGroup')) {
      params.set('categoryGroup', searchParams.get('categoryGroup')!);
    }
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    const qs = params.toString() ? `?${params.toString()}` : '';

    apiFetch<{ shops: LiveShop[]; products: LiveProduct[] }>(`/shops${qs}`)
      .then((res) => {
        if (res.success && res.data) {
          setShops(res.data.shops ?? []);
          setProducts(res.data.products ?? []);
        } else {
          setError(res.message);
        }
      })
      .catch(() => {
        setError('Backend API is offline. Start backend on port 4000 to load live shops.');
      })
      .finally(() => setLoading(false));
  }, [selectedCategory, searchQuery]);

  const bagCount = Object.values(bag).reduce((sum, q) => sum + q, 0);
  const bagTotalPaise = Object.entries(bag).reduce((sum, [id, qty]) => {
    const item = products.find((p) => p._id === id);
    return sum + (item ? item.pricePaise * qty : 0);
  }, 0);

  return (
    <div className="mx-auto mt-4 max-w-[1440px] px-2 sm:px-4 lg:px-6">
      <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
          <div>
            <span className="rounded-full bg-brand-orange/20 px-3 py-0.5 text-[11px] font-bold text-brand-orange">
              Live MongoDB Directory
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
              Explore Hotels, Mess Services &amp; Local Shops
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Only Admin-approved &amp; active businesses from version2o are displayed here.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hotels, cuisines, or area..."
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-300 focus:outline-none"
            />
            <Search className="h-4 w-4 shrink-0 text-brand-orange" />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          {CATEGORY_TABS.map((tab) => {
            const active = selectedCategory === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setSelectedCategory(tab.value)}
                className={`flex items-center gap-2 rounded-full border p-1.5 pr-4 text-xs font-bold transition ${
                  active
                    ? 'border-[#132247] bg-[#132247] text-white shadow-md dark:border-brand-orange dark:bg-brand-orange'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-brand-orange dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
                }`}
              >
                <img src={tab.thumb} alt={tab.label} className="h-7 w-7 rounded-full object-cover" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <h2 className="mt-8 text-lg font-extrabold text-[#132247] dark:text-white">
          Verified Businesses ({shops.length})
        </h2>

        {loading && (
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <Card className="mt-4 border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">{error}</p>
          </Card>
        )}

        {!loading && !error && shops.length === 0 && (
          <Card className="mt-4 text-center">
            <p className="text-base font-bold text-[#132247] dark:text-white">
              No verified businesses match this category yet.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Businesses appear publicly only after Partner onboarding and Admin verification approval
              (and Hotel activation for hotels).
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link href="/register?role=business_partner">
                <Button size="sm" className="rounded-full">
                  Register a Business
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {!loading && !error && shops.length > 0 && (
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {shops.map((shop) => (
              <div
                key={shop._id}
                className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl dark:border-slate-800 dark:bg-brand-navy"
              >
                <div className="bg-gradient-to-b from-slate-100 to-slate-200/70 p-4 dark:from-slate-900 dark:to-slate-950">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#132247] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      {shop.category}
                    </span>
                    <Badge tone={shop.isOpenNow ? 'green' : 'slate'}>
                      {shop.isOpenNow ? 'Open Now' : 'Closed'}
                    </Badge>
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                    {shop.address.area}, {shop.address.city}
                  </p>
                  {shop.cuisineTypes && shop.cuisineTypes.length > 0 && (
                    <p className="mt-1 text-xs text-slate-500">{shop.cuisineTypes.join(' · ')}</p>
                  )}
                </div>

                <div className="bg-[#132247] p-5 text-white dark:bg-[#0D1733]">
                  <h3 className="truncate text-base font-extrabold">{shop.name}</h3>
                  <p className="mt-1 truncate text-xs text-slate-300">
                    {shop.description || shop.operatingHoursSummary}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-300">{shop.priceTier ?? '₹₹'}</span>
                    {shop.category === BusinessCategory.HOTEL ? (
                      <Link
                        href={`/hotels/${shop.slug}`}
                        className="rounded-full bg-brand-orange px-3 py-1 font-bold text-white hover:bg-brand-orangeHover"
                      >
                        View Hotel
                      </Link>
                    ) : (
                      <Link
                        href={`/shops/${shop.slug}`}
                        className="rounded-full bg-brand-orange px-3 py-1 font-bold text-white hover:bg-brand-orangeHover"
                      >
                        View Menu &amp; Order
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && products.length > 0 && (
          <>
            <h2 className="mt-10 text-lg font-extrabold text-[#132247] dark:text-white">
              Available Menu Items ({products.length})
            </h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((dish) => (
                <div
                  key={dish._id}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-brand-navy"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brand-orange">{dish.categoryName}</span>
                    <button
                      type="button"
                      disabled={dish.isSoldOut}
                      onClick={() =>
                        setBag((prev) => ({
                          ...prev,
                          [dish._id]: (prev[dish._id] ?? 0) + 1,
                        }))
                      }
                      aria-label={`Add ${dish.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#132247] text-white hover:bg-brand-orange disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="mt-2 truncate text-sm font-extrabold text-[#132247] dark:text-white">
                    {dish.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" /> {dish.prepTimeMinutes} mins
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-base font-extrabold tabular-nums text-[#132247] dark:text-white">
                      {formatINR(dish.pricePaise)}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {dish.dietaryType}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {bagCount > 0 && (
        <div className="sticky bottom-4 z-30 mx-auto mt-4 w-[calc(100%-1rem)] max-w-md rounded-2xl border border-brand-orange/40 bg-[#132247] px-5 py-3.5 text-white shadow-2xl">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-bold">
              <ShoppingBag className="h-4 w-4 text-brand-orange" />
              {bagCount} item(s) · {formatINR(bagTotalPaise)}
            </span>
          </div>
        </div>
      )}

      <Footer framed={false} />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading directory...</div>}>
        <ExploreContent />
      </Suspense>
    </div>
  );
}
