'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Table2,
  Utensils,
  XCircle,
} from 'lucide-react';
import {
  BookingApprovalMode,
  BookingStatus,
  BusinessCategory,
  DietaryType,
  DineInRequestStatus,
  formatINR,
  FulfillmentType,
  OrderStatus,
  ShopVerificationStatus,
  UserRole,
} from '@mahii/shared';
import { RevenueAreaChart } from '@/components/charts/DashboardCharts';
import { PortalShell } from '@/components/layout/PortalShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

interface PartnerTable {
  _id: string;
  tableNumber: string;
  capacity: number;
  tableType: string;
  isAvailable: boolean;
}

interface PartnerProduct {
  _id: string;
  name: string;
  categoryName: string;
  dietaryType: DietaryType;
  pricePaise: number;
  prepTimeMinutes: number;
  isAvailable: boolean;
  isSoldOut: boolean;
}

interface PartnerBooking {
  _id: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  bookingDate: string;
  timeSlot: string;
  guestCount: number;
  specialRequest?: string;
  status: BookingStatus;
  assignedTableId?: string;
  assignedTableNumber?: string;
}

interface PartnerOrder {
  _id: string;
  orderNumber: string;
  orderType: FulfillmentType;
  customerName: string;
  tableNumber?: string;
  totalPaise: number;
  orderStatus: OrderStatus;
  paymentStatus: string;
  specialInstructions?: string;
  createdAt: string;
  items: Array<{ nameSnapshot: string; quantity: number; lineTotalPaise: number }>;
}

interface PartnerDineInRequest {
  _id: string;
  requestRef: string;
  customerName: string;
  customerPhone?: string;
  tableNumber: string;
  totalDishCount: number;
  totalPaise: number;
  specialRequirements?: string;
  status: DineInRequestStatus;
  rejectionReason?: string;
  createdAt: string;
  approvedAt?: string;
  completedAt?: string;
  items: Array<{
    nameSnapshot: string;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }>;
}

interface DineInRequestCounts {
  pendingApproval: number;
  approved: number;
  completed: number;
  rejected: number;
  total: number;
}

interface PartnerShop {
  _id: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  description?: string;
  phone: string;
  address: {
    line1: string;
    area: string;
    city: string;
    pincode: string;
  };
  verificationStatus: ShopVerificationStatus;
  reviewNotes?: string;
  isHotelActive: boolean;
  isOpenNow: boolean;
  operatingHoursSummary: string;
  hotelSettings?: {
    approvalMode: BookingApprovalMode;
    totalCapacity: number;
    slotDurationMinutes: number;
    maxGuestsPerBooking: number;
  } | null;
  tables: PartnerTable[];
}

interface PartnerAnalytics {
  totalViews: number;
  uniqueVisitors: number;
  totalBookings: number;
  approvedBookings: number;
  rejectedBookings: number;
  completedVisits: number;
  bookingConversionRate: number;
  dineInOrders: number;
  dineInRevenuePaise: number;
  avgRating: number;
  reviewCount: number;
  popularItems: Array<{ name: string; quantity: number; revenuePaise: number }>;
  dailyViewsSeries: Array<{ label: string; value: number }>;
  recentReviews: Array<{
    _id: string;
    customerName: string;
    overallRating: number;
    comment?: string;
  }>;
}

