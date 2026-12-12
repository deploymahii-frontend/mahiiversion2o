'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  Building2,
  ChefHat,
  Clock,
  Coffee,
  Cookie,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { BusinessCategory, DietaryType, formatINR } from '@mahii/shared';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/layout/Footer';
import { getDefaultPortalPath, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { apiFetch } from '@/lib/api';
import { ScooterBannerIllustration } from './ScooterBannerIllustration';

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
  operatingHoursSummary?: string;
  cuisineTypes?: string[];
  facilities?: string[];
  avgRating?: number;
  reviewCount?: number;
  isOpenNow?: boolean;
  coverUrl?: string;
}

interface LiveProduct {
  _id: string;
  shopId: string;
  name: string;
  description?: string;
  categoryName: string;
  dietaryType: DietaryType;
  pricePaise: number;
  prepTimeMinutes: number;
  isSoldOut: boolean;
  imageUrl?: string;
}

const CATEGORY_PILLS = [
  { key: 'all', label: 'All', thumb: '/images/indian-thali.jpg' },
  { key: BusinessCategory.HOTEL, label: '1. Hotels', thumb: '/images/biryani-handi.svg' },
  { key: BusinessCategory.MESS, label: '2. Mess & Tiffin', thumb: '/images/indian-thali.jpg' },
  { key: BusinessCategory.RESTAURANT, label: 'Restaurants', thumb: '/images/biryani-handi.svg' },
  { key: BusinessCategory.SWEETS, label: '3. Sweets & Bakery', thumb: '/images/indian-sweets.jpg' },
  { key: BusinessCategory.CAFE, label: 'Cafes', thumb: '/images/masala-dosa.jpg' },
];

