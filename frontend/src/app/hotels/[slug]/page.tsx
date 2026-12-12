'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  PhoneCall,
  Plus,
  ShoppingBag,
  Table2,
  Users,
  Utensils,
} from 'lucide-react';
import { BookingStatus, DietaryType, formatINR, FulfillmentType } from '@mahii/shared';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

interface HotelDetailShop {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  phone: string;
  address: {
    line1: string;
    area: string;
    city: string;
    state: string;
    pincode: string;
  };
  cuisineTypes: string[];
  facilities: string[];
  priceTier: string;
  operatingHoursSummary: string;
  isOpenNow: boolean;
  avgRating?: number;
  reviewCount?: number;
}

interface HotelDetailReview {
  _id: string;
  customerName: string;
  overallRating: number;
  foodRating: number;
  serviceRating: number;
  cleanlinessRating: number;
  ambienceRating: number;
  comment?: string;
  createdAt: string;
}

interface HotelDetailSettings {
  approvalMode: string;
  totalCapacity: number;
  slotDurationMinutes: number;
  maxGuestsPerBooking: number;
  timeSlots: string[];
  cancellationPolicy: string;
}

interface HotelDetailTable {
  _id: string;
  tableNumber: string;
  capacity: number;
  tableType: string;
  isAvailable: boolean;
}

interface HotelDetailProduct {
  _id: string;
  name: string;
  description?: string;
  categoryName: string;
  dietaryType: DietaryType;
  pricePaise: number;
  prepTimeMinutes: number;
  isSoldOut: boolean;
}

interface AvailabilityData {
  totalSeats: number;
  reservedSeats: number;
  availableSeats: number;
  isClosedDate: boolean;
  canAccommodate: boolean;
}

interface ActiveDineInSession {
  _id: string;
  shopId: { _id: string } | string;
  tableNumber: string;
  customerName: string;
  guestCount: number;
}

function getTodayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

