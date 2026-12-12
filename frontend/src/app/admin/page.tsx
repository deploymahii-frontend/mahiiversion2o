'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Check, Clock, ShieldCheck, Users, X } from 'lucide-react';
import {
  BusinessCategory,
  formatIndianDate,
  formatINR,
  ShopVerificationStatus,
  UserRole,
} from '@mahii/shared';
import { PortalShell } from '@/components/layout/PortalShell';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

interface AdminMetrics {
  totalCustomers: number;
  totalShops: number;
  pendingApprovals: number;
  approvedShops: number;
  activeHotels: number;
  totalProducts: number;
}

interface AdminShopRow {
  _id: string;
  name: string;
  category: BusinessCategory;
  phone: string;
  address: {
    area: string;
    city: string;
  };
  verificationStatus: ShopVerificationStatus;
  isHotelActive: boolean;
  createdAt: string;
  reviewNotes?: string;
}

interface AuditEntry {
  _id: string;
  action: string;
  targetEntity: string;
  createdAt: string;
  summary?: {
    shopName?: string;
    newStatus?: string;
  };
}

interface DispatchOrderRow {
  _id: string;
  orderNumber: string;
  fulfillmentType: string;
  orderStatus: string;
  totalPaise: number;
  deliveryFeePaise?: number;
  customerNameSnapshot?: string;
  shopId?: { name?: string; address?: { area?: string; city?: string } } | null;
  deliveryAddressSnapshot?: {
    recipientName?: string;
    phone?: string;
    line1?: string;
    area?: string;
    city?: string;
    pincode?: string;
  };
}

interface DispatchPartnerRow {
  _id: string;
  city: string;
  vehicleType: string;
  vehicleNumber?: string;
  isOnline: boolean;
  kycStatus: string;
  totalDeliveries: number;
  userId?: { _id?: string; fullName?: string; phone?: string } | null;
}

interface DispatchAssignmentRow {
  _id: string;
  status: string;
  earningPaise?: number;
  pickupLabel?: string;
  dropLabel?: string;
  orderId?: { _id?: string; orderNumber?: string; orderStatus?: string; totalPaise?: number } | null;
  deliveryPartnerId?: { _id?: string; fullName?: string; phone?: string } | null;
}

interface AdminHotelAnalytics {
  summary: {
    totalHotels: number;
    pendingHotels: number;
    approvedHotels: number;
    activeHotels: number;
    totalViews: number;
    uniqueVisitors: number;
    totalBookings: number;
    completedVisits: number;
    dineInOrders: number;
    dineInGrossPaise: number;
    totalReviews: number;
    avgPlatformRating: number;
  };
  topHotels: Array<{
    _id: string;
    name: string;
    city: string;
    views: number;
    bookings: number;
    dineInOrders: number;
    avgRating: number;
    reviewCount: number;
  }>;
}