export default function BusinessPartnerPortalPage() {
  const { accessToken } = useAuth();
  const [shops, setShops] = useState<PartnerShop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [products, setProducts] = useState<PartnerProduct[]>([]);
  const [bookings, setBookings] = useState<PartnerBooking[]>([]);
  const [orders, setOrders] = useState<PartnerOrder[]>([]);
  const [dineInRequests, setDineInRequests] = useState<PartnerDineInRequest[]>([]);
  const [dineInCounts, setDineInCounts] = useState<DineInRequestCounts>({
    pendingApproval: 0,
    approved: 0,
    completed: 0,
    rejected: 0,
    total: 0,
  });
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('all');
  const [requestRejectId, setRequestRejectId] = useState<string | null>(null);
  const [requestRejectReason, setRequestRejectReason] = useState<Record<string, string>>({});
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [analytics, setAnalytics] = useState<PartnerAnalytics | null>(null);
  const [dailyMenus, setDailyMenus] = useState<
    Array<{
      _id: string;
      menuDate: string;
      mealSlot: 'breakfast' | 'lunch' | 'dinner';
      title: string;
      items: string[];
      pricePaise: number;
      availablePlates: number;
    }>
  >([]);
  const [dmDate, setDmDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  );
  const [dmSlot, setDmSlot] = useState<'breakfast' | 'lunch' | 'dinner'>('lunch');
  const [dmTitle, setDmTitle] = useState("Today's Special Veg Tiffin");
  const [dmItems, setDmItems] = useState('3 Chapatis, Paneer Bhaji, Dal, Rice, Salad');
  const [dmPriceRs, setDmPriceRs] = useState('110');
  const [dmPlates, setDmPlates] = useState('30');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('');
  const [selectedTableForBooking, setSelectedTableForBooking] = useState<Record<string, string>>({});
  const [rejectReasonInput, setRejectReasonInput] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    | 'live_desk'
    | 'overview'
    | 'bookings'
    | 'orders'
    | 'menu'
    | 'daily_menu'
    | 'hotel'
    | 'analytics'
    | 'register'
  >('live_desk');

  // Business / Hotel Registration Form State
  const [regName, setRegName] = useState('');
  const [regCategory, setRegCategory] = useState<BusinessCategory>(BusinessCategory.HOTEL);
  const [regPhone, setRegPhone] = useState('');
  const [regLine1, setRegLine1] = useState('');
  const [regArea, setRegArea] = useState('');
  const [regCity, setRegCity] = useState('Kolhapur');
  const [regPincode, setRegPincode] = useState('416234');
  const [regCuisines, setRegCuisines] = useState('Maharashtrian, North Indian');
  const [regFacilities, setRegFacilities] = useState('AC, Family Seating, Parking');
  const [regFssai, setRegFssai] = useState('');
  const [regGst, setRegGst] = useState('');
  const [regCapacity, setRegCapacity] = useState('24');
  const [regTableCount, setRegTableCount] = useState('6');
  const [regApprovalMode, setRegApprovalMode] = useState<BookingApprovalMode>(
    BookingApprovalMode.MANUAL
  );

  // Menu Item Form State
  const [itemName, setItemName] = useState('');
  const [itemCat, setItemCat] = useState('Main Course');
  const [itemDiet, setItemDiet] = useState<DietaryType>(DietaryType.VEG);
  const [itemPriceRs, setItemPriceRs] = useState('150');

  // Add Table Form State
  const [tableNumber, setTableNumber] = useState('');
  const [tableCapacity, setTableCapacity] = useState('4');
  const [tableType, setTableType] = useState<'regular' | 'family' | 'ac' | 'outdoor' | 'cabin'>(
    'family'
  );

  const loadShops = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ shops: PartnerShop[] }>('/partners/shops', {
        token: accessToken,
      });
      if (res.success && res.data) {
        setShops(res.data.shops);
        if (res.data.shops.length > 0) {
          setSelectedShopId((prev) => prev ?? res.data!.shops[0]._id);
        } else {
          setActiveTab('register');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  const loadShopOperations = useCallback(
    async (shopId: string) => {
      if (!accessToken) return;
      const orderQs = orderTypeFilter ? `?orderType=${encodeURIComponent(orderTypeFilter)}` : '';
      const [prodRes, bookRes, ordRes, walkInRes, anaRes, dmRes] = await Promise.all([
        apiFetch<{ products: PartnerProduct[] }>(`/partners/shops/${shopId}/products`, {
          token: accessToken,
        }),
        apiFetch<{ bookings: PartnerBooking[] }>(`/partners/shops/${shopId}/bookings`, {
          token: accessToken,
        }),
        apiFetch<{ orders: PartnerOrder[] }>(`/partners/shops/${shopId}/orders${orderQs}`, {
          token: accessToken,
        }),
        apiFetch<{ requests: PartnerDineInRequest[]; counts: DineInRequestCounts }>(
          `/partners/shops/${shopId}/dine-in-requests`,
          { token: accessToken }
        ),
        apiFetch<PartnerAnalytics>(`/partners/shops/${shopId}/analytics`, {
          token: accessToken,
        }),
        apiFetch<{ dailyMenus: typeof dailyMenus }>(`/partners/shops/${shopId}/daily-menus`, {
          token: accessToken,
        }),
      ]);
      if (prodRes.success && prodRes.data) setProducts(prodRes.data.products);
      if (bookRes.success && bookRes.data) setBookings(bookRes.data.bookings);
      if (ordRes.success && ordRes.data) setOrders(ordRes.data.orders);
      if (walkInRes.success && walkInRes.data) {
        setDineInRequests(walkInRes.data.requests ?? []);
        if (walkInRes.data.counts) setDineInCounts(walkInRes.data.counts);
      }
      if (anaRes.success && anaRes.data) setAnalytics(anaRes.data);
      if (dmRes.success && dmRes.data) setDailyMenus(dmRes.data.dailyMenus ?? []);
    },
    [accessToken, orderTypeFilter]
  );

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  useEffect(() => {
    if (selectedShopId) {
      loadShopOperations(selectedShopId);
    }
  }, [selectedShopId, loadShopOperations]);

  // Auto-refresh live table orders every 5 seconds so new customer requests appear automatically
  useEffect(() => {
    if (!selectedShopId || !accessToken) return;
    const timer = setInterval(() => {
      apiFetch<{ requests: PartnerDineInRequest[]; counts: DineInRequestCounts }>(
        `/partners/shops/${selectedShopId}/dine-in-requests`,
        { token: accessToken }
      )
        .then((res) => {
          if (res.success && res.data) {
            setDineInRequests(res.data.requests ?? []);
            if (res.data.counts) setDineInCounts(res.data.counts);
          }
        })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [selectedShopId, accessToken]);

  const currentShop = shops.find((s) => s._id === selectedShopId) ?? null;
  const isHotelType =
    currentShop?.category === BusinessCategory.HOTEL ||
    currentShop?.category === BusinessCategory.RESTAURANT;
  const isMessType =
    currentShop?.category === BusinessCategory.MESS ||
    currentShop?.category === BusinessCategory.TIFFIN;

  const handlePublishDailyMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !currentShop) return;
    setError(null);
    const res = await apiFetch(`/partners/shops/${currentShop._id}/daily-menus`, {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({
        menuDate: dmDate,
        mealSlot: dmSlot,
        title: dmTitle,
        items: dmItems
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        pricePaise: Math.round(Number(dmPriceRs) * 100),
        availablePlates: Number(dmPlates) || 30,
      }),
    });
    if (!res.success) {
      setError(res.message);
      return;
    }
    setFeedback('Daily Mess/Tiffin menu published!');
    await loadShopOperations(currentShop._id);
  };

  const handleRegisterBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    setFeedback(null);

    const isHotelOrRest =
      regCategory === BusinessCategory.HOTEL || regCategory === BusinessCategory.RESTAURANT;

    const res = await apiFetch<{ shop: PartnerShop }>('/partners/shops', {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({
        name: regName,
        category: regCategory,
        phone: regPhone,
        address: {
          line1: regLine1,
          area: regArea,
          city: regCity,
          state: 'Maharashtra',
          pincode: regPincode,
        },
        cuisineTypes: regCuisines
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        facilities: regFacilities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        fssaiNumber: regFssai.trim() || undefined,
        gstNumber: regGst.trim() || undefined,
        ...(isHotelOrRest
          ? {
              hotelConfig: {
                approvalMode: regApprovalMode,
                totalCapacity: Number(regCapacity) || 24,
                tableCount: Number(regTableCount) || 6,
              },
            }
          : {}),
      }),
    });

    if (!res.success || !res.data) {
      setError(res.message || 'Failed to register business');
      return;
    }

    setFeedback('Business submitted! Waiting for Admin verification.');
    setSelectedShopId(res.data.shop._id);
    setActiveTab('overview');
    setRegName('');
    await loadShops();
  };

  const handleToggleHotelActive = async () => {
    if (!accessToken || !currentShop) return;
    setError(null);
    const res = await apiFetch<{ shop: PartnerShop }>(`/partners/shops/${currentShop._id}`, {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({ isHotelActive: !currentShop.isHotelActive }),
    });
    if (!res.success) {
      setError(res.message);
      return;
    }
    setFeedback(
      !currentShop.isHotelActive
        ? 'Hotel listing is now active for customers!'
        : 'Hotel listing paused.'
    );
    await loadShops();
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !currentShop) return;
    setError(null);
    const pricePaise = Math.round(Number(itemPriceRs) * 100);
    const res = await apiFetch(`/partners/shops/${currentShop._id}/products`, {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({
        name: itemName,
        categoryName: itemCat,
        dietaryType: itemDiet,
        pricePaise,
      }),
    });
    if (!res.success) {
      setError(res.message);
      return;
    }
    setItemName('');
    setFeedback('Menu item saved to MongoDB.');
    await loadShopOperations(currentShop._id);
  };

  const handleToggleSoldOut = async (product: PartnerProduct) => {
    if (!accessToken || !currentShop) return;
    await apiFetch(`/partners/shops/${currentShop._id}/products/${product._id}`, {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({ isSoldOut: !product.isSoldOut }),
    });
    await loadShopOperations(currentShop._id);
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !currentShop) return;
    setError(null);
    const res = await apiFetch(`/partners/shops/${currentShop._id}/tables`, {
      method: 'POST',
      token: accessToken,
      body: JSON.stringify({
        tableNumber,
        capacity: Number(tableCapacity) || 4,
        tableType,
      }),
    });
    if (!res.success) {
      setError(res.message);
      return;
    }
    setTableNumber('');
    setFeedback('Table added to Hotel & Dine-in configuration.');
    await loadShops();
  };

  const handleBookingAction = async (
    booking: PartnerBooking,
    action: 'approve' | 'reject' | 'waitlist' | 'check_in' | 'complete' | 'no_show'
  ) => {
    if (!accessToken || !currentShop) return;
    setError(null);
    setFeedback(null);

    const chosenTableId =
      selectedTableForBooking[booking._id] ||
      booking.assignedTableId ||
      currentShop.tables.find((t) => t.isAvailable && t.capacity >= booking.guestCount)?._id;

    const res = await apiFetch(`/partners/shops/${currentShop._id}/bookings/${booking._id}`, {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({
        action,
        ...(action === 'approve' || action === 'check_in' ? { tableId: chosenTableId } : {}),
        ...(action === 'reject'
          ? { rejectionReason: rejectReasonInput[booking._id] || 'Slot unavailable' }
          : {}),
      }),
    });

    if (!res.success) {
      setError(res.message);
      return;
    }

    setFeedback(res.message);
    await loadShopOperations(currentShop._id);
  };

  const handleOrderStatus = async (orderId: string, orderStatus: OrderStatus) => {
    if (!accessToken || !currentShop) return;
    setError(null);
    const res = await apiFetch(`/partners/shops/${currentShop._id}/orders/${orderId}/status`, {
      method: 'PATCH',
      token: accessToken,
      body: JSON.stringify({ orderStatus }),
    });
    if (!res.success) {
      setError(res.message);
      return;
    }
    setFeedback(`Order moved to ${orderStatus}.`);
    await loadShopOperations(currentShop._id);
  };

  const handleDineInRequestAction = async (
    requestId: string,
    action: 'approve' | 'complete' | 'reject'
  ) => {
    if (!accessToken || !currentShop) return;
    setError(null);
    setFeedback(null);
    setBusyRequestId(requestId);
    try {
      const res = await apiFetch(
        `/partners/shops/${currentShop._id}/dine-in-requests/${requestId}`,
        {
          method: 'PATCH',
          token: accessToken,
          body: JSON.stringify({
            action,
            ...(action === 'reject' && requestRejectReason[requestId]?.trim()
              ? { rejectionReason: requestRejectReason[requestId].trim() }
              : {}),
          }),
        }
      );
      if (!res.success) {
        setError(res.message);
        return;
      }
      setRequestRejectId(null);
      setFeedback(res.message);
      await loadShopOperations(currentShop._id);
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleManualRefresh = async () => {
    if (!currentShop) return;
    setRefreshingLive(true);
    try {
      await loadShopOperations(currentShop._id);
    } finally {
      setRefreshingLive(false);
    }
  };

  const filteredDineInRequests = dineInRequests.filter((r) =>
    requestStatusFilter === 'all' ? true : r.status === requestStatusFilter
  );

  const pendingBookingsCount = bookings.filter((b) => b.status === BookingStatus.PENDING).length;
  const activeOrdersCount = orders.filter(
    (o) => o.orderStatus !== OrderStatus.COMPLETED && o.orderStatus !== OrderStatus.CANCELLED
  ).length;

  const PARTNER_NAV = [
    {
      label: 'Live Table Orders',
      href: '/partner',
      active: activeTab === 'live_desk',
      badge: `${dineInCounts.pendingApproval} pending`,
    },
    { label: 'Dashboard Overview', href: '/partner', active: activeTab === 'overview' },
    { label: 'Orders Queue', href: '/partner', badge: `${orders.length}` },
    { label: 'Menu & Pricing', href: '/partner', badge: `${products.length}` },
    ...(isHotelType
      ? [
          {
            label: 'Advance Bookings',
            href: '/partner',
            badge: `${pendingBookingsCount} pending`,
          },
          {
            label: 'Hotel Tables',
            href: '/partner',
            badge: `${currentShop?.tables.length ?? 0}`,
          },
        ]
      : []),
  ];

  return (
    <PortalShell
      portalTitle="Shop Owner Dashboard"
      portalSubtitle="Simple mobile-friendly counter for table orders, approvals & menu"
      allowedRoles={[UserRole.BUSINESS_PARTNER, UserRole.ADMIN, UserRole.SUPER_ADMIN]}
      navItems={PARTNER_NAV}
    >
      {/* Top Action Tabs (Horizontally Scrollable on Mobile) */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1.5">
          {currentShop && (
            <button
              type="button"
              onClick={() => setActiveTab('live_desk')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-extrabold transition ${
                activeTab === 'live_desk'
                  ? 'bg-brand-orange text-white shadow-md'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Live Table Orders ({dineInCounts.pendingApproval} Pending)
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
              activeTab === 'overview'
                ? 'bg-[#132247] text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
            }`}
          >
            Overview
          </button>
          {currentShop && isMessType && (
            <button
              type="button"
              onClick={() => setActiveTab('daily_menu')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
                activeTab === 'daily_menu'
                  ? 'bg-[#132247] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Daily Tiffin ({dailyMenus.length})
            </button>
          )}
          {currentShop && isHotelType && (
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
                activeTab === 'bookings'
                  ? 'bg-[#132247] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Advance Bookings ({bookings.length})
            </button>
          )}
          {currentShop && (
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
                activeTab === 'orders'
                  ? 'bg-[#132247] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Orders ({orders.length})
            </button>
          )}
          {currentShop && (
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
                activeTab === 'menu'
                  ? 'bg-[#132247] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Menu ({products.length})
            </button>
          )}
          {currentShop && isHotelType && (
            <button
              type="button"
              onClick={() => setActiveTab('hotel')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
                activeTab === 'hotel'
                  ? 'bg-[#132247] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Tables ({currentShop.tables.length})
            </button>
          )}
          {currentShop && (
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
                activeTab === 'analytics'
                  ? 'bg-[#132247] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
              }`}
            >
              Analytics
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold ${
              activeTab === 'register'
                ? 'bg-brand-orange text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
            }`}
          >
            + Register Hotel
          </button>
        </div>

        {shops.length > 1 && (
          <select
            value={selectedShopId ?? ''}
            onChange={(e) => setSelectedShopId(e.target.value)}
            className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold dark:border-slate-700 dark:bg-brand-navy sm:w-auto"
          >
            {shops.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.category})
              </option>
            ))}
          </select>
        )}
      </div>

      {feedback && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <Card>Loading your business records from MongoDB...</Card>
      ) : activeTab === 'register' || !currentShop ? (
        <Card className="rounded-3xl">
          <h2 className="text-xl font-extrabold text-[#132247] dark:text-white">
            Register Business or Hotel / Dining
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Submitted businesses stay in Pending Review until approved by Company Admin.
          </p>

          <form onSubmit={handleRegisterBusiness} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Business Category
                </label>
                <select
                  value={regCategory}
                  onChange={(e) => setRegCategory(e.target.value as BusinessCategory)}
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value={BusinessCategory.HOTEL}>1. Hotel / Dining</option>
                  <option value={BusinessCategory.MESS}>2. Mess / Tiffin Service</option>
                  <option value={BusinessCategory.RESTAURANT}>Restaurant</option>
                  <option value={BusinessCategory.BAKERY}>Bakery</option>
                  <option value={BusinessCategory.SWEETS}>Sweet Shop</option>
                  <option value={BusinessCategory.CAFE}>Cafe</option>
                  <option value={BusinessCategory.STREET_FOOD}>Street Food</option>
                  <option value={BusinessCategory.CLOUD_KITCHEN}>Cloud Kitchen</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Business / Hotel Name
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g., Hotel Kolhapur Darbar"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Contact Phone (+91)
                </label>
                <input
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  FSSAI Number (Optional)
                </label>
                <input
                  type="text"
                  value={regFssai}
                  onChange={(e) => setRegFssai(e.target.value)}
                  placeholder="14-digit FSSAI"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  GST Number (Optional)
                </label>
                <input
                  type="text"
                  value={regGst}
                  onChange={(e) => setRegGst(e.target.value)}
                  placeholder="GSTIN"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={regLine1}
                  onChange={(e) => setRegLine1(e.target.value)}
                  placeholder="Shop / Building / Road"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Area</label>
                <input
                  type="text"
                  required
                  value={regArea}
                  onChange={(e) => setRegArea(e.target.value)}
                  placeholder="KIT / Rajarampuri"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">PIN Code</label>
                <input
                  type="text"
                  required
                  value={regPincode}
                  onChange={(e) => setRegPincode(e.target.value)}
                  placeholder="416234"
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">City</label>
                <input
                  type="text"
                  required
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Cuisines (comma separated)
                </label>
                <input
                  type="text"
                  value={regCuisines}
                  onChange={(e) => setRegCuisines(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F8FAFD] px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            {(regCategory === BusinessCategory.HOTEL ||
              regCategory === BusinessCategory.RESTAURANT) && (
              <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 dark:border-orange-900/50 dark:bg-orange-950/20">
                <p className="text-xs font-extrabold uppercase text-brand-orange">
                  Hotel Seating &amp; Booking Configuration
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold">Total Seats</label>
                    <input
                      type="number"
                      min={1}
                      value={regCapacity}
                      onChange={(e) => setRegCapacity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">Initial Tables</label>
                    <input
                      type="number"
                      min={1}
                      value={regTableCount}
                      onChange={(e) => setRegTableCount(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">Booking Approval</label>
                    <select
                      value={regApprovalMode}
                      onChange={(e) => setRegApprovalMode(e.target.value as BookingApprovalMode)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value={BookingApprovalMode.MANUAL}>Manual Owner Approval</option>
                      <option value={BookingApprovalMode.AUTOMATIC}>Automatic Confirmation</option>
                    </select>
                  </div>
                </div>
                <div className="mt-3">
                  <label className="block text-xs font-semibold">
                    Facilities (comma separated)
                  </label>
                  <input
                    type="text"
                    value={regFacilities}
                    onChange={(e) => setRegFacilities(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            <Button type="submit" className="rounded-full px-6">
              Submit Business for Admin Approval
            </Button>
          </form>
        </Card>
      ) : activeTab === 'live_desk' ? (
        <div className="space-y-4">
          {/* Simple Mobile-Friendly Header & Live Counters */}
          <div className="rounded-3xl bg-gradient-to-r from-[#132247] to-[#1B2F63] p-4 text-white shadow-md sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
                  Simple Live Counter · Auto-Syncs Every 5s
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold sm:text-xl">
                  {currentShop.name} — Table Orders
                </h2>
              </div>
              <button
                type="button"
                onClick={handleManualRefresh}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-orange"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshingLive ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <button
                type="button"
                onClick={() => setRequestStatusFilter(DineInRequestStatus.PENDING_APPROVAL)}
                className="rounded-2xl bg-amber-500/20 p-3 transition hover:bg-amber-500/30"
              >
                <p className="text-2xl font-extrabold tabular-nums text-amber-300">
                  {dineInCounts.pendingApproval}
                </p>
                <p className="text-[11px] font-bold text-amber-100">Pending</p>
              </button>
              <button
                type="button"
                onClick={() => setRequestStatusFilter(DineInRequestStatus.APPROVED)}
                className="rounded-2xl bg-emerald-500/20 p-3 transition hover:bg-emerald-500/30"
              >
                <p className="text-2xl font-extrabold tabular-nums text-emerald-300">
                  {dineInCounts.approved}
                </p>
                <p className="text-[11px] font-bold text-emerald-100">Approved</p>
              </button>
              <button
                type="button"
                onClick={() => setRequestStatusFilter(DineInRequestStatus.COMPLETED)}
                className="rounded-2xl bg-white/10 p-3 transition hover:bg-white/20"
              >
                <p className="text-2xl font-extrabold tabular-nums text-white">
                  {dineInCounts.completed}
                </p>
                <p className="text-[11px] font-bold text-slate-200">Completed</p>
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { key: 'all', label: `All (${dineInCounts.total})` },
              {
                key: DineInRequestStatus.PENDING_APPROVAL,
                label: `Pending (${dineInCounts.pendingApproval})`,
              },
              {
                key: DineInRequestStatus.APPROVED,
                label: `Approved (${dineInCounts.approved})`,
              },
              {
                key: DineInRequestStatus.COMPLETED,
                label: `Completed (${dineInCounts.completed})`,
              },
              {
                key: DineInRequestStatus.REJECTED,
                label: `Rejected (${dineInCounts.rejected})`,
              },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setRequestStatusFilter(pill.key)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                  requestStatusFilter === pill.key
                    ? 'bg-[#132247] text-white dark:bg-brand-orange'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Customer Walk-In Table Order Cards */}
          {filteredDineInRequests.length === 0 ? (
            <Card className="rounded-3xl p-8 text-center">
              <Clock className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-base font-bold text-[#132247] dark:text-white">
                No table order entries here yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                When a guest scans or opens your hotel menu and clicks Book, their order appears
                here immediately for your approval.
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredDineInRequests.map((reqItem) => {
                const isPending = reqItem.status === DineInRequestStatus.PENDING_APPROVAL;
                const isApproved = reqItem.status === DineInRequestStatus.APPROVED;
                const isCompleted = reqItem.status === DineInRequestStatus.COMPLETED;
                const isRejected = reqItem.status === DineInRequestStatus.REJECTED;
                const isBusy = busyRequestId === reqItem._id;
                const timeLabel = new Date(reqItem.createdAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <Card
                    key={reqItem._id}
                    className={`rounded-3xl border-2 p-4 sm:p-5 ${
                      isPending
                        ? 'border-amber-300 bg-amber-50/40 dark:border-amber-700/70 dark:bg-amber-950/15'
                        : isApproved
                          ? 'border-emerald-300 bg-emerald-50/30 dark:border-emerald-800 dark:bg-emerald-950/15'
                          : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Card Header: Table #, Ref, Status, Time */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl bg-[#132247] px-3 py-1 text-sm font-extrabold text-white dark:bg-brand-orange">
                          Table {reqItem.tableNumber}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {reqItem.requestRef}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-400">
                          {timeLabel}
                        </span>
                        <Badge
                          tone={
                            isApproved || isCompleted
                              ? 'green'
                              : isPending
                                ? 'amber'
                                : 'slate'
                          }
                        >
                          {isPending && 'Pending Approval'}
                          {isApproved && 'Approved'}
                          {isCompleted && 'Completed'}
                          {isRejected && 'Rejected'}
                        </Badge>
                      </div>
                    </div>

                    {/* Customer Name, Phone & Totals */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                      <div>
                        <p className="text-base font-extrabold text-[#132247] dark:text-white">
                          {reqItem.customerName}
                        </p>
                        {reqItem.customerPhone ? (
                          <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                            <PhoneCall className="h-3 w-3 text-brand-orange" />
                            {reqItem.customerPhone}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400">Walk-in Guest (No login)</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-extrabold tabular-nums text-brand-orange">
                          {formatINR(reqItem.totalPaise)}
                        </p>
                        <p className="text-xs font-bold text-slate-500">
                          {reqItem.totalDishCount} {reqItem.totalDishCount === 1 ? 'Dish' : 'Dishes'}
                        </p>
                      </div>
                    </div>

                    {/* Ordered Dishes List */}
                    <div className="mt-3 space-y-1.5 rounded-2xl bg-white/90 p-3 text-xs dark:bg-slate-900/70">
                      {reqItem.items.map((dish, idx) => (
                        <div
                          key={`${reqItem._id}-item-${idx}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="font-bold text-[#132247] dark:text-slate-200">
                            {dish.nameSnapshot} ×{dish.quantity}
                          </span>
                          <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                            {formatINR(dish.lineTotalPaise)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Other Requirements / Special Instructions */}
                    {reqItem.specialRequirements && (
                      <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                        <strong>Requirement:</strong> {reqItem.specialRequirements}
                      </div>
                    )}

                    {/* Rejection Reason Input (when owner clicks Reject) */}
                    {requestRejectId === reqItem._id && (
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={requestRejectReason[reqItem._id] ?? ''}
                          onChange={(e) =>
                            setRequestRejectReason((prev) => ({
                              ...prev,
                              [reqItem._id]: e.target.value,
                            }))
                          }
                          placeholder="Reason (optional, e.g. Dish sold out)"
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleDineInRequestAction(reqItem._id, 'reject')}
                          className="rounded-xl border-red-300 text-red-600 hover:bg-red-50"
                        >
                          Confirm
                        </Button>
                      </div>
                    )}

                    {/* Touch-Friendly Action Buttons */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {isPending && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDineInRequestAction(reqItem._id, 'approve')}
                            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" />
                            {isBusy ? 'Approving...' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setRequestRejectId((prev) =>
                                prev === reqItem._id ? null : reqItem._id
                              )
                            }
                            className="flex min-h-[44px] items-center justify-center gap-1 rounded-2xl border border-red-200 bg-white px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:bg-slate-900"
                          >
                            <XCircle className="h-4 w-4" /> Reject
                          </button>
                        </>
                      )}

                      {isApproved && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDineInRequestAction(reqItem._id, 'complete')}
                          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#132247] px-4 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:bg-brand-orange disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {isBusy ? 'Completing...' : 'Complete Order'}
                        </button>
                      )}

                      {isCompleted && (
                        <div className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-100/80 py-2.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" /> Order Completed
                        </div>
                      )}

                      {isRejected && reqItem.rejectionReason && (
                        <p className="w-full text-xs font-semibold text-red-600">
                          Rejected: {reqItem.rejectionReason}
                        </p>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === 'bookings' && isHotelType ? (
        <Card className="rounded-3xl">
          <div className="flex items-center justify-between">
            <div>
              <Badge tone="orange">Booking Management</Badge>
              <h2 className="mt-2 text-lg font-extrabold text-[#132247] dark:text-white">
                Table Reservations — {currentShop.name}
              </h2>
            </div>
            <Badge tone="navy">{bookings.length} Total</Badge>
          </div>

          {bookings.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No reservation requests received yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold">{b.bookingRef}</span>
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
                      <p className="mt-1 text-base font-bold text-[#132247] dark:text-white">
                        {b.customerName} · {b.customerPhone}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.bookingDate} at {b.timeSlot} · {b.guestCount} guests
                        {b.specialRequest ? ` · Note: "${b.specialRequest}"` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(b.status === BookingStatus.PENDING ||
                        b.status === BookingStatus.APPROVED ||
                        b.status === BookingStatus.WAITLISTED) && (
                        <select
                          value={selectedTableForBooking[b._id] ?? b.assignedTableId ?? ''}
                          onChange={(e) =>
                            setSelectedTableForBooking((prev) => ({
                              ...prev,
                              [b._id]: e.target.value,
                            }))
                          }
                          className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="">Select Table</option>
                          {currentShop.tables
                            .filter((t) => t.isAvailable && t.capacity >= b.guestCount)
                            .map((t) => (
                              <option key={t._id} value={t._id}>
                                {t.tableNumber} ({t.capacity} seats)
                              </option>
                            ))}
                        </select>
                      )}

                      {b.status === BookingStatus.PENDING && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleBookingAction(b, 'approve')}
                            className="rounded-full"
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleBookingAction(b, 'waitlist')}
                            className="rounded-full"
                          >
                            Waitlist
                          </Button>
                          <input
                            type="text"
                            value={rejectReasonInput[b._id] ?? ''}
                            onChange={(e) =>
                              setRejectReasonInput((prev) => ({
                                ...prev,
                                [b._id]: e.target.value,
                              }))
                            }
                            placeholder="Reject reason"
                            className="w-28 rounded-xl border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleBookingAction(b, 'reject')}
                            className="rounded-full"
                          >
                            Reject
                          </Button>
                        </>
                      )}

                      {(b.status === BookingStatus.APPROVED ||
                        b.status === BookingStatus.PENDING) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleBookingAction(b, 'check_in')}
                          className="rounded-full"
                        >
                          Check In &amp; Assign Table
                        </Button>
                      )}

                      {b.status === BookingStatus.CHECKED_IN && (
                        <Button
                          size="sm"
                          onClick={() => handleBookingAction(b, 'complete')}
                          className="rounded-full"
                        >
                          Complete Visit
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : activeTab === 'orders' ? (
        <Card className="rounded-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge tone="navy">Unified Order Queue</Badge>
              <h2 className="mt-2 text-lg font-extrabold text-[#132247] dark:text-white">
                Dine-In, Takeaway &amp; Delivery Orders
              </h2>
            </div>

            <div className="flex gap-1.5">
              {[
                { label: 'All', value: '' },
                { label: 'Dine-In', value: FulfillmentType.DINE_IN },
                { label: 'Takeaway', value: FulfillmentType.TAKEAWAY },
                { label: 'Delivery', value: FulfillmentType.DELIVERY },
              ].map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => setOrderTypeFilter(f.value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                    orderTypeFilter === f.value
                      ? 'bg-[#132247] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {orders.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No orders received for this filter yet.</p>
          ) : (
            <div className="mt-5 space-y-3">
              {orders.map((o) => (
                <div
                  key={o._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold">{o.orderNumber}</span>
                      <Badge tone="orange">{o.orderType}</Badge>
                      {o.tableNumber && <Badge tone="navy">Table {o.tableNumber}</Badge>}
                      <Badge tone="green">{o.orderStatus}</Badge>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#132247] dark:text-white">
                      {o.customerName} · {formatINR(o.totalPaise)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {o.items.map((i) => `${i.nameSnapshot} ×${i.quantity}`).join(', ')}
                      {o.specialInstructions ? ` · Note: "${o.specialInstructions}"` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {o.orderStatus === OrderStatus.NEW && (
                      <Button
                        size="sm"
                        onClick={() => handleOrderStatus(o._id, OrderStatus.ACCEPTED)}
                        className="rounded-full"
                      >
                        Accept
                      </Button>
                    )}
                    {o.orderStatus === OrderStatus.ACCEPTED && (
                      <Button
                        size="sm"
                        onClick={() => handleOrderStatus(o._id, OrderStatus.PREPARING)}
                        className="rounded-full"
                      >
                        Preparing
                      </Button>
                    )}
                    {o.orderStatus === OrderStatus.PREPARING &&
                      o.orderType === FulfillmentType.DINE_IN && (
                        <Button
                          size="sm"
                          onClick={() => handleOrderStatus(o._id, OrderStatus.READY)}
                          className="rounded-full"
                        >
                          Ready
                        </Button>
                      )}
                    {o.orderStatus === OrderStatus.PREPARING &&
                      o.orderType !== FulfillmentType.DINE_IN && (
                        <Button
                          size="sm"
                          onClick={() => handleOrderStatus(o._id, OrderStatus.READY_FOR_PICKUP)}
                          className="rounded-full"
                        >
                          Ready for Pickup
                        </Button>
                      )}
                    {o.orderStatus === OrderStatus.READY && (
                      <Button
                        size="sm"
                        onClick={() => handleOrderStatus(o._id, OrderStatus.SERVED)}
                        className="rounded-full"
                      >
                        Served
                      </Button>
                    )}
                    {(o.orderStatus === OrderStatus.SERVED ||
                      o.orderStatus === OrderStatus.READY_FOR_PICKUP) && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleOrderStatus(o._id, OrderStatus.COMPLETED)}
                        className="rounded-full"
                      >
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : activeTab === 'daily_menu' && isMessType ? (
        <div className="space-y-6">
          <Card className="rounded-3xl">
            <Badge tone="orange">2. Mess &amp; Tiffin Daily Schedule</Badge>
            <h2 className="mt-2 text-lg font-extrabold text-[#132247] dark:text-white">
              Publish Today&apos;s Tiffin Menu — {currentShop.name}
            </h2>
            <form onSubmit={handlePublishDailyMenu} className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                type="date"
                required
                value={dmDate}
                onChange={(e) => setDmDate(e.target.value)}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={dmSlot}
                onChange={(e) => setDmSlot(e.target.value as typeof dmSlot)}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
              </select>
              <input
                type="text"
                required
                value={dmTitle}
                onChange={(e) => setDmTitle(e.target.value)}
                placeholder="Meal Title"
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                required
                value={dmItems}
                onChange={(e) => setDmItems(e.target.value)}
                placeholder="Items (comma separated)"
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={dmPriceRs}
                  onChange={(e) => setDmPriceRs(e.target.value)}
                  placeholder="₹"
                  className="w-20 rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={dmPlates}
                  onChange={(e) => setDmPlates(e.target.value)}
                  placeholder="Plates"
                  className="w-20 rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <Button type="submit" size="sm" className="rounded-full">
                  Publish
                </Button>
              </div>
            </form>
          </Card>

          <Card className="rounded-3xl">
            <h3 className="text-base font-extrabold text-[#132247] dark:text-white">
              Published Daily Menus ({dailyMenus.length})
            </h3>
            <div className="mt-4 space-y-2.5">
              {dailyMenus.map((dm) => (
                <div
                  key={dm._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <Badge tone="navy">
                      {dm.menuDate} · {dm.mealSlot.toUpperCase()}
                    </Badge>
                    <p className="mt-1 font-bold text-[#132247] dark:text-white">{dm.title}</p>
                    <p className="text-slate-500">{dm.items.join(' · ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-brand-orange">{formatINR(dm.pricePaise)}</p>
                    <p className="text-slate-500">{dm.availablePlates} plates left</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : activeTab === 'menu' ? (
        <div className="space-y-6">
          <Card className="rounded-3xl">
            <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
              Add Food Item — {currentShop.name}
            </h2>
            <form onSubmit={handleAddProduct} className="mt-4 grid gap-4 sm:grid-cols-5">
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Dish name"
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
              />
              <input
                type="text"
                required
                value={itemCat}
                onChange={(e) => setItemCat(e.target.value)}
                placeholder="Category"
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={itemDiet}
                onChange={(e) => setItemDiet(e.target.value as DietaryType)}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value={DietaryType.VEG}>Veg</option>
                <option value={DietaryType.NON_VEG}>Non-Veg</option>
                <option value={DietaryType.JAIN}>Jain</option>
                <option value={DietaryType.VEGAN}>Vegan</option>
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={itemPriceRs}
                  onChange={(e) => setItemPriceRs(e.target.value)}
                  placeholder="₹ Price"
                  className="w-24 rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <Button type="submit" size="sm" className="rounded-full">
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </form>
          </Card>

          <Card className="rounded-3xl">
            <h3 className="text-base font-extrabold text-[#132247] dark:text-white">
              Menu Items ({products.length})
            </h3>
            {products.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No menu items added yet. Use the form above to add dishes.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((p) => (
                  <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-bold text-[#132247] dark:text-white">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {p.categoryName} · {p.dietaryType} ·{' '}
                        <strong className="text-[#132247] dark:text-white">
                          {formatINR(p.pricePaise)}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSoldOut(p)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        p.isSoldOut
                          ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      }`}
                    >
                      {p.isSoldOut ? 'Sold Out (Click to Enable)' : 'Available'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : activeTab === 'analytics' && analytics ? (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Profile Views (Unique)</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">
                {analytics.totalViews} ({analytics.uniqueVisitors})
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Average Rating</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-brand-orange">
                {analytics.avgRating > 0 ? `${analytics.avgRating} ★` : '—'} ({analytics.reviewCount})
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Completed Visits</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">
                {analytics.completedVisits} / {analytics.totalBookings}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Dine-In Revenue</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-600">
                {formatINR(analytics.dineInRevenuePaise)}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="rounded-3xl lg:col-span-7">
              <h3 className="text-base font-extrabold text-[#132247] dark:text-white">
                7-Day Hotel Profile Views
              </h3>
              <div className="mt-4">
                <RevenueAreaChart
                  data={analytics.dailyViewsSeries}
                  accentColor="#FF6B35"
                  isCurrency={false}
                />
              </div>
            </Card>

            <Card className="rounded-3xl lg:col-span-5">
              <h3 className="text-base font-extrabold text-[#132247] dark:text-white">
                Popular Menu Items
              </h3>
              {analytics.popularItems.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No ordered items yet.</p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-xs">
                  {analytics.popularItems.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800"
                    >
                      <span className="font-bold">{item.name}</span>
                      <span className="text-slate-500">
                        ×{item.quantity} · {formatINR(item.revenuePaise)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="rounded-3xl">
            <h3 className="text-base font-extrabold text-[#132247] dark:text-white">
              Verified Guest Feedback ({analytics.recentReviews.length})
            </h3>
            {analytics.recentReviews.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No verified guest reviews yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {analytics.recentReviews.map((r) => (
                  <div
                    key={r._id}
                    className="rounded-2xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <strong>{r.customerName}</strong>
                      <Badge tone="green">{r.overallRating} ★</Badge>
                    </div>
                    {r.comment && <p className="mt-1 text-slate-500">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : activeTab === 'hotel' && isHotelType ? (
        <div className="space-y-6">
          <Card className="rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Badge tone="orange">Hotel &amp; Dine-in Management</Badge>
                <h2 className="mt-2 text-lg font-extrabold text-[#132247] dark:text-white">
                  {currentShop.name} — Tables &amp; Seating
                </h2>
                <p className="text-xs text-slate-500">
                  Approval Mode: {currentShop.hotelSettings?.approvalMode ?? 'manual'} · Total
                  Capacity: {currentShop.hotelSettings?.totalCapacity ?? 0} seats
                </p>
              </div>
              {currentShop.verificationStatus === ShopVerificationStatus.APPROVED && (
                <Button size="sm" onClick={handleToggleHotelActive} className="rounded-full">
                  {currentShop.isHotelActive
                    ? 'Hotel Live (Click to Pause)'
                    : 'Activate Public Hotel Listing'}
                </Button>
              )}
            </div>
          </Card>

          <Card className="rounded-3xl">
            <h3 className="text-base font-extrabold text-[#132247] dark:text-white">Add Table</h3>
            <form onSubmit={handleAddTable} className="mt-3 grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Table # (e.g. T07)"
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="number"
                min={1}
                max={30}
                required
                value={tableCapacity}
                onChange={(e) => setTableCapacity(e.target.value)}
                placeholder="Seats"
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={tableType}
                onChange={(e) => setTableType(e.target.value as typeof tableType)}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="regular">Regular</option>
                <option value="family">Family</option>
                <option value="ac">AC</option>
                <option value="outdoor">Outdoor</option>
                <option value="cabin">Cabin</option>
              </select>
              <Button type="submit" size="sm" className="rounded-full">
                + Add Table
              </Button>
            </form>

            <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {currentShop.tables.map((t) => (
                <div
                  key={t._id}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#132247] dark:text-white">
                      {t.tableNumber}
                    </span>
                    <Badge tone={t.isAvailable ? 'green' : 'slate'}>
                      {t.isAvailable ? 'Ready' : 'Busy'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.capacity} seats · {t.tableType}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-brand-navy">
            <div>
              <div className="flex items-center gap-2">
                <Badge
                  tone={
                    currentShop.verificationStatus === ShopVerificationStatus.APPROVED
                      ? 'green'
                      : currentShop.verificationStatus === ShopVerificationStatus.REJECTED
                        ? 'amber'
                        : 'orange'
                  }
                >
                  {currentShop.verificationStatus}
                </Badge>
                <span className="text-xs font-bold uppercase text-slate-400">
                  {currentShop.category}
                </span>
              </div>
              <h2 className="mt-1.5 text-lg font-extrabold text-[#132247] dark:text-white">
                {currentShop.name}
              </h2>
              <p className="text-xs text-slate-500">
                {currentShop.address.area}, {currentShop.address.city} — {currentShop.address.pincode}
              </p>
              {currentShop.reviewNotes && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="h-4 w-4" /> Admin Note: {currentShop.reviewNotes}
                </p>
              )}
            </div>

            {currentShop.verificationStatus === ShopVerificationStatus.APPROVED && isHotelType && (
              <Button size="sm" onClick={handleToggleHotelActive} className="rounded-full">
                {currentShop.isHotelActive
                  ? 'Public Hotel Active'
                  : 'Activate Public Hotel Listing'}
              </Button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card
              onClick={() => setActiveTab('live_desk')}
              className="flex cursor-pointer items-center justify-between p-5 transition hover:border-brand-orange"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">Pending Table Orders</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-brand-orange">
                  {dineInCounts.pendingApproval}
                </p>
              </div>
              <Clock className="h-6 w-6 text-brand-orange" />
            </Card>
            <Card className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Pending Bookings</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{pendingBookingsCount}</p>
              </div>
              <CalendarDays className="h-6 w-6 text-indigo-500" />
            </Card>
            <Card className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Active Orders</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">
                  {activeOrdersCount + dineInCounts.approved}
                </p>
              </div>
              <ShoppingBag className="h-6 w-6 text-emerald-600" />
            </Card>
            <Card className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Menu Items</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{products.length}</p>
              </div>
              <Utensils className="h-6 w-6 text-amber-500" />
            </Card>
          </div>

          <Card className="rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-[#132247] dark:text-white">
                Recent Walk-In Table Orders ({dineInRequests.length})
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('live_desk')}
                className="text-xs font-bold text-brand-orange hover:underline"
              >
                Open Live Counter →
              </button>
            </div>
            {dineInRequests.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No walk-in table orders yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {dineInRequests.slice(0, 5).map((r) => (
                  <li
                    key={r._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800"
                  >
                    <span>
                      <strong>Table {r.tableNumber}</strong> · {r.customerName} ({r.totalDishCount}{' '}
                      dishes · {formatINR(r.totalPaise)})
                    </span>
                    <Badge
                      tone={
                        r.status === DineInRequestStatus.APPROVED ||
                        r.status === DineInRequestStatus.COMPLETED
                          ? 'green'
                          : r.status === DineInRequestStatus.PENDING_APPROVAL
                            ? 'amber'
                            : 'slate'
                      }
                    >
                      {r.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="rounded-3xl">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-[#132247] dark:text-white">
                  Recent Booking Requests
                </h3>
                {isHotelType && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-bold text-brand-orange hover:underline"
                  >
                    Manage All →
                  </button>
                )}
              </div>
              {bookings.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No table bookings yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {bookings.slice(0, 4).map((b) => (
                    <li
                      key={b._id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 dark:border-slate-800"
                    >
                      <span>
                        <strong>{b.customerName}</strong> ({b.guestCount} guests · {b.timeSlot})
                      </span>
                      <Badge tone="orange">{b.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="rounded-3xl">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-[#132247] dark:text-white">
                  Recent Dine-In &amp; Food Orders
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-brand-orange hover:underline"
                >
                  Open Queue →
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No orders placed yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {orders.slice(0, 4).map((o) => (
                    <li
                      key={o._id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 dark:border-slate-800"
                    >
                      <span>
                        <strong>{o.orderNumber}</strong> ({o.tableNumber ?? o.orderType}) —{' '}
                        {formatINR(o.totalPaise)}
                      </span>
                      <Badge tone="green">{o.orderStatus}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
