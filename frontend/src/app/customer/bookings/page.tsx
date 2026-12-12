'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Clock, Utensils } from 'lucide-react';
import { BookingStatus, formatINR, OrderStatus, UserRole } from '@mahii/shared';
import { PortalShell } from '@/components/layout/PortalShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

interface CustomerBooking {
  _id: string;
  bookingRef: string;
  shopId: {
    _id: string;
    name: string;
    slug: string;
    phone?: string;
  };
  bookingDate: string;
  timeSlot: string;
  guestCount: number;
  status: BookingStatus;
  assignedTableNumber?: string;
  suggestedTimeSlot?: string;
  rejectionReason?: string;
}

interface CustomerOrder {
  _id: string;
  orderNumber: string;
  orderType: string;
  shopId: {
    name: string;
    slug: string;
  };
  tableNumber?: string;
  totalPaise: number;
  orderStatus: OrderStatus;
  items: Array<{ nameSnapshot: string; quantity: number; lineTotalPaise: number }>;
}

export default function CustomerBookingsPage() {
  const { accessToken } = useAuth();
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewOpenId, setReviewOpenId] = useState<string | null>(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadData = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ bookings: CustomerBooking[]; orders: CustomerOrder[] }>(
        '/bookings/my',
        { token: accessToken }
      );
      if (res.success && res.data) {
        setBookings(res.data.bookings ?? []);
        setOrders(res.data.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancel = async (bookingId: string) => {
    if (!accessToken) return;
    const res = await apiFetch(`/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      token: accessToken,
    });
    if (res.success) {
      setFeedback('Booking cancelled.');
      await loadData();
    }
  };

  const handleAcceptSuggestion = async (bookingId: string) => {
    if (!accessToken) return;
    const res = await apiFetch(`/bookings/${bookingId}/accept-suggestion`, {
      method: 'PATCH',
      token: accessToken,
    });
    if (res.success) {
      setFeedback('Alternative time slot confirmed!');
      await loadData();
    }
  };

  const handleSubmitReview = async (e: React.FormEvent, b: CustomerBooking) => {
    e.preventDefault();
    if (!accessToken) return;
    setReviewError(null);
    const res = await apiFetch('/reviews', {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({
        shopId: b.shopId._id,
        bookingId: b._id,
        overallRating: ratingVal,
        foodRating: ratingVal,
        serviceRating: ratingVal,
        cleanlinessRating: ratingVal,
        ambienceRating: ratingVal,
        comment: reviewComment.trim() || undefined,
      }),
    });
    if (!res.success) {
      setReviewError(res.message);
      return;
    }
    setReviewOpenId(null);
    setReviewComment('');
    setFeedback('Thank you! Your verified-visit rating has been published.');
  };

  const NAV = [
    { label: 'Marketplace Dashboard', href: '/customer' },
    { label: 'Bookings & Dine-in', href: '/customer/bookings', active: true, badge: `${bookings.length}` },
    { label: 'Explore Hotels', href: '/hotels' },
  ];

  return (
    <PortalShell
      portalTitle="My Bookings & Dine-in Orders"
      portalSubtitle="Track table reservations, assigned table numbers, and kitchen order status"
      allowedRoles={[UserRole.CUSTOMER, UserRole.ADMIN, UserRole.SUPER_ADMIN]}
      navItems={NAV}
    >
      {feedback && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {reviewError && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {reviewError}
        </div>
      )}

      {loading ? (
        <Card>Loading your bookings and dine-in orders...</Card>
      ) : (
        <div className="space-y-8">
          <Card className="rounded-3xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-brand-orange" />
                <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                  Table Reservations ({bookings.length})
                </h2>
              </div>
              <Link href="/hotels">
                <Button size="sm" className="rounded-full">
                  Book a Hotel
                </Button>
              </Link>
            </div>

            {bookings.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                You have no table bookings yet. Visit Hotels to reserve a table.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#132247] dark:text-white">
                          {b.bookingRef}
                        </span>
                        <Badge
                          tone={
                            b.status === BookingStatus.CHECKED_IN ||
                            b.status === BookingStatus.APPROVED
                              ? 'green'
                              : b.status === BookingStatus.REJECTED
                                ? 'amber'
                                : 'orange'
                          }
                        >
                          {b.status}
                        </Badge>
                        {b.assignedTableNumber && (
                          <Badge tone="navy">Table {b.assignedTableNumber}</Badge>
                        )}
                      </div>
                      <h3 className="mt-1 font-bold text-[#132247] dark:text-white">
                        {b.shopId?.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {b.bookingDate} at {b.timeSlot} ·{' '}
                        {b.guestCount} guests
                      </p>
                      {b.rejectionReason && (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          Reason: {b.rejectionReason}
                        </p>
                      )}
                      {b.suggestedTimeSlot && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Hotel suggested new time: {b.suggestedTimeSlot}
                          </span>
                          <Button
                            size="sm"
                            onClick={() => handleAcceptSuggestion(b._id)}
                            className="rounded-full"
                          >
                            Accept {b.suggestedTimeSlot}
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {b.status === BookingStatus.CHECKED_IN && b.shopId?.slug && (
                        <Link href={`/hotels/${b.shopId.slug}`}>
                          <Button size="sm" className="rounded-full">
                            Order Food at Table
                          </Button>
                        </Link>
                      )}
                      {[BookingStatus.PENDING, BookingStatus.APPROVED, BookingStatus.WAITLISTED].includes(
                        b.status
                      ) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancel(b._id)}
                          className="rounded-full"
                        >
                          Cancel
                        </Button>
                      )}
                      {b.status === BookingStatus.COMPLETED && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setReviewOpenId((prev) => (prev === b._id ? null : b._id))}
                          className="rounded-full"
                        >
                          Rate Visit ★
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {reviewOpenId &&
                  (() => {
                    const target = bookings.find((bk) => bk._id === reviewOpenId);
                    if (!target) return null;
                    return (
                      <form
                        onSubmit={(e) => handleSubmitReview(e, target)}
                        className="rounded-2xl border border-brand-orange/40 bg-white p-4 dark:bg-brand-navy"
                      >
                        <p className="text-sm font-bold text-[#132247] dark:text-white">
                          Rate Your Visit at {target.shopId?.name}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <select
                            value={ratingVal}
                            onChange={(e) => setRatingVal(Number(e.target.value))}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value={5}>5 ★ Excellent</option>
                            <option value={4}>4 ★ Very Good</option>
                            <option value={3}>3 ★ Good</option>
                            <option value={2}>2 ★ Fair</option>
                            <option value={1}>1 ★ Poor</option>
                          </select>
                          <input
                            type="text"
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder="Share feedback on food, service, cleanliness..."
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <Button type="submit" size="sm" className="rounded-full">
                            Submit Review
                          </Button>
                        </div>
                      </form>
                    );
                  })()}
              </div>
            )}
          </Card>

          <Card className="rounded-3xl">
            <div className="flex items-center gap-2">
              <Utensils className="h-5 w-5 text-brand-orange" />
              <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                My Dine-In &amp; Food Orders ({orders.length})
              </h2>
            </div>

            {orders.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No orders placed yet. Once checked in at a table, place orders from the hotel menu.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((o) => (
                  <div
                    key={o._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold">{o.orderNumber}</span>
                        <Badge tone="green">{o.orderStatus}</Badge>
                        {o.tableNumber && <Badge tone="navy">Table {o.tableNumber}</Badge>}
                      </div>
                      <p className="mt-1 text-sm font-bold text-[#132247] dark:text-white">
                        {o.shopId?.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {o.items.map((i) => `${i.nameSnapshot} ×${i.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-extrabold tabular-nums text-brand-orange">
                        {formatINR(o.totalPaise)}
                      </p>
                      <p className="flex items-center justify-end gap-1 text-[11px] text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Server-verified
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