export default function AdminPortalPage() {
  const { accessToken } = useAuth();
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalCustomers: 0,
    totalShops: 0,
    pendingApprovals: 0,
    approvedShops: 0,
    activeHotels: 0,
    totalProducts: 0,
  });
  const [shops, setShops] = useState<AdminShopRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [hotelAnalytics, setHotelAnalytics] = useState<AdminHotelAnalytics | null>(null);
  const [dispatchOrders, setDispatchOrders] = useState<DispatchOrderRow[]>([]);
  const [dispatchPartners, setDispatchPartners] = useState<DispatchPartnerRow[]>([]);
  const [dispatchAssignments, setDispatchAssignments] = useState<DispatchAssignmentRow[]>([]);
  const [selectedRider, setSelectedRider] = useState<Record<string, string>>({});
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!accessToken) return;
    const [overviewRes, shopsRes, hotelAnaRes, dispatchRes] = await Promise.all([
      apiFetch<{ metrics: AdminMetrics; recentAuditLogs: AuditEntry[] }>('/admin/overview', {
        token: accessToken,
      }),
      apiFetch<{ shops: AdminShopRow[] }>(
        `/admin/shops${categoryFilter ? `?category=${encodeURIComponent(categoryFilter)}` : ''}`,
        { token: accessToken }
      ),
      apiFetch<AdminHotelAnalytics>('/admin/hotels/analytics', { token: accessToken }),
      apiFetch<{
        orders: DispatchOrderRow[];
        partners: DispatchPartnerRow[];
        assignments: DispatchAssignmentRow[];
      }>('/admin/delivery/queue', { token: accessToken }),
    ]);

    if (overviewRes.success && overviewRes.data) {
      setMetrics(overviewRes.data.metrics);
      setAuditLogs(overviewRes.data.recentAuditLogs ?? []);
    }
    if (shopsRes.success && shopsRes.data) {
      setShops(shopsRes.data.shops ?? []);
    }
    if (hotelAnaRes.success && hotelAnaRes.data) {
      setHotelAnalytics(hotelAnaRes.data);
    }
    if (dispatchRes.success && dispatchRes.data) {
      setDispatchOrders(dispatchRes.data.orders ?? []);
      setDispatchPartners(dispatchRes.data.partners ?? []);
      setDispatchAssignments(dispatchRes.data.assignments ?? []);
    }
  }, [accessToken, categoryFilter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleDecision = async (
    shopId: string,
    status:
      | ShopVerificationStatus.APPROVED
      | ShopVerificationStatus.NEEDS_CHANGES
      | ShopVerificationStatus.REJECTED
      | ShopVerificationStatus.SUSPENDED
  ) => {
    if (!accessToken) return;
    setError(null);
    setFeedback(null);

    const reviewNotes =
      noteInput[shopId]?.trim() ||
      (status === ShopVerificationStatus.REJECTED || status === ShopVerificationStatus.NEEDS_CHANGES
        ? 'Please update required business & FSSAI details.'
        : undefined);

    const res = await apiFetch(`/admin/shops/${shopId}/verification`, {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({ status, reviewNotes }),
    });

    if (!res.success) {
      setError(res.message);
      return;
    }

    setFeedback(`Updated verification status to ${status}.`);
    await loadAdminData();
  };

  const handleAssignDelivery = async (orderId: string) => {
    if (!accessToken) return;
    const deliveryPartnerUserId = selectedRider[orderId];
    if (!deliveryPartnerUserId) {
      setFeedback('Select a delivery partner before dispatching.');
      return;
    }
    setFeedback('');
    const res = await apiFetch('/admin/delivery/assign', {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({ orderId, deliveryPartnerUserId }),
    });
    if (!res.success) {
      setFeedback(res.message || 'Failed to assign delivery partner.');
      return;
    }
    setFeedback('Delivery partner assigned and order dispatched.');
    await loadAdminData();
  };

  const ADMIN_NAV = [
    { label: 'Executive Dashboard', href: '/admin', active: true },
    { label: 'Hotels & Approvals', href: '/admin', badge: `${metrics.pendingApprovals}` },
    { label: 'Audit Logs', href: '/admin', badge: `${auditLogs.length}` },
  ];

  return (
    <PortalShell
      portalTitle="Company Admin Portal"
      portalSubtitle="Live MongoDB governance, partner approvals, and hotel monitoring"
      allowedRoles={[UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.SUPPORT_AGENT]}
      navItems={ADMIN_NAV}
      variant="obsidian"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="navy">Protected by Server-Side RBAC</Badge>
          <Badge tone="green">Live version2o Telemetry</Badge>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-brand-panel px-3.5 py-2 text-xs font-semibold text-white"
        >
          <option value="">All Categories</option>
          <option value={BusinessCategory.HOTEL}>1. Hotels Only</option>
          <option value={BusinessCategory.MESS}>2. Mess &amp; Tiffin</option>
          <option value={BusinessCategory.RESTAURANT}>Restaurants</option>
          <option value={BusinessCategory.SWEETS}>Sweets &amp; Bakery</option>
        </select>
      </div>

      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-700 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-700 bg-red-950/50 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Live KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Registered Customers', value: metrics.totalCustomers, icon: Users, color: 'text-indigo-400' },
          { label: 'Pending Approvals', value: metrics.pendingApprovals, icon: Clock, color: 'text-amber-400' },
          { label: 'Approved Businesses', value: metrics.approvedShops, icon: ShieldCheck, color: 'text-emerald-400' },
          { label: 'Active Hotels', value: metrics.activeHotels, icon: Building2, color: 'text-brand-orange' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-800 bg-brand-panel p-5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <p className="mt-3 text-2xl font-extrabold tabular-nums text-white">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Live Business & Hotel Approval Queue */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-brand-panel">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-white">
              Business &amp; Hotel Approval Queue ({shops.length})
            </h2>
            <p className="text-xs text-slate-400">
              All actions write an immutable entry into AuditLog
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Business</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Submitted</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Review Note</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {shops.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-400">
                    No business registrations in database yet.
                  </td>
                </tr>
              ) : (
                shops.map((shop) => (
                  <tr key={shop._id} className="hover:bg-slate-900/40">
                    <td className="px-5 py-3.5 text-white">
                      <p className="font-semibold">{shop.name}</p>
                      <p className="text-xs text-slate-400">
                        {shop.address.area}, {shop.address.city} · {shop.phone}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 uppercase text-xs font-bold text-slate-300">
                      {shop.category}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {formatIndianDate(shop.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          shop.verificationStatus === ShopVerificationStatus.APPROVED
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : shop.verificationStatus === ShopVerificationStatus.REJECTED
                              ? 'bg-red-500/15 text-red-400'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {shop.verificationStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <input
                        type="text"
                        value={noteInput[shop._id] ?? ''}
                        onChange={(e) =>
                          setNoteInput((prev) => ({ ...prev, [shop._id]: e.target.value }))
                        }
                        placeholder="Optional reason..."
                        className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDecision(shop._id, ShopVerificationStatus.APPROVED)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDecision(shop._id, ShopVerificationStatus.NEEDS_CHANGES)
                          }
                          className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-500"
                        >
                          Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(shop._id, ShopVerificationStatus.REJECTED)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hotel Performance & Monitoring Section */}
      {hotelAnalytics && (
        <div className="mt-6 rounded-2xl border border-slate-800 bg-brand-panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">
                Platform Hotel Performance &amp; Dine-In Telemetry
              </h3>
              <p className="text-xs text-slate-400">
                Views: {hotelAnalytics.summary.totalViews} ({hotelAnalytics.summary.uniqueVisitors}{' '}
                unique) · Bookings: {hotelAnalytics.summary.totalBookings} · Completed Visits:{' '}
                {hotelAnalytics.summary.completedVisits} · Dine-In GMV:{' '}
                {formatINR(hotelAnalytics.summary.dineInGrossPaise)} · Avg Rating:{' '}
                {hotelAnalytics.summary.avgPlatformRating > 0
                  ? `${hotelAnalytics.summary.avgPlatformRating} ★`
                  : '—'}
              </p>
            </div>
          </div>

          {hotelAnalytics.topHotels.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Hotel</th>
                    <th className="py-2 pr-4">City</th>
                    <th className="py-2 pr-4">Views</th>
                    <th className="py-2 pr-4">Bookings</th>
                    <th className="py-2 pr-4">Dine-In Orders</th>
                    <th className="py-2">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-slate-200">
                  {hotelAnalytics.topHotels.map((h) => (
                    <tr key={h._id}>
                      <td className="py-2 pr-4 font-semibold">{h.name}</td>
                      <td className="py-2 pr-4">{h.city}</td>
                      <td className="py-2 pr-4">{h.views}</td>
                      <td className="py-2 pr-4">{h.bookings}</td>
                      <td className="py-2 pr-4">{h.dineInOrders}</td>
                      <td className="py-2">
                        {h.avgRating > 0 ? `${h.avgRating} ★ (${h.reviewCount})` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. Manual Delivery Dispatch Queue */}
      <section className="rounded-[24px] bg-white p-6 border border-[#D4DFEE] shadow-[0_6px_20px_rgba(19,34,71,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#132247]">4. Manual Delivery Dispatch Queue</h2>
            <p className="text-xs text-[#64748B]">
              Assign active customer DELIVERY orders to verified delivery partners in real time.
            </p>
          </div>
          <span className="rounded-full bg-[#EAF0FA] px-3 py-1 text-xs font-bold text-[#132247]">
            {dispatchPartners.filter((p) => p.isOnline).length} Online Riders / {dispatchPartners.length} Registered
          </span>
        </div>

        {dispatchOrders.length === 0 && dispatchAssignments.length === 0 ? (
          <p className="text-sm text-[#64748B]">No delivery orders awaiting dispatch or in transit.</p>
        ) : (
          <div className="space-y-4">
            {dispatchOrders.map((order) => (
              <div
                key={order._id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] p-4 bg-[#F8FAFC]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF6B35]">{order.orderNumber}</span>
                    <span className="rounded-full bg-white border border-[#D4DFEE] px-2.5 py-0.5 text-[11px] font-bold text-[#132247]">
                      {order.orderStatus}
                    </span>
                    <span className="text-xs font-semibold text-[#132247]">
                      ₹{((order.totalPaise ?? 0) / 100).toFixed(0)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#132247]">
                    Pickup: {order.shopId?.name || 'Local Shop'} (
                    {order.shopId?.address?.area || order.shopId?.address?.city || 'Local'})
                  </p>
                  <p className="text-xs text-[#475569]">
                    Drop: {order.deliveryAddressSnapshot?.recipientName || order.customerNameSnapshot || 'Customer'} (
                    {order.deliveryAddressSnapshot?.phone || 'N/A'}) •{' '}
                    {[
                      order.deliveryAddressSnapshot?.line1,
                      order.deliveryAddressSnapshot?.area,
                      order.deliveryAddressSnapshot?.city,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedRider[order._id] || ''}
                    onChange={(e) =>
                      setSelectedRider((prev) => ({ ...prev, [order._id]: e.target.value }))
                    }
                    className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#132247]"
                  >
                    <option value="">Select delivery partner...</option>
                    {dispatchPartners
                      .filter((partner) => Boolean(partner.userId?._id))
                      .map((partner) => (
                        <option key={partner._id} value={String(partner.userId?._id)}>
                          {partner.userId?.fullName || 'Rider'} ({partner.vehicleType} •{' '}
                          {partner.isOnline ? 'Online' : 'Offline'})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssignDelivery(order._id)}
                    className="rounded-full bg-[#132247] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E3A8A] transition"
                  >
                    Assign Rider
                  </button>
                </div>
              </div>
            ))}

            {dispatchAssignments.length > 0 && (
              <div className="pt-2 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Recent Assigned Deliveries
                </h3>
                {dispatchAssignments.map((assignment) => (
                  <div
                    key={assignment._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] px-4 py-3 bg-white text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#132247]">
                        {assignment.orderId?.orderNumber || 'Order'} •{' '}
                        {assignment.deliveryPartnerId?.fullName || 'Delivery Partner'} (
                        {assignment.deliveryPartnerId?.phone || 'N/A'})
                      </p>
                      <p className="text-[#64748B]">
                        {assignment.pickupLabel} → {assignment.dropLabel}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-bold text-emerald-700">
                      {assignment.status.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Audit Log Trail */}
      <div className="mt-6 rounded-2xl border border-slate-800 bg-brand-panel p-5">
        <h3 className="text-sm font-bold text-white">Recent Admin Audit Logs</h3>
        {auditLogs.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">No admin verification actions logged yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            {auditLogs.map((log) => (
              <li key={log._id} className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                <span>
                  <strong className="text-brand-orange">{log.action}</strong> —{' '}
                  {log.summary?.shopName ?? log.targetEntity}
                </span>
                <span className="text-slate-500">{formatIndianDate(log.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortalShell>
  );
}
