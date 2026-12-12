'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  PhoneCall,
  Plus,
  ShoppingBag,
  Truck,
  Utensils,
} from 'lucide-react';
import { DietaryType, formatINR, FulfillmentType } from '@mahii/shared';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

interface ShopDetail {
  _id: string;
  name: string;
  slug: string;
  category: string;
  description?: string;
  phone: string;
  address: {
    line1: string;
    area: string;
    city: string;
    state: string;
    pincode: string;
  };
  operatingHoursSummary: string;
  isOpenNow: boolean;
}

interface DailyMenuItem {
  _id: string;
  menuDate: string;
  mealSlot: 'breakfast' | 'lunch' | 'dinner';
  title: string;
  items: string[];
  dietaryType: DietaryType;
  pricePaise: number;
  availablePlates: number;
}

interface ShopProduct {
  _id: string;
  name: string;
  description?: string;
  categoryName: string;
  dietaryType: DietaryType;
  pricePaise: number;
  prepTimeMinutes: number;
  isSoldOut: boolean;
}

interface SavedAddress {
  _id: string;
  label: 'Home' | 'Hostel' | 'Work' | 'Other';
  recipientName: string;
  phone: string;
  line1: string;
  area: string;
  city: string;
  pincode: string;
}

export default function ShopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { user, accessToken } = useAuth();
  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [dailyMenus, setDailyMenus] = useState<DailyMenuItem[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [orderType, setOrderType] = useState<FulfillmentType>(FulfillmentType.DELIVERY);
  const [bag, setBag] = useState<Record<string, number>>({});
  const [selectedDailyMenuId, setSelectedDailyMenuId] = useState<string | null>(null);
  const [dailyMenuQty, setDailyMenuQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Address inline form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState<'Home' | 'Hostel' | 'Work' | 'Other'>('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrArea, setAddrArea] = useState('');
  const [addrCity, setAddrCity] = useState('Kolhapur');
  const [addrPin, setAddrPin] = useState('416234');

  const loadShop = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        shop: ShopDetail;
        products: ShopProduct[];
        dailyMenus?: DailyMenuItem[];
      }>(`/shops/${encodeURIComponent(slug)}`);
      if (res.success && res.data) {
        setShop(res.data.shop);
        setProducts(res.data.products ?? []);
        setDailyMenus(res.data.dailyMenus ?? []);
      } else {
        setError(res.message || 'Shop not found');
      }
    } catch {
      setError('Unable to reach backend API');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const loadAddresses = useCallback(async () => {
    if (!accessToken) return;
    const res = await apiFetch<{ addresses: SavedAddress[] }>('/users/addresses', {
      token: accessToken,
    });
    if (res.success && res.data) {
      setAddresses(res.data.addresses);
      if (res.data.addresses.length > 0 && !selectedAddressId) {
        setSelectedAddressId(res.data.addresses[0]._id);
      }
    }
  }, [accessToken, selectedAddressId]);

  useEffect(() => {
    loadShop();
  }, [loadShop]);

  useEffect(() => {
    if (user) {
      setAddrName((prev) => prev || user.fullName);
      setAddrPhone((prev) => prev || user.phone || '');
    }
    loadAddresses();
  }, [user, loadAddresses]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setOrderError(null);
    const res = await apiFetch<{ address: SavedAddress }>('/users/addresses', {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({
        label: addrLabel,
        recipientName: addrName,
        phone: addrPhone,
        line1: addrLine1,
        area: addrArea,
        city: addrCity,
        pincode: addrPin,
        isDefault: addresses.length === 0,
      }),
    });
    if (!res.success || !res.data) {
      setOrderError(res.message);
      return;
    }
    setShowAddrForm(false);
    setAddrLine1('');
    setSelectedAddressId(res.data.address._id);
    await loadAddresses();
  };

  const subtotalPaise =
    Object.entries(bag).reduce((sum, [id, qty]) => {
      const p = products.find((item) => item._id === id);
      return sum + (p ? p.pricePaise * qty : 0);
    }, 0) +
    (selectedDailyMenuId
      ? (dailyMenus.find((m) => m._id === selectedDailyMenuId)?.pricePaise ?? 0) * dailyMenuQty
      : 0);

  const deliveryFeePaise =
    orderType === FulfillmentType.DELIVERY && subtotalPaise > 0
      ? subtotalPaise >= 30000
        ? 0
        : 2500
      : 0;
  const totalPaise = subtotalPaise + deliveryFeePaise;

  const handlePlaceOrder = async () => {
    if (!shop || !accessToken || !user) return;
    setOrderError(null);
    setOrderFeedback(null);
    setSubmitting(true);

    const items = Object.entries(bag)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));

    try {
      const res = await apiFetch<{ order: { orderNumber: string; totalPaise: number } }>(
        '/orders',
        {
          method: 'POST',
          token: accessToken,
          body: JSON.stringify({
            shopId: shop._id,
            orderType,
            customerName: user.fullName,
            ...(orderType === FulfillmentType.DELIVERY ? { addressId: selectedAddressId } : {}),
            ...(selectedDailyMenuId
              ? { dailyMenuId: selectedDailyMenuId, dailyMenuQuantity: dailyMenuQty }
              : {}),
            items,
          }),
        }
      );

      if (!res.success || !res.data) {
        setOrderError(res.message);
        return;
      }

      setBag({});
      setSelectedDailyMenuId(null);
      setOrderFeedback(
        `Order ${res.data.order.orderNumber} placed (${formatINR(res.data.order.totalPaise)})! Track status in My Orders.`
      );
      await loadShop();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#132247] hover:text-brand-orange dark:text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Explore
            </Link>
            {user && (
              <Link
                href="/customer/bookings"
                className="rounded-full bg-[#132247] px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-orange"
              >
                Track My Orders
              </Link>
            )}
          </div>

          {loading ? (
            <div className="mt-6 h-60 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-900" />
          ) : error || !shop ? (
            <Card className="mt-6 text-center">
              <h1 className="text-xl font-bold">{error || 'Shop not available'}</h1>
            </Card>
          ) : (
            <div className="mt-5 space-y-6">
              {/* Shop Header */}
              <div className="rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="orange">{shop.category}</Badge>
                  <Badge tone={shop.isOpenNow ? 'green' : 'slate'}>
                    {shop.isOpenNow ? 'Open Now' : 'Check Hours'}
                  </Badge>
                </div>
                <h1 className="mt-3 text-3xl font-extrabold">{shop.name}</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  {shop.description || 'Verified food partner on MAHII.IN'}
                </p>
                <div className="mt-4 flex flex-wrap gap-5 text-xs text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-brand-orange" />
                    {shop.address.line1}, {shop.address.area}, {shop.address.city} —{' '}
                    {shop.address.pincode}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <PhoneCall className="h-4 w-4 text-brand-orange" />
                    {shop.phone}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-brand-orange" />
                    {shop.operatingHoursSummary}
                  </span>
                </div>
              </div>

              {orderFeedback && (
                <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" /> {orderFeedback}
                  </span>
                  <Link href="/customer/bookings" className="underline">
                    View Order →
                  </Link>
                </div>
              )}

              {orderError && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {orderError}
                </div>
              )}

              {/* Daily Mess / Tiffin Menus */}
              {dailyMenus.length > 0 && (
                <Card className="rounded-3xl">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5 text-brand-orange" />
                    <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                      Today&apos;s Daily Mess &amp; Tiffin Menus
                    </h2>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {dailyMenus.map((dm) => {
                      const selected = selectedDailyMenuId === dm._id;
                      return (
                        <div
                          key={dm._id}
                          className={`rounded-2xl border p-4 transition ${
                            selected
                              ? 'border-brand-orange bg-orange-50/40 dark:bg-orange-950/20'
                              : 'border-slate-200 bg-[#F8FAFD] dark:border-slate-800 dark:bg-slate-900/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <Badge tone="navy">
                              {dm.menuDate} · {dm.mealSlot.toUpperCase()}
                            </Badge>
                            <Badge tone="green">{dm.availablePlates} plates left</Badge>
                          </div>
                          <h3 className="mt-2 font-extrabold text-[#132247] dark:text-white">
                            {dm.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {dm.items.join(' · ')}
                          </p>
                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-base font-extrabold text-brand-orange">
                              {formatINR(dm.pricePaise)}
                            </span>
                            <Button
                              size="sm"
                              variant={selected ? 'secondary' : 'primary'}
                              disabled={dm.availablePlates <= 0}
                              onClick={() =>
                                setSelectedDailyMenuId((prev) => (prev === dm._id ? null : dm._id))
                              }
                              className="rounded-full"
                            >
                              {selected ? 'Selected ✓' : 'Select Tiffin'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {/* Menu + Delivery / Takeaway Checkout */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="rounded-3xl lg:col-span-7">
                  <div className="flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-brand-orange" />
                    <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                      Menu Items ({products.length})
                    </h2>
                  </div>

                  {products.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">
                      {dailyMenus.length > 0
                        ? 'Order from today’s Daily Mess Menu above.'
                        : 'No items added by this shop yet.'}
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {products.map((p) => (
                        <div
                          key={p._id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <div>
                            <p className="font-bold text-[#132247] dark:text-white">{p.name}</p>
                            <p className="text-xs text-slate-500">
                              {p.categoryName} · {p.dietaryType} ·{' '}
                              <strong className="text-brand-orange">
                                {formatINR(p.pricePaise)}
                              </strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {(bag[p._id] ?? 0) > 0 && (
                              <span className="text-xs font-extrabold text-brand-orange">
                                ×{bag[p._id]}
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={p.isSoldOut}
                              onClick={() =>
                                setBag((prev) => ({
                                  ...prev,
                                  [p._id]: (prev[p._id] ?? 0) + 1,
                                }))
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#132247] text-white hover:bg-brand-orange disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                {/* Delivery / Takeaway Checkout Panel */}
                <Card className="rounded-3xl lg:col-span-5">
                  <div className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-brand-orange" />
                    <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                      Delivery &amp; Checkout
                    </h2>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderType(FulfillmentType.DELIVERY)}
                      className={`rounded-full px-3 py-2 text-xs font-bold ${
                        orderType === FulfillmentType.DELIVERY
                          ? 'bg-[#132247] text-white'
                          : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Home Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderType(FulfillmentType.TAKEAWAY)}
                      className={`rounded-full px-3 py-2 text-xs font-bold ${
                        orderType === FulfillmentType.TAKEAWAY
                          ? 'bg-[#132247] text-white'
                          : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Self Takeaway
                    </button>
                  </div>

                  {!user ? (
                    <div className="mt-5 rounded-2xl border border-slate-200 p-4 text-center dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Sign in to place a Delivery or Takeaway order.
                      </p>
                      <Link href="/login" className="mt-3 inline-block">
                        <Button size="sm" className="rounded-full">
                          Sign In
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {orderType === FulfillmentType.DELIVERY && (
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase text-slate-500">
                              Delivery Address
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowAddrForm((p) => !p)}
                              className="text-xs font-bold text-brand-orange hover:underline"
                            >
                              {showAddrForm ? 'Cancel' : '+ Add Address'}
                            </button>
                          </div>

                          {showAddrForm ? (
                            <form
                              onSubmit={handleSaveAddress}
                              className="mt-2 space-y-2 rounded-2xl border border-slate-200 p-3 dark:border-slate-800"
                            >
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={addrLabel}
                                  onChange={(e) => setAddrLabel(e.target.value as typeof addrLabel)}
                                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                                >
                                  <option value="Home">Home</option>
                                  <option value="Hostel">Hostel</option>
                                  <option value="Work">Work</option>
                                  <option value="Other">Other</option>
                                </select>
                                <input
                                  type="tel"
                                  required
                                  value={addrPhone}
                                  onChange={(e) => setAddrPhone(e.target.value)}
                                  placeholder="9876543210"
                                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                                />
                              </div>
                              <input
                                type="text"
                                required
                                value={addrName}
                                onChange={(e) => setAddrName(e.target.value)}
                                placeholder="Recipient Name"
                                className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                              />
                              <input
                                type="text"
                                required
                                value={addrLine1}
                                onChange={(e) => setAddrLine1(e.target.value)}
                                placeholder="Flat / Hostel / Street"
                                className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                              />
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  type="text"
                                  required
                                  value={addrArea}
                                  onChange={(e) => setAddrArea(e.target.value)}
                                  placeholder="Area"
                                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                                />
                                <input
                                  type="text"
                                  required
                                  value={addrCity}
                                  onChange={(e) => setAddrCity(e.target.value)}
                                  placeholder="City"
                                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                                />
                                <input
                                  type="text"
                                  required
                                  value={addrPin}
                                  onChange={(e) => setAddrPin(e.target.value)}
                                  placeholder="416234"
                                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                                />
                              </div>
                              <Button type="submit" size="sm" className="w-full rounded-full">
                                Save Delivery Address
                              </Button>
                            </form>
                          ) : addresses.length === 0 ? (
                            <p className="mt-2 text-xs text-slate-500">
                              No saved addresses yet. Click &ldquo;+ Add Address&rdquo;.
                            </p>
                          ) : (
                            <select
                              value={selectedAddressId}
                              onChange={(e) => setSelectedAddressId(e.target.value)}
                              className="mt-2 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                            >
                              {addresses.map((a) => (
                                <option key={a._id} value={a._id}>
                                  {a.label}: {a.line1}, {a.area}, {a.city} ({a.pincode})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      )}

                      {selectedDailyMenuId && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">Tiffin Plates:</span>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={dailyMenuQty}
                            onChange={(e) => setDailyMenuQty(Math.max(1, Number(e.target.value) || 1))}
                            className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                      )}

                      <div className="space-y-1.5 rounded-2xl bg-[#F8FAFD] p-3.5 text-xs dark:bg-slate-900">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Items Subtotal</span>
                          <span className="font-bold">{formatINR(subtotalPaise)}</span>
                        </div>
                        {orderType === FulfillmentType.DELIVERY && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">Delivery Fee (Free ≥ ₹300)</span>
                            <span className="font-bold">{formatINR(deliveryFeePaise)}</span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold dark:border-slate-800">
                          <span>Total Payable</span>
                          <span className="text-brand-orange">{formatINR(totalPaise)}</span>
                        </div>
                      </div>

                      <Button
                        disabled={
                          submitting ||
                          subtotalPaise === 0 ||
                          (orderType === FulfillmentType.DELIVERY && !selectedAddressId)
                        }
                        onClick={handlePlaceOrder}
                        className="w-full rounded-full"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        {submitting ? 'Placing Order...' : `Place ${orderType} Order`}
                      </Button>
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
