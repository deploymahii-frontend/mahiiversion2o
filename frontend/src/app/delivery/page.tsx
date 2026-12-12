'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bike, CheckCircle2, IndianRupee, MapPin, Navigation } from 'lucide-react';
import { formatINR, UserRole } from '@mahii/shared';
import { PortalShell } from '@/components/layout/PortalShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

interface DeliveryPartnerProfile {
  city: string;
  vehicleType: 'bike' | 'scooter' | 'cycle';
  vehicleNumber?: string;
  kycStatus: string;
  isOnline: boolean;
  totalDeliveries: number;
  totalEarningsPaise: number;
}

interface DeliveryAssignmentRow {
  _id: string;
  pickupLabel: string;
  dropLabel: string;
  customerPhone: string;
  earningPaise: number;
  status: 'assigned' | 'accepted' | 'picked_up' | 'delivered' | 'rejected';
  orderId?: {
    orderNumber: string;
    totalPaise: number;
    orderStatus: string;
  };
}

export default function DeliveryPartnerPortalPage() {
  const { accessToken } = useAuth();
  const [partner, setPartner] = useState<DeliveryPartnerProfile | null>(null);
  const [assignments, setAssignments] = useState<DeliveryAssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDelivery = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await apiFetch<{
        partner: DeliveryPartnerProfile;
        assignments: DeliveryAssignmentRow[];
      }>('/delivery/profile', { token: accessToken });
      if (res.success && res.data) {
        setPartner(res.data.partner);
        setAssignments(res.data.assignments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadDelivery();
  }, [loadDelivery]);

  const handleToggleOnline = async () => {
    if (!accessToken || !partner) return;
    const res = await apiFetch<{ partner: DeliveryPartnerProfile }>('/delivery/profile', {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({ isOnline: !partner.isOnline }),
    });
    if (res.success && res.data) {
      setPartner(res.data.partner);
      setFeedback(
        res.data.partner.isOnline ? 'You are now Online for deliveries.' : 'You are now Offline.'
      );
    }
  };

  const handleAssignmentStatus = async (
    assignmentId: string,
    status: 'accepted' | 'picked_up' | 'delivered' | 'rejected'
  ) => {
    if (!accessToken) return;
    const res = await apiFetch(`/delivery/assignments/${assignmentId}`, {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({ status }),
    });
    if (res.success) {
      setFeedback(`Delivery marked as ${status}.`);
      await loadDelivery();
    }
  };

  const activeCount = assignments.filter((a) =>
    ['assigned', 'accepted', 'picked_up'].includes(a.status)
  ).length;

  const DELIVERY_NAV = [
    { label: 'Availability & Queue', href: '/delivery', active: true, badge: `${activeCount}` },
    {
      label: 'Completed Deliveries',
      href: '/delivery',
      badge: `${partner?.totalDeliveries ?? 0}`,
    },
  ];

  return (
    <PortalShell
      portalTitle="Delivery Partner Portal"
      portalSubtitle="Duty status, admin-assigned city deliveries, and transparent INR earnings"
      allowedRoles={[UserRole.DELIVERY_PARTNER, UserRole.ADMIN, UserRole.SUPER_ADMIN]}
      navItems={DELIVERY_NAV}
    >
      {feedback && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {loading ? (
        <Card>Loading your delivery profile from MongoDB...</Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <Card className="flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500">Duty Availability</span>
                <Badge tone={partner?.isOnline ? 'green' : 'slate'}>
                  {partner?.isOnline ? 'Online' : 'Offline'}
                </Badge>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-brand-orange dark:bg-orange-950/40">
                  <Bike className="h-5 w-5" />
                </div>
                <p className="text-xs text-slate-500">
                  City: {partner?.city ?? 'Kolhapur'} · Vehicle: {partner?.vehicleType ?? 'scooter'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleOnline}
                className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-bold text-white transition ${
                  partner?.isOnline
                    ? 'bg-slate-800 hover:bg-slate-700'
                    : 'bg-brand-orange hover:bg-brand-orangeHover'
                }`}
              >
                {partner?.isOnline ? 'Go Offline' : 'Go Online Now'}
              </button>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500">Assigned Deliveries</span>
                <Navigation className="h-4 w-4 text-brand-orange" />
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-brand-navy dark:text-white">
                {activeCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Completed total: {partner?.totalDeliveries ?? 0}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500">Total Earnings</span>
                <IndianRupee className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-brand-navy dark:text-white">
                {formatINR(partner?.totalEarningsPaise ?? 0, true)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Zero hidden deductions · Direct INR settlement records
              </p>
            </Card>
          </div>

          <Card className="rounded-3xl">
            <h2 className="text-base font-extrabold text-[#132247] dark:text-white">
              Assigned Delivery Tasks ({assignments.length})
            </h2>
            {assignments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No deliveries assigned to you yet. Go Online to appear in Admin Dispatch.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {assignments.map((a) => (
                  <div
                    key={a._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold">{a.orderId?.orderNumber}</span>
                        <Badge tone={a.status === 'delivered' ? 'green' : 'orange'}>
                          {a.status}
                        </Badge>
                        <span className="text-xs font-bold text-emerald-600">
                          Earn {formatINR(a.earningPaise)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                        <strong>Pickup:</strong> {a.pickupLabel} → <strong>Drop:</strong>{' '}
                        {a.dropLabel} ({a.customerPhone})
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {a.status === 'assigned' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleAssignmentStatus(a._id, 'accepted')}
                            className="rounded-full"
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAssignmentStatus(a._id, 'rejected')}
                            className="rounded-full"
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {a.status === 'accepted' && (
                        <Button
                          size="sm"
                          onClick={() => handleAssignmentStatus(a._id, 'picked_up')}
                          className="rounded-full"
                        >
                          Confirm Pickup
                        </Button>
                      )}
                      {a.status === 'picked_up' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleAssignmentStatus(a._id, 'delivered')}
                          className="rounded-full"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Mark Delivered
                        </Button>
                      )}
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
