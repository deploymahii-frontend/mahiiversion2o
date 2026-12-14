'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Clock, ExternalLink, MapPin, Search, ShieldCheck, Utensils } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { apiFetch } from '@/lib/api';
import { getHotelMapUrl } from '@/lib/maps';

interface LiveHotel {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  address: {
    line1?: string;
    area: string;
    city: string;
    pincode: string;
  };
  geo?: {
    coordinates?: [number, number];
  };
  priceTier?: string;
  cuisineTypes?: string[];
  facilities?: string[];
  operatingHoursSummary?: string;
  avgRating?: number;
  reviewCount?: number;
  isOpenNow?: boolean;
}

export default function HotelsDiscoveryPage() {
  const [hotels, setHotels] = useState<LiveHotel[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ category: 'hotel' });
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (openOnly) params.set('openNow', 'true');

    apiFetch<{ shops: LiveHotel[] }>(`/shops?${params.toString()}`)
      .then((res) => {
        if (res.success && res.data) {
          setHotels(res.data.shops ?? []);
        } else {
          setError(res.message);
        }
      })
      .catch(() => {
        setError('Backend API is offline. Start backend on port 4000 to load hotels.');
      })
      .finally(() => setLoading(false));
  }, [searchQuery, openOnly]);

  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
          <div className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/20 px-3 py-0.5 text-[11px] font-bold text-brand-orange">
                <Building2 className="h-3.5 w-3.5" /> 1. Hotel Discovery &amp; Dining
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
                Approved Hotels &amp; Dine-in Restaurants
              </h1>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Discover verified hotels, inspect seating capacity &amp; facilities, and browse live
                menus.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:items-end">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur sm:w-72">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hotel name, cuisine, area..."
                  className="w-full bg-transparent text-sm text-white placeholder:text-slate-300 focus:outline-none"
                />
                <Search className="h-4 w-4 shrink-0 text-brand-orange" />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => setOpenOnly(e.target.checked)}
                  className="rounded accent-brand-orange"
                />
                Open Now Only
              </label>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
              Verified Active Hotels ({hotels.length})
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
                  className="h-60 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : error ? (
            <Card className="mt-4 border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">{error}</p>
            </Card>
          ) : hotels.length === 0 ? (
            <Card className="mt-4 text-center">
              <p className="text-base font-bold text-[#132247] dark:text-white">
                No active hotels found matching your filters.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Hotels appear here only after Admin approval and owner activation.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Link href="/register?role=business_partner">
                  <Button size="sm" className="rounded-full">
                    Register a Hotel
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {hotels.map((hotel) => (
                <div
                  key={hotel._id}
                  className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl dark:border-slate-800 dark:bg-brand-navy"
                >
                  <div className="bg-gradient-to-b from-slate-100 to-slate-200/70 p-5 dark:from-slate-900 dark:to-slate-950">
                    <div className="flex items-center justify-between">
                      <Badge tone={hotel.isOpenNow ? 'green' : 'slate'}>
                        {hotel.isOpenNow ? 'Open' : 'Closed'}
                      </Badge>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        {hotel.priceTier ?? '₹₹'}
                      </span>
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <p className="flex items-start gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-orange" />
                        <span>
                          {hotel.address.line1 ? `${hotel.address.line1}, ` : ''}
                          {hotel.address.area}, {hotel.address.city} — {hotel.address.pincode}
                        </span>
                      </p>
                      <a
                        href={getHotelMapUrl(hotel)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pl-5 text-[11px] font-bold text-brand-orange hover:underline"
                      >
                        Show Hotel Location on Map <ExternalLink className="h-3 w-3" />
                      </a>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-brand-orange" />
                        {hotel.operatingHoursSummary ?? '10:00 AM - 10:30 PM'}
                      </p>
                      {hotel.cuisineTypes && hotel.cuisineTypes.length > 0 && (
                        <p className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Utensils className="h-3.5 w-3.5 text-brand-orange" />
                          {hotel.cuisineTypes.join(' · ')}
                        </p>
                      )}
                    </div>

                    {hotel.facilities && hotel.facilities.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {hotel.facilities.slice(0, 4).map((fac) => (
                          <span
                            key={fac}
                            className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#132247] shadow-sm dark:bg-slate-800 dark:text-slate-200"
                          >
                            {fac}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#132247] p-5 text-white dark:bg-[#0D1733]">
                    <h3 className="truncate text-lg font-extrabold">{hotel.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-300">
                      {hotel.description || 'Verified dine-in hotel & table booking partner'}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-300">
                        {hotel.reviewCount && hotel.reviewCount > 0
                          ? `${hotel.avgRating?.toFixed(1)} ★ (${hotel.reviewCount} reviews)`
                          : 'Table booking available'}
                      </span>
                      <Link href={`/hotels/${hotel.slug}`}>
                        <Button size="sm" className="rounded-full">
                          View Menu &amp; Book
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