export default function HotelDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { user, accessToken } = useAuth();
  const [shop, setShop] = useState<HotelDetailShop | null>(null);
  const [settings, setSettings] = useState<HotelDetailSettings | null>(null);
  const [tables, setTables] = useState<HotelDetailTable[]>([]);
  const [products, setProducts] = useState<HotelDetailProduct[]>([]);
  const [reviews, setReviews] = useState<HotelDetailReview[]>([]);
  const [bag, setBag] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking State
  const [bookingDate, setBookingDate] = useState<string>(getTodayIST());
  const [timeSlot, setTimeSlot] = useState<string>('07:00 PM');
  const [guestCount, setGuestCount] = useState<number>(2);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [specialRequest, setSpecialRequest] = useState<string>('');
  const [availability, setAvailability] = useState<AvailabilityData | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Active Dine-in Session for logged-in customer
  const [activeSession, setActiveSession] = useState<ActiveDineInSession | null>(null);
  const [orderInstructions, setOrderInstructions] = useState('');
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setCustomerPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    apiFetch<{
      shop: HotelDetailShop;
      hotelSettings: HotelDetailSettings | null;
      tables: HotelDetailTable[];
      products: HotelDetailProduct[];
      reviews?: HotelDetailReview[];
    }>(`/shops/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.success && res.data) {
          setShop(res.data.shop);
          setSettings(res.data.hotelSettings);
          setTables(res.data.tables ?? []);
          setProducts(res.data.products ?? []);
          setReviews(res.data.reviews ?? []);
          if (res.data.hotelSettings?.timeSlots?.[0]) {
            setTimeSlot(res.data.hotelSettings.timeSlots[0]);
          }
          apiFetch(`/shops/${encodeURIComponent(slug)}/view`, { method: 'POST' }).catch(() => {});
        } else {
          setError(res.message || 'Hotel not found');
        }
      })
      .catch(() => setError('Unable to reach backend API'))
      .finally(() => setLoading(false));
  }, [slug]);

  const loadAvailability = useCallback(() => {
    if (!shop) return;
    const qs = new URLSearchParams({
      date: bookingDate,
      timeSlot,
      guests: String(guestCount),
    });
    apiFetch<AvailabilityData>(`/shops/${encodeURIComponent(slug)}/availability?${qs.toString()}`)
      .then((res) => {
        if (res.success && res.data) {
          setAvailability(res.data);
        }
      })
      .catch(() => {});
  }, [shop, slug, bookingDate, timeSlot, guestCount]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  useEffect(() => {
    if (!accessToken || !shop) {
      setActiveSession(null);
      return;
    }
    apiFetch<{ sessions: ActiveDineInSession[] }>('/bookings/my', { token: accessToken })
      .then((res) => {
        if (res.success && res.data) {
          const match = res.data.sessions.find((s) => {
            const sShopId = typeof s.shopId === 'string' ? s.shopId : s.shopId._id;
            return String(sShopId) === String(shop._id);
          });
          setActiveSession(match ?? null);
        }
      })
      .catch(() => {});
  }, [accessToken, shop]);

  const handleCreateBooking = async (e: React.FormEvent, joinWaitlistIfFull = false) => {
    e.preventDefault();
    if (!shop || !accessToken) return;
    setBookingError(null);
    setBookingFeedback(null);
    setSubmittingBooking(true);

    try {
      const res = await apiFetch<{ booking: { bookingRef: string; status: BookingStatus } }>(
        '/bookings',
        {
          method: 'POST',
          token: accessToken,
          body: JSON.stringify({
            shopId: shop._id,
            customerName,
            customerPhone,
            bookingDate,
            timeSlot,
            guestCount,
            specialRequest: specialRequest.trim() || undefined,
            joinWaitlistIfFull,
          }),
        }
      );

      if (!res.success || !res.data) {
        setBookingError(res.message);
        return;
      }

      setBookingFeedback(
        `Booking ${res.data.booking.bookingRef} submitted! Status: ${res.data.booking.status.toUpperCase()}`
      );
      loadAvailability();
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handlePlaceDineInOrder = async () => {
    if (!shop || !accessToken || !activeSession) return;
    setOrderError(null);
    setOrderSuccess(null);
    setSubmittingOrder(true);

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
            orderType: FulfillmentType.DINE_IN,
            customerName: activeSession.customerName,
            dineInSessionId: activeSession._id,
            specialInstructions: orderInstructions.trim() || undefined,
            items,
          }),
        }
      );

      if (!res.success || !res.data) {
        setOrderError(res.message);
        return;
      }

      setBag({});
      setOrderInstructions('');
      setOrderSuccess(
        `Dine-in order ${res.data.order.orderNumber} (${formatINR(res.data.order.totalPaise)}) sent to kitchen for Table ${activeSession.tableNumber}!`
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  const bagCount = Object.values(bag).reduce((s, q) => s + q, 0);
  const bagTotalPaise = Object.entries(bag).reduce((s, [id, q]) => {
    const item = products.find((p) => p._id === id);
    return s + (item ? item.pricePaise * q : 0);
  }, 0);

  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/hotels"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#132247] hover:text-brand-orange dark:text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Hotels
            </Link>
            {user && (
              <Link
                href="/customer/bookings"
                className="rounded-full bg-[#132247] px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-orange"
              >
                My Bookings &amp; Dine-in Orders
              </Link>
            )}
          </div>

          {loading ? (
            <div className="mt-6 h-64 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-900" />
          ) : error || !shop ? (
            <Card className="mt-6 text-center">
              <h1 className="text-xl font-bold text-[#132247] dark:text-white">
                {error || 'Hotel not available'}
              </h1>
            </Card>
          ) : (
            <div className="mt-5 space-y-6">
              {/* Active Checked-In Session Banner */}
              {activeSession && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                  <div>
                    <Badge tone="green">Active Dine-In Session</Badge>
                    <h2 className="mt-1.5 text-base font-extrabold text-[#132247] dark:text-white">
                      Checked In at Table {activeSession.tableNumber} ({activeSession.guestCount}{' '}
                      guests)
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Select dishes from the menu below and place your table order directly.
                    </p>
                  </div>
                  <Link href="/customer/bookings">
                    <Button size="sm" className="rounded-full">
                      Track Orders
                    </Button>
                  </Link>
                </div>
              )}

              {/* Royal Navy Hotel Header */}
              <div className="rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge tone={shop.isOpenNow ? 'green' : 'slate'}>
                    {shop.isOpenNow ? 'Open Now' : 'Closed'}
                  </Badge>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
                    {shop.priceTier} · {settings?.approvalMode ?? 'manual'} booking approval
                  </span>
                </div>

                <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{shop.name}</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  {shop.description || 'Verified dine-in hotel on MAHII.IN'}
                </p>

                <div className="mt-5 flex flex-wrap gap-5 text-xs text-slate-200">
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

              {/* Seat Availability + Reservation Form + Facilities */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="rounded-3xl lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-5 w-5 text-brand-orange" />
                      <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                        Reserve a Table
                      </h2>
                    </div>
                    {availability && (
                      <Badge tone={availability.canAccommodate ? 'green' : 'amber'}>
                        {availability.canAccommodate ? 'Seats Available' : 'Slot Full'}
                      </Badge>
                    )}
                  </div>

                  {/* Real-time Availability Breakdown */}
                  {availability && (
                    <div className="mt-4 grid grid-cols-3 gap-3 rounded-2xl bg-[#F8FAFD] p-3.5 text-center dark:bg-slate-900">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Available Seats</p>
                        <p className="text-xl font-extrabold tabular-nums text-emerald-600">
                          {availability.availableSeats}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Reserved Seats</p>
                        <p className="text-xl font-extrabold tabular-nums text-brand-orange">
                          {availability.reservedSeats}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">Total Seats</p>
                        <p className="text-xl font-extrabold tabular-nums text-[#132247] dark:text-white">
                          {availability.totalSeats}
                        </p>
                      </div>
                    </div>
                  )}

                  {!user ? (
                    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 text-center dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-sm font-semibold text-[#132247] dark:text-white">
                        Sign in to book a table at {shop.name}
                      </p>
                      <div className="mt-3 flex justify-center gap-2">
                        <Link href="/login">
                          <Button size="sm" className="rounded-full">
                            Sign In
                          </Button>
                        </Link>
                        <Link href="/register">
                          <Button size="sm" variant="outline" className="rounded-full">
                            Register
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={(e) => handleCreateBooking(e, false)} className="mt-5 space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Date
                          </label>
                          <input
                            type="date"
                            required
                            min={getTodayIST()}
                            value={bookingDate}
                            onChange={(e) => setBookingDate(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Time Slot
                          </label>
                          <select
                            value={timeSlot}
                            onChange={(e) => setTimeSlot(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                          >
                            {(settings?.timeSlots ?? ['07:00 PM', '08:00 PM']).map((slot) => (
                              <option key={slot} value={slot}>
                                {slot}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Guests
                          </label>
                          <div className="relative mt-1">
                            <Users className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                              type="number"
                              min={1}
                              max={settings?.maxGuestsPerBooking ?? 12}
                              required
                              value={guestCount}
                              onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
                              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFD] py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Guest Name
                          </label>
                          <input
                            type="text"
                            required
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Mobile (+91)
                          </label>
                          <input
                            type="tel"
                            required
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="9876543210"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        value={specialRequest}
                        onChange={(e) => setSpecialRequest(e.target.value)}
                        placeholder="Optional special request (e.g., family corner table)"
                        className="w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />

                      {bookingFeedback && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4" /> {bookingFeedback}
                          </span>
                          <Link href="/customer/bookings" className="underline">
                            View Booking →
                          </Link>
                        </div>
                      )}
                      {bookingError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                          {bookingError}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="submit"
                          disabled={submittingBooking || Boolean(availability && !availability.canAccommodate)}
                          className="rounded-full"
                        >
                          {submittingBooking ? 'Submitting...' : 'Request Table Booking'}
                        </Button>
                        {availability && !availability.canAccommodate && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={(e) => handleCreateBooking(e, true)}
                            className="rounded-full"
                          >
                            Join Waitlist
                          </Button>
                        )}
                      </div>
                    </form>
                  )}
                </Card>

                {/* Facilities & Tables */}
                <Card className="rounded-3xl lg:col-span-5">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-brand-orange" />
                    <h2 className="text-base font-extrabold text-[#132247] dark:text-white">
                      Cuisines, Facilities &amp; Tables
                    </h2>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {shop.cuisineTypes.map((c) => (
                      <Badge key={c} tone="navy">
                        {c}
                      </Badge>
                    ))}
                    {shop.facilities.map((f) => (
                      <Badge key={f} tone="orange">
                        {f}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-slate-400">
                      <Table2 className="h-4 w-4 text-brand-orange" /> Configured Tables
                    </span>
                    <Badge tone="green">{tables.length} Active</Badge>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {tables.map((t) => (
                      <div
                        key={t._id}
                        className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold">{t.tableNumber}</span>
                          <span className="text-[10px] font-bold text-emerald-600">
                            {t.capacity} seats
                          </span>
                        </div>
                        <p className="text-[10px] capitalize text-slate-500">{t.tableType}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Digital Menu & Dine-In Ordering */}
              <Card className="rounded-3xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-brand-orange" />
                    <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                      Digital Food Menu ({products.length})
                    </h2>
                  </div>
                  {activeSession ? (
                    <Badge tone="green">Ordering for Table {activeSession.tableNumber}</Badge>
                  ) : (
                    <Badge tone="slate">Check-in at hotel to place dine-in order</Badge>
                  )}
                </div>

                {orderSuccess && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                    {orderSuccess}
                  </div>
                )}
                {orderError && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    {orderError}
                  </div>
                )}

                {products.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No menu items added by the hotel yet.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((dish) => {
                      const qty = bag[dish._id] ?? 0;
                      return (
                        <div
                          key={dish._id}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  dish.dietaryType === DietaryType.NON_VEG
                                    ? 'bg-red-600'
                                    : 'bg-emerald-600'
                                }`}
                              />
                              <span className="text-[11px] font-bold uppercase text-slate-500">
                                {dish.categoryName}
                              </span>
                            </div>
                            <h3 className="mt-1 font-extrabold text-[#132247] dark:text-white">
                              {dish.name}
                            </h3>
                            <p className="mt-2 text-sm font-extrabold tabular-nums text-brand-orange">
                              {formatINR(dish.pricePaise)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {qty > 0 && (
                              <span className="text-xs font-extrabold text-brand-orange">
                                ×{qty}
                              </span>
                            )}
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
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#132247] text-white hover:bg-brand-orange disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Verified Ratings & Reviews */}
              <Card className="rounded-3xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                      Verified Guest Ratings &amp; Reviews
                    </h2>
                    <p className="text-xs text-slate-500">
                      Only customers with completed visits can submit a verified review
                    </p>
                  </div>
                  <Badge tone="orange">
                    {shop.reviewCount && shop.reviewCount > 0
                      ? `${shop.avgRating?.toFixed(1)} ★ (${shop.reviewCount} reviews)`
                      : 'No reviews yet'}
                  </Badge>
                </div>

                {reviews.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No guest reviews yet. Complete a visit to be the first to rate {shop.name}.
                  </p>
                ) : (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {reviews.map((rev) => (
                      <div
                        key={rev._id}
                        className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#132247] dark:text-white">
                            {rev.customerName}
                          </span>
                          <Badge tone="green">{rev.overallRating} ★ Verified Visit</Badge>
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-500">
                          Food {rev.foodRating}★ · Service {rev.serviceRating}★ · Cleanliness{' '}
                          {rev.cleanlinessRating}★ · Ambience {rev.ambienceRating}★
                        </p>
                        {rev.comment && (
                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                            {rev.comment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </main>

        {bagCount > 0 && (
          <div className="sticky bottom-4 z-30 mx-auto w-[calc(100%-1rem)] max-w-2xl rounded-2xl border border-brand-orange/40 bg-[#132247] p-4 text-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShoppingBag className="h-4 w-4 text-brand-orange" />
                <span>
                  {bagCount} item(s) · {formatINR(bagTotalPaise)}
                </span>
              </div>

              {activeSession ? (
                <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                  <input
                    type="text"
                    value={orderInstructions}
                    onChange={(e) => setOrderInstructions(e.target.value)}
                    placeholder="Kitchen note (optional)..."
                    className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white placeholder:text-slate-300 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    disabled={submittingOrder}
                    onClick={handlePlaceDineInOrder}
                    className="rounded-full"
                  >
                    {submittingOrder
                      ? 'Placing Order...'
                      : `Order to Table ${activeSession.tableNumber}`}
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-amber-300">
                  Submit booking &amp; check in at hotel to place dine-in order
                </span>
              )}
            </div>
          </div>
        )}

        <Footer framed={false} />
      </div>
    </div>
  );
}
