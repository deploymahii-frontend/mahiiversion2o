'use client';

import React, { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Minus,
  PhoneCall,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Table2,
  Users,
  Utensils,
  XCircle,
} from 'lucide-react';
import {
  BookingStatus,
  DietaryType,
  DineInRequestStatus,
  formatINR,
  FulfillmentType,
} from '@mahii/shared';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { getHotelMapUrl } from '@/lib/maps';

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
  geo?: {
    coordinates?: [number, number];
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
  discountPricePaise?: number;
  prepTimeMinutes: number;
  isAvailable?: boolean;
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

interface TrackedWalkInRequest {
  _id: string;
  requestRef: string;
  trackingToken?: string;
  customerName: string;
  customerPhone?: string;
  tableNumber: string;
  items: Array<{
    productId: string;
    nameSnapshot: string;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }>;
  totalDishCount: number;
  totalPaise: number;
  specialRequirements?: string;
  status: DineInRequestStatus;
  rejectionReason?: string;
  createdAt: string;
  approvedAt?: string;
  completedAt?: string;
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

  // Menu filters
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategory, setMenuCategory] = useState('All');
  const [menuDiet, setMenuDiet] = useState<'all' | 'veg' | 'non_veg'>('all');

  // Walk-In / Guest Table Order State (No Registration Required!)
  const [tableNumber, setTableNumber] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [otherRequirements, setOtherRequirements] = useState('');
  const [submittingWalkIn, setSubmittingWalkIn] = useState(false);
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [trackedRequest, setTrackedRequest] = useState<TrackedWalkInRequest | null>(null);
  const [trackingToken, setTrackingToken] = useState<string | null>(null);
  const orderPanelRef = useRef<HTMLDivElement | null>(null);

  // Advance Table Reservation State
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

  const storageKey = `mahii_table_req_${slug}`;

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setCustomerPhone((prev) => prev || user.phone || '');
      setGuestName((prev) => prev || user.fullName);
      setGuestPhone((prev) => prev || user.phone || '');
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
          const loadedTables = res.data.tables ?? [];
          setTables(loadedTables);
          if (loadedTables.length > 0) {
            setTableNumber((prev) => prev || loadedTables[0].tableNumber);
          }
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

  // Restore saved walk-in table request on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { requestRef?: string; trackingToken?: string };
      if (parsed.requestRef && parsed.trackingToken) {
        setTrackingToken(parsed.trackingToken);
        apiFetch<{ request: TrackedWalkInRequest }>(
          `/dine-in-requests/track/${encodeURIComponent(parsed.requestRef)}?token=${encodeURIComponent(parsed.trackingToken)}`
        )
          .then((res) => {
            if (res.success && res.data?.request) {
              setTrackedRequest(res.data.request);
            } else {
              localStorage.removeItem(storageKey);
            }
          })
          .catch(() => {});
      }
    } catch {
      // Ignore invalid localStorage payload
    }
  }, [storageKey]);

  // Auto-poll live owner approval status while pending or approved
  useEffect(() => {
    if (!trackedRequest || !trackingToken) return;
    if (
      trackedRequest.status === DineInRequestStatus.COMPLETED ||
      trackedRequest.status === DineInRequestStatus.REJECTED
    ) {
      return;
    }

    const timer = setInterval(() => {
      apiFetch<{ request: TrackedWalkInRequest }>(
        `/dine-in-requests/track/${encodeURIComponent(trackedRequest.requestRef)}?token=${encodeURIComponent(trackingToken)}`
      )
        .then((res) => {
          if (res.success && res.data?.request) {
            setTrackedRequest(res.data.request);
          }
        })
        .catch(() => {});
    }, 3000);

    return () => clearInterval(timer);
  }, [trackedRequest, trackingToken]);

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

  const adjustDishQty = (productId: string, delta: number) => {
    setBag((prev) => {
      const nextQty = (prev[productId] ?? 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: Math.min(50, nextQty) };
    });
  };

  const selectedDishes = useMemo(() => {
    return Object.entries(bag)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const dish = products.find((p) => p._id === id);
        if (!dish) return null;
        const unitPrice = dish.discountPricePaise ?? dish.pricePaise;
        return {
          dish,
          qty,
          unitPrice,
          lineTotal: unitPrice * qty,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }, [bag, products]);

  const bagCount = selectedDishes.reduce((s, item) => s + item.qty, 0);
  const bagTotalPaise = selectedDishes.reduce((s, item) => s + item.lineTotal, 0);

  const menuCategories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.categoryName).filter(Boolean)));
    return ['All', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (p.isAvailable === false) return false;
      if (menuCategory !== 'All' && p.categoryName !== menuCategory) return false;
      if (menuDiet === 'veg' && p.dietaryType === DietaryType.NON_VEG) return false;
      if (menuDiet === 'non_veg' && p.dietaryType !== DietaryType.NON_VEG) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, menuSearch, menuCategory, menuDiet]);

  const handleBookWalkInOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setWalkInError(null);

    if (selectedDishes.length === 0) {
      setWalkInError('Please tap at least one food dish from the menu first.');
      return;
    }
    if (!tableNumber.trim()) {
      setWalkInError('Please enter or select your table number.');
      return;
    }
    if (guestName.trim().length < 2) {
      setWalkInError('Please enter your name (single person name, no registration required).');
      return;
    }

    setSubmittingWalkIn(true);

    try {
      const items = selectedDishes.map((entry) => ({
        productId: entry.dish._id,
        quantity: entry.qty,
      }));

      const res = await apiFetch<{ request: TrackedWalkInRequest }>('/dine-in-requests', {
        method: 'POST',
        ...(accessToken ? { token: accessToken } : {}),
        body: JSON.stringify({
          shopId: shop._id,
          customerName: guestName.trim(),
          customerPhone: guestPhone.trim() || undefined,
          tableNumber: tableNumber.trim().toUpperCase(),
          specialRequirements: otherRequirements.trim() || undefined,
          items,
        }),
      });

      if (!res.success || !res.data?.request) {
        setWalkInError(res.message || 'Could not submit your table order. Please try again.');
        return;
      }

      const created = res.data.request;
      setTrackedRequest(created);
      if (created.trackingToken) {
        setTrackingToken(created.trackingToken);
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              requestRef: created.requestRef,
              trackingToken: created.trackingToken,
            })
          );
        } catch {
          // Ignore storage errors
        }
      }
      setBag({});
      setOtherRequirements('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setWalkInError('Network error while sending order. Please check connection and retry.');
    } finally {
      setSubmittingWalkIn(false);
    }
  };

  const handleClearTrackedRequest = () => {
    setTrackedRequest(null);
    setTrackingToken(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
  };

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

  return (
    <div className="min-h-screen pb-8">
      <Navbar />

      {/* Loading Window Modal when clicking Book */}
      {submittingWalkIn && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Booking table order"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-brand-orange/30 bg-white p-8 text-center shadow-2xl dark:bg-brand-navy">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-brand-orange dark:bg-orange-950/40">
              <Loader2 className="h-9 w-9 animate-spin" />
            </div>
            <h2 className="mt-5 text-xl font-extrabold text-[#132247] dark:text-white">
              Sending Your Booking...
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Booking {bagCount} dish(es) ({formatINR(bagTotalPaise)}) for{' '}
              <strong>Table {tableNumber.toUpperCase()}</strong> at{' '}
              <strong>{shop?.name}</strong>.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" /> Connecting to shop owner dashboard...
            </p>
          </div>
        </div>
      )}

      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-4 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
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
              {/* Live Walk-In Order Approval Tracker (Pending -> Approved -> Completed) */}
              {trackedRequest && (
                <div
                  className={`rounded-3xl border-2 p-5 shadow-lg sm:p-6 ${
                    trackedRequest.status === DineInRequestStatus.APPROVED
                      ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/30'
                      : trackedRequest.status === DineInRequestStatus.COMPLETED
                        ? 'border-indigo-400 bg-indigo-50 dark:border-indigo-700 dark:bg-indigo-950/30'
                        : trackedRequest.status === DineInRequestStatus.REJECTED
                          ? 'border-red-400 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
                          : 'border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            trackedRequest.status === DineInRequestStatus.APPROVED ||
                            trackedRequest.status === DineInRequestStatus.COMPLETED
                              ? 'green'
                              : trackedRequest.status === DineInRequestStatus.REJECTED
                                ? 'slate'
                                : 'amber'
                          }
                        >
                          {trackedRequest.status === DineInRequestStatus.PENDING_APPROVAL &&
                            'Shop Owner Approval is Pending'}
                          {trackedRequest.status === DineInRequestStatus.APPROVED &&
                            'Approved by Shop Owner ✓'}
                          {trackedRequest.status === DineInRequestStatus.COMPLETED &&
                            'Order Completed ✓'}
                          {trackedRequest.status === DineInRequestStatus.REJECTED && 'Rejected'}
                        </Badge>
                        <span className="rounded-full bg-[#132247] px-3 py-0.5 text-xs font-extrabold text-white">
                          Table {trackedRequest.tableNumber}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {trackedRequest.requestRef}
                        </span>
                      </div>

                      <h2 className="text-xl font-extrabold text-[#132247] dark:text-white">
                        {trackedRequest.status === DineInRequestStatus.PENDING_APPROVAL &&
                          'Waiting for Shop Owner Approval...'}
                        {trackedRequest.status === DineInRequestStatus.APPROVED &&
                          `Approved! Your order is confirmed for Table ${trackedRequest.tableNumber}`}
                        {trackedRequest.status === DineInRequestStatus.COMPLETED &&
                          `Order Completed! Thank you, ${trackedRequest.customerName}`}
                        {trackedRequest.status === DineInRequestStatus.REJECTED &&
                          'Order could not be accepted by the hotel'}
                      </h2>

                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {trackedRequest.status === DineInRequestStatus.PENDING_APPROVAL &&
                          'This screen automatically updates as soon as the shop owner taps Approve on their dashboard.'}
                        {trackedRequest.status === DineInRequestStatus.APPROVED &&
                          'Sit back and relax — your dishes are being prepared and served to your table.'}
                        {trackedRequest.status === DineInRequestStatus.COMPLETED &&
                          'Your dine-in order is marked complete on the hotel dashboard.'}
                        {trackedRequest.status === DineInRequestStatus.REJECTED &&
                          (trackedRequest.rejectionReason || 'Please check with the hotel counter.')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {trackedRequest.status === DineInRequestStatus.PENDING_APPROVAL && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-amber-700 shadow-sm dark:bg-slate-900 dark:text-amber-300">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Live Checking...
                        </span>
                      )}
                      {trackedRequest.status === DineInRequestStatus.APPROVED && (
                        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                      )}
                      {trackedRequest.status === DineInRequestStatus.REJECTED && (
                        <XCircle className="h-8 w-8 text-red-600" />
                      )}
                      {(trackedRequest.status === DineInRequestStatus.COMPLETED ||
                        trackedRequest.status === DineInRequestStatus.REJECTED) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleClearTrackedRequest}
                          className="rounded-full"
                        >
                          Order More Dishes
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 rounded-2xl bg-white/85 p-4 text-xs dark:bg-slate-900/80 sm:grid-cols-4">
                    <div>
                      <p className="font-semibold text-slate-400">Customer Name</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#132247] dark:text-white">
                        {trackedRequest.customerName}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-400">Table &amp; Dish Count</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#132247] dark:text-white">
                        Table {trackedRequest.tableNumber} · {trackedRequest.totalDishCount} dish(es)
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-400">Total Price</p>
                      <p className="mt-0.5 text-sm font-extrabold text-brand-orange">
                        {formatINR(trackedRequest.totalPaise)}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-400">Dishes Ordered</p>
                      <p className="mt-0.5 font-bold text-[#132247] dark:text-slate-200">
                        {trackedRequest.items
                          .map((i) => `${i.nameSnapshot} ×${i.quantity}`)
                          .join(', ')}
                      </p>
                    </div>
                  </div>

                  {trackedRequest.specialRequirements && (
                    <p className="mt-3 rounded-xl bg-white/80 px-3.5 py-2 text-xs text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                      <strong>Other Requirements:</strong> {trackedRequest.specialRequirements}
                    </p>
                  )}
                </div>
              )}

              {/* Active Checked-In Session Banner (Registered Booking Flow) */}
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

              {/* Royal Navy Hotel Header + Location Bar */}
              <div className="rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={shop.isOpenNow ? 'green' : 'slate'}>
                      {shop.isOpenNow ? 'Open Now' : 'Closed'}
                    </Badge>
                    <Badge tone="orange">Menu First · No Registration Required</Badge>
                  </div>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
                    {shop.priceTier} · {settings?.approvalMode ?? 'manual'} owner approval
                  </span>
                </div>

                <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{shop.name}</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-300">
                  {shop.description || 'Verified dine-in hotel on MAHII.IN — browse menu & order from your table.'}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-brand-orange" />
                    {shop.address.line1}, {shop.address.area}, {shop.address.city} —{' '}
                    {shop.address.pincode}
                  </span>
                  <a
                    href={getHotelMapUrl(shop)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white transition hover:bg-brand-orange"
                  >
                    Open Location in Maps <ExternalLink className="h-3 w-3" />
                  </a>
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

              {/* 1. HOTEL MENU FIRST + TABLE ORDERING (NO LOGIN REQUIRED) */}
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Menu Column */}
                <Card className="rounded-3xl lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Utensils className="h-5 w-5 text-brand-orange" />
                      <div>
                        <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                          Hotel Food Menu ({products.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Tap any dish to add it to your table order
                        </p>
                      </div>
                    </div>
                    {bagCount > 0 && (
                      <Badge tone="orange">
                        {bagCount} dish(es) · {formatINR(bagTotalPaise)}
                      </Badge>
                    )}
                  </div>

                  {/* Search & Filter Bar */}
                  {products.length > 0 && (
                    <div className="mt-4 space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2 dark:border-slate-700 dark:bg-slate-900">
                          <Search className="h-4 w-4 text-slate-400" />
                          <input
                            type="text"
                            value={menuSearch}
                            onChange={(e) => setMenuSearch(e.target.value)}
                            placeholder="Search favourite dish..."
                            className="w-full bg-transparent text-xs font-medium text-[#132247] placeholder:text-slate-400 focus:outline-none dark:text-white"
                          />
                        </div>
                        <div className="flex gap-1.5">
                          {(
                            [
                              { key: 'all', label: 'All' },
                              { key: 'veg', label: 'Veg' },
                              { key: 'non_veg', label: 'Non-Veg' },
                            ] as const
                          ).map((d) => (
                            <button
                              key={d.key}
                              type="button"
                              onClick={() => setMenuDiet(d.key)}
                              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                                menuDiet === d.key
                                  ? 'bg-[#132247] text-white dark:bg-brand-orange'
                                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                              }`}
                            >
                              {d.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {menuCategories.length > 2 && (
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {menuCategories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setMenuCategory(cat)}
                              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                                menuCategory === cat
                                  ? 'bg-brand-orange text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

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

                  {filteredProducts.length === 0 ? (
                    <p className="mt-5 text-sm text-slate-500">
                      {products.length === 0
                        ? 'No menu items added by the hotel yet.'
                        : 'No dishes match your search filter.'}
                    </p>
                  ) : (
                    <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                      {filteredProducts.map((dish) => {
                        const qty = bag[dish._id] ?? 0;
                        const effectivePrice = dish.discountPricePaise ?? dish.pricePaise;
                        return (
                          <div
                            key={dish._id}
                            onClick={() => {
                              if (!dish.isSoldOut && qty === 0) {
                                adjustDishQty(dish._id, 1);
                              }
                            }}
                            className={`flex items-start justify-between gap-3 rounded-2xl border p-4 transition ${
                              dish.isSoldOut
                                ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
                                : qty > 0
                                  ? 'border-brand-orange bg-orange-50/40 shadow-sm dark:border-brand-orange dark:bg-orange-950/20'
                                  : 'cursor-pointer border-slate-200 bg-[#F8FAFD] hover:border-brand-orange/60 dark:border-slate-800 dark:bg-slate-900/60'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                    dish.dietaryType === DietaryType.NON_VEG
                                      ? 'bg-red-600'
                                      : 'bg-emerald-600'
                                  }`}
                                />
                                <span className="truncate text-[11px] font-bold uppercase text-slate-500">
                                  {dish.categoryName}
                                </span>
                              </div>
                              <h3 className="mt-1 font-extrabold text-[#132247] dark:text-white">
                                {dish.name}
                              </h3>
                              {dish.description && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                  {dish.description}
                                </p>
                              )}
                              <div className="mt-2 flex items-center gap-2">
                                <p className="text-sm font-extrabold tabular-nums text-brand-orange">
                                  {formatINR(effectivePrice)}
                                </p>
                                <span className="text-[11px] text-slate-400">
                                  · {dish.prepTimeMinutes}m
                                </span>
                              </div>
                            </div>

                            <div
                              className="flex shrink-0 items-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {dish.isSoldOut ? (
                                <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold text-red-700">
                                  Sold Out
                                </span>
                              ) : qty > 0 ? (
                                <div className="flex items-center gap-1.5 rounded-full bg-[#132247] p-1 text-white shadow-sm">
                                  <button
                                    type="button"
                                    onClick={() => adjustDishQty(dish._id, -1)}
                                    aria-label={`Remove one ${dish.name}`}
                                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-brand-orange"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="min-w-[1.25rem] text-center text-xs font-extrabold tabular-nums">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustDishQty(dish._id, 1)}
                                    aria-label={`Add one more ${dish.name}`}
                                    className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-orange text-white hover:bg-brand-orangeHover"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => adjustDishQty(dish._id, 1)}
                                  aria-label={`Add ${dish.name}`}
                                  className="inline-flex h-9 items-center gap-1 rounded-full bg-[#132247] px-3.5 text-xs font-bold text-white transition hover:bg-brand-orange"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Add
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>

                {/* Table Order Booking Summary Panel (Single Person Name, Table #, Other Requirements — NO Registration Needed) */}
                <div ref={orderPanelRef} className="lg:col-span-5">
                  <Card className="sticky top-4 rounded-3xl border-2 border-brand-orange/30">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShoppingBag className="h-5 w-5 text-brand-orange" />
                        <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                          Your Table Order
                        </h2>
                      </div>
                      <Badge tone="green">No Login Needed</Badge>
                    </div>

                    {selectedDishes.length === 0 ? (
                      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFD] p-5 text-center dark:border-slate-700 dark:bg-slate-900/50">
                        <Sparkles className="mx-auto h-6 w-6 text-brand-orange" />
                        <p className="mt-2 text-sm font-bold text-[#132247] dark:text-white">
                          Tap your favourite dish from the menu
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Choose dish count, enter your table number &amp; name, and book directly
                          without registering!
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handleBookWalkInOrder} className="mt-4 space-y-4">
                        {/* Selected Dishes with Stepper */}
                        <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                          {selectedDishes.map(({ dish, qty, lineTotal }) => (
                            <div
                              key={dish._id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-bold text-[#132247] dark:text-white">
                                  {dish.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {formatINR(dish.discountPricePaise ?? dish.pricePaise)} each
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => adjustDishQty(dish._id, -1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:text-slate-300"
                                  aria-label={`Decrease ${dish.name}`}
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-5 text-center font-extrabold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => adjustDishQty(dish._id, 1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[#132247] text-white hover:bg-brand-orange"
                                  aria-label={`Increase ${dish.name}`}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="w-16 text-right font-extrabold tabular-nums text-brand-orange">
                                {formatINR(lineTotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Total Dish Count & Total Price Box */}
                        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#132247] p-3.5 text-white">
                          <div>
                            <p className="text-[11px] text-slate-300">Total Dish Count</p>
                            <p className="text-lg font-extrabold tabular-nums">
                              {bagCount} {bagCount === 1 ? 'Dish' : 'Dishes'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] text-slate-300">Total Price</p>
                            <p className="text-lg font-extrabold tabular-nums text-brand-orange">
                              {formatINR(bagTotalPaise)}
                            </p>
                          </div>
                        </div>

                        {/* Table Number Selector + Custom Input */}
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Table Number *
                          </label>
                          {tables.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {tables.map((t) => (
                                <button
                                  key={t._id}
                                  type="button"
                                  onClick={() => setTableNumber(t.tableNumber)}
                                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                                    tableNumber.toUpperCase() === t.tableNumber.toUpperCase()
                                      ? 'bg-brand-orange text-white shadow-sm'
                                      : 'border border-slate-200 bg-white text-slate-700 hover:border-brand-orange dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                  }`}
                                >
                                  {t.tableNumber} ({t.capacity}s)
                                </button>
                              ))}
                            </div>
                          )}
                          <input
                            type="text"
                            required
                            value={tableNumber}
                            onChange={(e) => setTableNumber(e.target.value)}
                            placeholder="Enter table number (e.g. T01 or 5)"
                            className="mt-2 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>

                        {/* Single Person Name (No Registration Required) */}
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500">
                            Your Name (Single Person — No Register Needed) *
                          </label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder="e.g. Rahul Patil"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>

                        {/* Optional Phone + Other Requirements */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-bold uppercase text-slate-500">
                              Mobile (Optional)
                            </label>
                            <input
                              type="tel"
                              value={guestPhone}
                              onChange={(e) => setGuestPhone(e.target.value)}
                              placeholder="9876543210"
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-slate-500">
                              Other Requirements
                            </label>
                            <input
                              type="text"
                              value={otherRequirements}
                              onChange={(e) => setOtherRequirements(e.target.value)}
                              placeholder="Less spicy, extra plates..."
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                        </div>

                        {walkInError && (
                          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                            {walkInError}
                          </div>
                        )}

                        <Button
                          type="submit"
                          disabled={submittingWalkIn}
                          className="w-full rounded-full py-3 text-sm font-extrabold shadow-lg"
                        >
                          {submittingWalkIn
                            ? 'Booking...'
                            : `Book Table Order · ${formatINR(bagTotalPaise)}`}
                        </Button>
                      </form>
                    )}

                    {/* Optional direct order button if customer already checked into an advance booking session */}
                    {activeSession && bagCount > 0 && (
                      <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                        <p className="mb-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          Or send directly to your checked-in Table {activeSession.tableNumber}:
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={orderInstructions}
                            onChange={(e) => setOrderInstructions(e.target.value)}
                            placeholder="Kitchen note..."
                            className="flex-1 rounded-full border border-slate-200 bg-[#F8FAFD] px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={submittingOrder}
                            onClick={handlePlaceDineInOrder}
                            className="rounded-full"
                          >
                            {submittingOrder ? 'Sending...' : 'Direct Table Order'}
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                </div>
              </div>

              {/* 2. Advance Table Reservation + Facilities & Tables */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="rounded-3xl lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-5 w-5 text-brand-orange" />
                      <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                        Reserve a Table Ahead (Advance Time Slot)
                      </h2>
                    </div>
                    {availability && (
                      <Badge tone={availability.canAccommodate ? 'green' : 'amber'}>
                        {availability.canAccommodate ? 'Seats Available' : 'Slot Full'}
                      </Badge>
                    )}
                  </div>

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
                        Already seated at the hotel? Order from the Menu above with zero login!
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Sign in only if you want to reserve a table slot for a future visit.
                      </p>
                      <div className="mt-3 flex justify-center gap-2">
                        <Link href="/login">
                          <Button size="sm" variant="outline" className="rounded-full">
                            Sign In for Advance Booking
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
                          disabled={
                            submittingBooking || Boolean(availability && !availability.canAccommodate)
                          }
                          className="rounded-full"
                        >
                          {submittingBooking ? 'Submitting...' : 'Request Advance Table'}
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
                      <button
                        key={t._id}
                        type="button"
                        onClick={() => {
                          setTableNumber(t.tableNumber);
                          orderPanelRef.current?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          tableNumber.toUpperCase() === t.tableNumber.toUpperCase()
                            ? 'border-brand-orange bg-orange-50/50 dark:bg-orange-950/20'
                            : 'border-slate-200 bg-[#F8FAFD] hover:border-brand-orange/50 dark:border-slate-800 dark:bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold">{t.tableNumber}</span>
                          <span className="text-[10px] font-bold text-emerald-600">
                            {t.capacity} seats
                          </span>
                        </div>
                        <p className="text-[10px] capitalize text-slate-500">{t.tableType}</p>
                      </button>
                    ))}
                  </div>
                </Card>
              </div>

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

        {/* Mobile Floating Summary Bar when dishes are selected */}
        {bagCount > 0 && (
          <div className="sticky bottom-3 z-30 mx-auto w-[calc(100%-1rem)] max-w-2xl rounded-2xl border border-brand-orange/40 bg-[#132247] p-3.5 text-white shadow-2xl lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShoppingBag className="h-4 w-4 text-brand-orange" />
                <span>
                  {bagCount} dish(es) · {formatINR(bagTotalPaise)}
                </span>
              </div>
              <Button
                size="sm"
                onClick={() => orderPanelRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="rounded-full"
              >
                Enter Name &amp; Book ↓
              </Button>
            </div>
          </div>
        )}

        <Footer framed={false} />
      </div>
    </div>
  );
}