export function MarketplaceWorkspace({ mode = 'public' }: { mode?: 'public' | 'customer' }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shops, setShops] = useState<LiveShop[]>([]);
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [bag, setBag] = useState<Record<string, number>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    const qs = params.toString() ? `?${params.toString()}` : '';

    apiFetch<{ shops: LiveShop[]; products: LiveProduct[] }>(`/shops${qs}`)
      .then((res) => {
        if (res.success && res.data) {
          setShops(res.data.shops ?? []);
          setProducts(res.data.products ?? []);
        } else {
          setShops([]);
          setProducts([]);
        }
      })
      .catch(() => {
        setShops([]);
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [selectedCategory, searchQuery]);

  const bagCount = Object.values(bag).reduce((sum, qty) => sum + qty, 0);
  const bagTotalPaise = Object.entries(bag).reduce((sum, [id, qty]) => {
    const item = products.find((p) => p._id === id);
    return sum + (item ? item.pricePaise * qty : 0);
  }, 0);

  const addToBag = (productId: string) => {
    setBag((prev) => ({ ...prev, [productId]: (prev[productId] ?? 0) + 1 }));
  };

  const firstName = user ? user.fullName.split(' ')[0] : 'Foodie';

  const getShopName = (shopId: string) =>
    shops.find((s) => String(s._id) === String(shopId))?.name ?? 'Verified Partner';

  const LeftSidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <Link href="/" className="flex flex-col items-center py-2 text-center">
          <BrandLogo size="lg" />
          <span className="mt-2 text-base font-extrabold tracking-tight text-brand-navy dark:text-white">
            MAHII<span className="text-brand-orange">.IN</span>
          </span>
          <span className="text-[11px] font-medium text-slate-400">
            Apna Local Food Marketplace
          </span>
        </Link>

        <nav className="mt-6 space-y-1.5">
          <Link
            href={mode === 'customer' ? '/customer' : '/'}
            className="flex items-center gap-3 rounded-xl bg-[#132247] px-4 py-2.5 text-sm font-semibold text-white shadow-sm dark:bg-brand-orange"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>{mode === 'customer' ? 'Dashboard' : 'Marketplace'}</span>
          </Link>
          <Link
            href="/customer/bookings"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Clock className="h-4 w-4" />
            <span>My Bookings &amp; Dine-in</span>
          </Link>
          <Link
            href="/hotels"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Building2 className="h-4 w-4" />
            <span>1. Hotels &amp; Dining</span>
          </Link>
          <Link
            href="/mess"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChefHat className="h-4 w-4" />
            <span>2. Mess &amp; Tiffin</span>
          </Link>
          <Link
            href="/explore?categoryGroup=other_shops"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Store className="h-4 w-4" />
            <span>3. Other Food Shops</span>
          </Link>
          <Link
            href="/partner"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Cookie className="h-4 w-4" />
            <span>Business Portal</span>
          </Link>
          <Link
            href="/delivery"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Truck className="h-4 w-4" />
            <span>4. Delivery Portal</span>
          </Link>
          <Link
            href="/about"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Coffee className="h-4 w-4" />
            <span>About &amp; Founders</span>
          </Link>
          <Link
            href="/contact"
            className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4" />
            <span>Contact Us</span>
          </Link>
        </nav>
      </div>

      <div className="mt-6 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-900/70">
          <p className="text-xs font-extrabold leading-snug text-brand-navy dark:text-white">
            Want To Business With Us?
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Register your hotel, mess, or food shop on MAHII.IN
          </p>
          <Link href="/register?role=business_partner" className="mt-3 block">
            <span className="inline-block rounded-full bg-[#132247] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-orange dark:bg-brand-orange">
              Register Business
            </span>
          </Link>
        </div>

        {user ? (
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            <span>Log Out</span>
          </button>
        ) : (
          <Link
            href="/login"
            className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2 text-sm font-semibold text-brand-orange hover:bg-orange-50 dark:hover:bg-slate-800"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In / Register</span>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#EAF0FA] p-2 sm:p-4 lg:p-6 dark:bg-brand-obsidian">
      <div className="mx-auto flex max-w-[1440px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-[#F8FAFD] shadow-2xl dark:border-slate-800 dark:bg-[#0B1120] lg:flex-row">
        <aside className="hidden w-60 shrink-0 border-r border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-brand-navy lg:block">
          {LeftSidebarContent}
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
            <aside className="relative z-10 w-64 bg-white p-5 dark:bg-brand-navy">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-3 top-3 rounded-lg p-1 text-slate-400"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
              {LeftSidebarContent}
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-brand-navy lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-xl font-extrabold text-brand-navy dark:text-white sm:text-2xl">
                  Namaste, {firstName}!
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Discover verified Hotels, Mess services &amp; local food shops
                </p>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-initial">
              <div className="flex w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-sm dark:border-slate-700 dark:bg-brand-navy sm:w-64">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hotels, mess, or dishes..."
                  className="w-full bg-transparent text-xs font-medium text-brand-navy placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="rounded-full border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <Link
                href={user ? getDefaultPortalPath(user.role) : '/admin'}
                aria-label="Notifications and portal access"
                className="relative rounded-full border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-orange" />
              </Link>
            </div>
          </div>

          {/* Deep Navy Hero Banner */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] px-6 py-5 text-white shadow-lg sm:flex-row sm:px-8">
            <div className="max-w-sm text-center sm:text-left">
              <span className="inline-block rounded-full bg-brand-orange/20 px-3 py-0.5 text-[11px] font-bold text-brand-orange">
                Kolhapur Hub · Maharashtra
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold leading-tight">
                Hotels, Table Booking &amp; Local Food Discovery
              </h2>
              <p className="mt-1.5 text-xs text-slate-300">
                Reserve tables at verified hotels, browse daily mess menus, and explore trusted
                neighbourhood food shops.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5 sm:justify-start">
                <Link href="/hotels">
                  <span className="inline-flex items-center rounded-full bg-white px-5 py-2 text-xs font-extrabold text-[#132247] shadow hover:bg-orange-50">
                    Explore Hotels
                  </span>
                </Link>
                {!user && (
                  <Link href="/register?role=business_partner">
                    <span className="inline-flex items-center rounded-full border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10">
                      List Your Hotel / Shop
                    </span>
                  </Link>
                )}
              </div>
            </div>

            <ScooterBannerIllustration />
          </div>

          {/* Categories Row */}
          <div className="mt-7">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-brand-navy dark:text-white">
                Categories
              </h3>
              <Link
                href="/explore"
                className="text-xs font-semibold text-slate-500 hover:text-brand-orange"
              >
                See all
              </Link>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2.5">
              {CATEGORY_PILLS.map((pill) => {
                const active = selectedCategory === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setSelectedCategory(pill.key)}
                    className={`flex items-center gap-2.5 rounded-full border p-1.5 pr-4 text-xs font-bold transition ${
                      active
                        ? 'border-[#132247] bg-[#132247] text-white shadow-md dark:border-brand-orange dark:bg-brand-orange'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-orange dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200'
                    }`}
                  >
                    <img
                      src={pill.thumb}
                      alt={pill.label}
                      className="h-7 w-7 rounded-full object-cover"
                    />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Approved Businesses & Menu Items (Zero Demo Content) */}
          {loading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : shops.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-brand-navy">
              <Badge tone="navy">Live Database Connected</Badge>
              <h4 className="mt-3 text-lg font-extrabold text-[#132247] dark:text-white">
                No Approved Businesses Listed Yet
              </h4>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                All demo placeholders have been removed. Only real Hotels, Mess services, and Food
                Shops registered by Business Partners and approved by Company Admin appear here.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link href="/register?role=business_partner">
                  <Button size="sm" className="rounded-full">
                    Register Hotel / Shop
                  </Button>
                </Link>
                <Link href="/admin">
                  <Button size="sm" variant="outline" className="rounded-full">
                    Open Admin Approvals
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {/* Approved Shops / Hotels Grid */}
              <div className="grid gap-5 sm:grid-cols-2">
                {shops.map((shop) => (
                  <div
                    key={shop._id}
                    className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl dark:border-slate-800 dark:bg-brand-navy"
                  >
                    <div className="relative flex h-40 flex-col justify-between bg-gradient-to-b from-slate-100 to-slate-200/70 p-3.5 dark:from-slate-900 dark:to-slate-950">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#132247] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                          {shop.category}
                        </span>
                        <Badge tone={shop.isOpenNow ? 'green' : 'slate'}>
                          {shop.isOpenNow ? 'Open' : 'Closed'}
                        </Badge>
                      </div>

                      <div className="mx-auto my-auto text-center">
                        <p className="text-sm font-extrabold text-[#132247] dark:text-white">
                          {shop.address.area}, {shop.address.city}
                        </p>
                        {shop.cuisineTypes && shop.cuisineTypes.length > 0 && (
                          <p className="mt-1 text-xs text-slate-500">
                            {shop.cuisineTypes.join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="mx-auto -mb-6 z-10 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-[11px] font-bold text-[#132247] shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                        <span>{shop.priceTier ?? '₹₹'}</span>
                        <span>·</span>
                        <span>{shop.operatingHoursSummary ?? '10:00 AM - 10:30 PM'}</span>
                      </div>
                    </div>

                    <div className="bg-[#132247] px-5 pb-4 pt-7 text-white dark:bg-[#0D1733]">
                      <h4 className="truncate text-base font-extrabold">{shop.name}</h4>
                      <p className="mt-0.5 truncate text-xs text-slate-300">
                        {shop.description || 'Verified local food partner on MAHII.IN'}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-amber-300">
                          {shop.category === BusinessCategory.HOTEL
                            ? 'Table booking available'
                            : 'Verified listing'}
                        </span>
                        <Link
                          href={
                            shop.category === BusinessCategory.HOTEL
                              ? `/hotels/${shop.slug}`
                              : `/shops/${shop.slug}`
                          }
                          className="rounded-full bg-brand-orange px-3.5 py-1 text-xs font-bold text-white hover:bg-brand-orangeHover"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Approved Menu Items if available */}
              {products.length > 0 && (
                <div>
                  <h3 className="mb-4 text-base font-extrabold text-[#132247] dark:text-white">
                    Live Menu Items
                  </h3>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {products.map((dish) => (
                      <div
                        key={dish._id}
                        className="flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-brand-navy"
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
                            <span className="text-[11px] font-semibold text-brand-orange">
                              {getShopName(dish.shopId)}
                            </span>
                          </div>
                          <h4 className="mt-1 truncate text-sm font-extrabold text-[#132247] dark:text-white">
                            {dish.name}
                          </h4>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                            <Clock className="h-3 w-3" /> {dish.prepTimeMinutes} mins ·{' '}
                            {formatINR(dish.pricePaise)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={dish.isSoldOut}
                          onClick={() => addToBag(dish._id)}
                          aria-label={`Add ${dish.name}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#132247] text-white hover:bg-brand-orange disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Right Profile & Bag Column */}
        <aside className="w-full shrink-0 border-t border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-brand-navy lg:w-80 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-brand-navy dark:text-white">
              {user ? 'My Profile' : 'Guest Profile'}
            </h2>
            <Link
              href={user ? getDefaultPortalPath(user.role) : '/login'}
              className="text-xs font-semibold text-brand-orange hover:underline"
            >
              {user ? 'My Portal' : 'Sign In'}
            </Link>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-[#F8FAFD] p-4 text-center dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-orange to-amber-500 text-lg font-extrabold text-white shadow">
              {user ? user.fullName.slice(0, 2).toUpperCase() : 'MH'}
            </div>
            <p className="mt-2.5 text-sm font-extrabold text-brand-navy dark:text-white">
              {user ? user.fullName : 'MAHII.IN Explorer'}
            </p>
            <p className="text-xs text-slate-500">
              {user ? `${user.role} · ${user.city ?? 'Kolhapur'}` : 'Kolhapur Hub · KIT 416234'}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-brand-navy">
                <p className="text-[11px] text-slate-400">Live Shops</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-brand-navy dark:text-white">
                  {shops.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-brand-navy">
                <p className="text-[11px] text-slate-400">Bag Total</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-brand-orange">
                  {formatINR(bagTotalPaise)}
                </p>
              </div>
            </div>

            {!user && (
              <div className="mt-3 flex gap-2">
                <Link href="/login" className="flex-1">
                  <Button size="sm" variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register" className="flex-1">
                  <Button size="sm" className="w-full">
                    Join Free
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <div className="mt-6">
            <h3 className="text-sm font-extrabold text-brand-navy dark:text-white">
              Order Bag ({bagCount})
            </h3>
            {bagCount === 0 ? (
              <p className="mt-2 rounded-2xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800">
                Your bag is empty. Add items from an approved hotel or food shop menu to begin.
              </p>
            ) : (
              <div className="mt-3 rounded-2xl bg-[#132247] p-3.5 text-white">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold">
                    <ShoppingBag className="h-4 w-4 text-brand-orange" />
                    {bagCount} item(s)
                  </span>
                  <span className="font-extrabold tabular-nums">{formatINR(bagTotalPaise)}</span>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <Footer />
    </div>
  );
}
